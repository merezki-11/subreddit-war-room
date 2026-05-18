import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context, redis, reddit } from '@devvit/web/server';
import { createPost } from '../core/post';

export const triggers = new Hono();

// Helper list of common brigade / spam / raid keywords
const SPAM_KEYWORDS = [
  'troll', 'shill', 'raid', 'brigade', 'scam', 'spam', 'bot', 'fake',
  'hack', 'cheat', 'abuse', 'harass', 'dox', 'witchhunt', 'crypto scam',
  'free tokens', 'whatsapp group', 'telegram channel'
];

// Trigger: onAppInstall
triggers.post('/on-app-install', async (c) => {
  try {
    const post = await createPost();
    const input = await c.req.json<OnAppInstallRequest>();

    // Initialize default values in Redis
    await Promise.all([
      redis.set('war_room_active', 'false'),
      redis.set('settings_min_age', '1'),
      redis.set('settings_auto_remove', 'true'),
      redis.set('settings_high_sensitivity', 'true'),
      redis.set('settings_alert_threshold', '20'),
      redis.set('metrics_comments_processed', '0'),
      redis.set('metrics_comments_removed', '0'),
      redis.set('metrics_active_mods', JSON.stringify([])),
      redis.set('session_start_time', '0'),
      redis.set('event_rules', '1. Be respectful to all participants.\n2. No spam or aggressive trolling.\n3. Event mode filters are active: accounts less than 1 day old will be auto-reviewed.'),
      redis.set('event_announcement', 'Welcome to the Live Event Hub! Event mode is on standby.'),
    ]);

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Post created in subreddit ${context.subredditName} with id ${post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error on app install: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to complete app install setup',
      },
      400
    );
  }
});

// Trigger: onCommentSubmit
triggers.post('/on-comment-submit', async (c) => {
  try {
    const warRoomActiveRaw = await redis.get('war_room_active');
    const warRoomActive = warRoomActiveRaw === 'true';

    // If War Room is not active, ignore trigger immediately (very fast)
    if (!warRoomActive) {
      return c.json<TriggerResponse>({ status: 'ok' }, 200);
    }

    const input = await c.req.json<{
      author?: { name?: string; username?: string; id?: string };
      comment?: { id?: string; body?: string };
    }>();

    const commentId = input.comment?.id;
    const body = input.comment?.body;
    const authorName = input.author?.username ?? input.author?.name;

    if (!commentId || !body || !authorName) {
      return c.json<TriggerResponse>({ status: 'ignored' }, 200);
    }

    // Increment overall processed comments count in Redis
    await redis.incrBy('metrics_comments_processed', 1);

    const bodyLower = body.toLowerCase();
    let shouldRemove = false;
    let removalReason = '';

    // 1. Check account age threshold
    const minAgeRaw = await redis.get('settings_min_age');
    const minAge = minAgeRaw ? parseInt(minAgeRaw) : 0;

    if (minAge > 0) {
      const user = await reddit.getUserByUsername(authorName);
      if (user) {
        const creationDate = new Date(user.createdAt);
        const ageInDays = Math.floor((Date.now() - creationDate.getTime()) / (1000 * 60 * 60 * 24));
        if (ageInDays < minAge) {
          shouldRemove = true;
          removalReason = `Subreddit War Room: User account (u/${authorName}) is only ${ageInDays} days old, which is under the live event threshold of ${minAge} days.`;
        }
      }
    }

    // 2. Check for spam / brigade keywords if high sensitivity is enabled
    const highSensitivityRaw = await redis.get('settings_high_sensitivity');
    const highSensitivity = highSensitivityRaw === 'true' || highSensitivityRaw === null;

    if (!shouldRemove && highSensitivity) {
      for (const word of SPAM_KEYWORDS) {
        if (bodyLower.includes(word)) {
          shouldRemove = true;
          removalReason = `Subreddit War Room: Comment contains high-sensitivity flagged word: "${word}".`;
          break;
        }
      }
    }

    // 3. Take action if flagged
    if (shouldRemove) {
      const autoRemoveRaw = await redis.get('settings_auto_remove');
      const autoRemove = autoRemoveRaw === 'true' || autoRemoveRaw === null;
      const typedCommentId = commentId as `t1_${string}`;

      if (autoRemove) {
        // Auto-remove comment natively
        await reddit.remove(typedCommentId, false); // false = filter/remove, true = spam flag

        // Send a sticky warning reply (run as APP)
        await reddit.submitComment({
          id: typedCommentId,
          text: `⚠️ **Comment Automatically Filtered** ⚠️\n\nYour comment was automatically filtered by r/${context.subredditName}'s live event protection rules. The moderation team has been notified.`,
          runAs: 'APP',
        });

        // Increment count of removed comments
        await redis.incrBy('metrics_comments_removed', 1);
        console.log(`Removed comment ${commentId} by u/${authorName}. Reason: ${removalReason}`);
      } else {
        // Just report/flag it in the modqueue instead of removing
        const commentObj = await reddit.getCommentById(typedCommentId);
        await reddit.report(commentObj, {
          reason: removalReason,
        });
        console.log(`Reported comment ${commentId} by u/${authorName}. Reason: ${removalReason}`);
      }
    }

    return c.json<TriggerResponse>({ status: 'ok' }, 200);
  } catch (error) {
    console.error(`Error in on-comment-submit trigger: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Error handling comment trigger',
      },
      500
    );
  }
});
