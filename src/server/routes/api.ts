import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  InitResponse,
  ToggleResponse,
  UpdateSettingsResponse,
  UpdateRulesAnnouncementResponse,
  ClearQueueResponse,
  SessionReport,
} from '../../shared/api';

type ErrorResponse = {
  status: 'error';
  message: string;
};

export const api = new Hono();

// Helper to check if a user is a moderator of the current subreddit
async function checkIfModerator(username: string): Promise<boolean> {
  if (!username || username === 'anonymous') return false;
  try {
    const moderators = await reddit.getModerators({
      subredditName: context.subredditName,
      username,
    }).all();
    return moderators.length > 0;
  } catch (error) {
    console.error(`Error checking moderator status for ${username}:`, error);
    return false;
  }
}

// GET /api/init
api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is missing from context' },
      400
    );
  }

  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const isMod = await checkIfModerator(username);

    // Fetch state from Redis
    const [
      warRoomActiveRaw,
      minAgeRaw,
      autoRemoveRaw,
      highSensitivityRaw,
      alertThresholdRaw,
      commentsProcessedRaw,
      commentsRemovedRaw,
      activeModsRaw,
      startTimeRaw,
      eventRulesRaw,
      eventAnnouncementRaw,
      historyRaw,
    ] = await Promise.all([
      redis.get('war_room_active'),
      redis.get('settings_min_age'),
      redis.get('settings_auto_remove'),
      redis.get('settings_high_sensitivity'),
      redis.get('settings_alert_threshold'),
      redis.get('metrics_comments_processed'),
      redis.get('metrics_comments_removed'),
      redis.get('metrics_active_mods'),
      redis.get('session_start_time'),
      redis.get('event_rules'),
      redis.get('event_announcement'),
      redis.get('history_sessions'),
    ]);

    // Parse values with robust defaults
    const warRoomActive = warRoomActiveRaw === 'true';
    const minAge = minAgeRaw ? parseInt(minAgeRaw) : 1;
    const autoRemove = autoRemoveRaw === 'true' || autoRemoveRaw === null; // default true
    const highSensitivity = highSensitivityRaw === 'true' || highSensitivityRaw === null; // default true
    const alertThreshold = alertThresholdRaw ? parseInt(alertThresholdRaw) : 20;

    const commentsProcessed = commentsProcessedRaw ? parseInt(commentsProcessedRaw) : 0;
    const commentsRemoved = commentsRemovedRaw ? parseInt(commentsRemovedRaw) : 0;
    const activeMods: string[] = activeModsRaw ? JSON.parse(activeModsRaw) : [];
    const startTime = startTimeRaw ? parseInt(startTimeRaw) : 0;

    const eventRules = eventRulesRaw ?? '1. Be respectful to all participants.\n2. No spam or aggressive trolling.\n3. Event mode filters are active: accounts less than 1 day old will be auto-reviewed.';
    const eventAnnouncement = eventAnnouncementRaw ?? 'Welcome to the Live Event Hub! Event mode is on standby.';
    const history: SessionReport[] = historyRaw ? JSON.parse(historyRaw) : [];

    return c.json<InitResponse>({
      type: 'init',
      postId,
      username,
      isMod,
      warRoomActive,
      settings: {
        minAge,
        autoRemove,
        highSensitivity,
        alertThreshold,
      },
      metrics: {
        commentsProcessed,
        commentsRemoved,
        activeMods,
        startTime,
      },
      eventRules,
      eventAnnouncement,
      history,
    });
  } catch (error) {
    console.error('API Init Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

// POST /api/toggle
api.post('/toggle', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  const isMod = await checkIfModerator(username);

  if (!isMod) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Unauthorized' }, 403);
  }

  try {
    const warRoomActiveRaw = await redis.get('war_room_active');
    const currentlyActive = warRoomActiveRaw === 'true';
    const newActive = !currentlyActive;

    let startTime = 0;

    if (newActive) {
      // Activating War Room
      startTime = Date.now();
      await Promise.all([
        redis.set('war_room_active', 'true'),
        redis.set('session_start_time', startTime.toString()),
        redis.set('metrics_comments_processed', '0'),
        redis.set('metrics_comments_removed', '0'),
        redis.set('metrics_active_mods', JSON.stringify([username])),
        redis.set('event_announcement', `🔴 Live Event Mode has been activated by u/${username}! Automated spam filters are fully online.`),
      ]);

      // Post dynamic announcement comment
      try {
        await reddit.submitComment({
          id: context.postId!,
          text: `🚨 **Subreddit War Room Activated** 🚨\n\nLive Event Mode has been activated by the moderation team. Automated spam and ban evasion filters are now running at high sensitivity to ensure a clean discussion space.`,
          runAs: 'APP',
        });
      } catch (err) {
        console.error('Error posting activation comment:', err);
      }
    } else {
      // Deactivating War Room
      const [
        startTimeRaw,
        commentsProcessedRaw,
        commentsRemovedRaw,
        activeModsRaw,
        historyRaw,
      ] = await Promise.all([
        redis.get('session_start_time'),
        redis.get('metrics_comments_processed'),
        redis.get('metrics_comments_removed'),
        redis.get('metrics_active_mods'),
        redis.get('history_sessions'),
      ]);

      const sessionStart = startTimeRaw ? parseInt(startTimeRaw) : Date.now();
      const processed = commentsProcessedRaw ? parseInt(commentsProcessedRaw) : 0;
      const removed = commentsRemovedRaw ? parseInt(commentsRemovedRaw) : 0;
      const activeMods: string[] = activeModsRaw ? JSON.parse(activeModsRaw) : [];
      const history: SessionReport[] = historyRaw ? JSON.parse(historyRaw) : [];

      const report: SessionReport = {
        startTime: sessionStart,
        endTime: Date.now(),
        commentsProcessed: processed,
        commentsRemoved: removed,
        activeMods: activeMods.length > 0 ? activeMods : [username],
      };

      history.unshift(report);

      await Promise.all([
        redis.set('war_room_active', 'false'),
        redis.set('session_start_time', '0'),
        redis.set('history_sessions', JSON.stringify(history)),
        redis.set('event_announcement', '🟢 Live Event Mode ended. Subreddit returned to normal standby.'),
      ]);

      // Submit modmail summary report
      try {
        const durationMin = Math.round((Date.now() - sessionStart) / 60000);
        const modmailText = `🛡️ **Subreddit War Room Shift Summary Report** 🛡️\n\n` +
          `* **Subreddit**: r/${context.subredditName}\n` +
          `* **Duration**: ${durationMin} minutes\n` +
          `* **Active Mod Crew**: ${report.activeMods.map(m => `u/${m}`).join(', ')}\n` +
          `* **Comments Processed**: ${processed}\n` +
          `* **Spam/New Accounts Blocked**: ${removed}\n\n` +
          `This shift summary has been archived. Thank you for your leadership in keeping the community safe!`;
        
        await reddit.sendPrivateMessage({
          to: `r/${context.subredditName}`,
          subject: `Subreddit War Room Summary - ${new Date().toLocaleDateString()}`,
          text: modmailText,
        });

        // Also post a sticky comment summarizing the event
        await reddit.submitComment({
          id: context.postId!,
          text: `🟢 **Subreddit War Room Shift Concluded** 🟢\n\nLive Event Mode has ended. The team processed **${processed} comments** and filtered **${removed} disruptive contributions** during this event. The community is back to normal standby.`,
          runAs: 'APP',
        });
      } catch (err) {
        console.error('Error concluding shift actions:', err);
      }
    }

    return c.json<ToggleResponse>({
      type: 'toggle',
      warRoomActive: newActive,
      startTime,
    });
  } catch (error) {
    console.error('API Toggle Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

// POST /api/settings
api.post('/settings', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  const isMod = await checkIfModerator(username);

  if (!isMod) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Unauthorized' }, 403);
  }

  try {
    const { minAge, autoRemove, highSensitivity, alertThreshold } = await c.req.json<{
      minAge: number;
      autoRemove: boolean;
      highSensitivity: boolean;
      alertThreshold: number;
    }>();

    await Promise.all([
      redis.set('settings_min_age', minAge.toString()),
      redis.set('settings_auto_remove', autoRemove ? 'true' : 'false'),
      redis.set('settings_high_sensitivity', highSensitivity ? 'true' : 'false'),
      redis.set('settings_alert_threshold', alertThreshold.toString()),
    ]);

    // Keep track of which mod updated settings
    const activeModsRaw = await redis.get('metrics_active_mods');
    const activeMods: string[] = activeModsRaw ? JSON.parse(activeModsRaw) : [];
    if (!activeMods.includes(username)) {
      activeMods.push(username);
      await redis.set('metrics_active_mods', JSON.stringify(activeMods));
    }

    return c.json<UpdateSettingsResponse>({
      type: 'update_settings',
      success: true,
    });
  } catch (error) {
    console.error('API Settings Update Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

// POST /api/content
api.post('/content', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  const isMod = await checkIfModerator(username);

  if (!isMod) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Unauthorized' }, 403);
  }

  try {
    const { eventRules, eventAnnouncement } = await c.req.json<{
      eventRules: string;
      eventAnnouncement: string;
    }>();

    await Promise.all([
      redis.set('event_rules', eventRules),
      redis.set('event_announcement', eventAnnouncement),
    ]);

    // Track active mods
    const activeModsRaw = await redis.get('metrics_active_mods');
    const activeMods: string[] = activeModsRaw ? JSON.parse(activeModsRaw) : [];
    if (!activeMods.includes(username)) {
      activeMods.push(username);
      await redis.set('metrics_active_mods', JSON.stringify(activeMods));
    }

    return c.json<UpdateRulesAnnouncementResponse>({
      type: 'update_rules_announcement',
      success: true,
    });
  } catch (error) {
    console.error('API Content Update Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

// POST /api/clear_queue
api.post('/clear_queue', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  const isMod = await checkIfModerator(username);

  if (!isMod) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Unauthorized' }, 403);
  }

  try {
    // In Devvit, we can approve items in the modqueue.
    // For demonstration and real utility, we fetch reports and approve them to clear the queue.
    const modqueue = await reddit.getModQueue({ subreddit: context.subredditName, type: 'all' }).all();
    let count = 0;
    
    for (const item of modqueue) {
      if (item.id) {
        await reddit.approve(item.id);
        count++;
      }
    }

    return c.json<ClearQueueResponse>({
      type: 'clear_queue',
      success: true,
      count,
    });
  } catch (error) {
    console.error('API Clear Queue Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});
