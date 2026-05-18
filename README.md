# Subreddit War Room

A native Devvit-powered moderation cockpit and interactive live-event dashboard for Reddit communities. The system intercepts comments, evaluates them in real-time against custom age and keyword filters, logs moderator shifts, and provides a speed-optimized workspace to defend high-traffic threads during traffic spikes (AMAs, sports matches, or major releases).

**Live Sandbox Subreddit:** [r/war_room_mod_mod_dev](https://www.reddit.com/r/war_room_mod_mod_dev)  
**Reddit App Console:** [developers.reddit.com/apps/war-room-mod-mod](https://developers.reddit.com/apps/war-room-mod-mod)

---

## Screenshots

### Subreddit Feed Live Hub
![Subreddit Feed Live Hub](images/1_subreddit_feed_live_hub.png)

### Secure Mod Control Button
![Secure Mod Control Button](images/2_mod_control_room_closed.png)

### Moderator Cockpit Dashboard
![Moderator Cockpit Dashboard](images/3_mod_cockpit_dashboard.png)

### High-Alert Mode Toggled
![High-Alert Mode Toggled](images/4_auto_moderation_toggled.png)

---

## How It Works

The system utilizes an event-driven Devvit trigger pipeline and serverless Redis storage to evaluate and action incoming comments instantly:

```text
User submits a comment in Subreddit
        ↓
Devvit event-trigger: `onCommentSubmit`
        ↓
   ┌────────────────────────────────────┐
   │                                    │
   │        Automated Rules Engine      │
   │  - Evaluates Author Account Age    │
   │  - Scans for Spam/Brigade Patterns │
   │                                    │
   └──────────────┬─────────────────────┘
                  ↓
       Is Violation Detected?
       ├── YES ──> Auto-removes/reports comment & Increments Redis counters
       └── NO  ──> Comment passes normal review
                  ↓
   ┌────────────────────────────────────┐
   │                                    │
   │       Developer Platform Redis     │
   │  - Updates real-time metrics       │
   │  - Syncs with active Mod Webview   │
   │                                    │
   └────────────────────────────────────┘
```

**Example interactions:**
- **Account Age Check:** A new comment is submitted by an account that is 2 days old. If the "New Account Ban Threshold" is set to 7 days, the serverless backend automatically removes the comment and logs the violation.
- **Spam Keyword Scan:** Comment contains flagged brigade phrases. The regex engine catches it, moves it to modqueue, and alerts the Mod Cockpit.
- **Announcement Broadcast:** Moderator types a live update in the cockpit. The app pushes the update to the public inline card instantly.

---

## Features

- **Interactive Feed Hub** — A public-facing community card displaying active shift guidelines, safety stats, and live mod announcements.
- **Mod Command Cockpit** — An exclusive, moderator-only expanded React dashboard for real-time traffic spike management.
- **Dynamic Age Filters** — Sliding controls to block contributions from fresh accounts (configurable from 0 to 30 days) to curb ban-evaders.
- **Real-Time Traffic Spike Alerts** — Visual warnings when comments per minute (CPM) surpass user-configured thresholds.
- **Brigade Keyword Scanners** — Regex pattern-matching routines scanning for coordinated raid terms and trolling.
- **One-Click Queue Cleaner** — Speed-optimized controls allowing moderators to approve or sweep pending queues instantly.
- **Automated Enforcements** — Toggleable automatic actions (removals vs. reports) based on community spike level.
- **Session logs & Modmail Reports** — Shift duration timers that archive session performance metrics and email summary archives to the mod team upon standing down.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Vite, React 18, Tailwind CSS |
| Backend | Hono (Serverless Web Framework) |
| Platform | Reddit Devvit (Developer Platform) |
| Database | Managed Serverless Redis |
| Language | TypeScript, HTML5, CSS3, JavaScript (ES6+) |
| Build Tool | Rollup / ESBuild |

---

## Core Components

```typescript
// Triggers - Serverless comment filtering router (src/server/routes/triggers.ts)
export const handleCommentSubmit = async (event: CommentSubmitEvent, context: TriggerContext) => {
  const author = event.author;
  const comment = event.comment;
  
  // 1. Fetch active shift configuration from serverless Redis
  const config = await getActiveConfig(context.redis);
  
  // 2. Perform Account Age & Keyword validation
  if (author.created_utc > Date.now() - config.minAccountAgeMs) {
    await reddit.removeComment(comment.id, "Account does not meet minimum age threshold.");
  }
};

// Frontend Integration - Real-time client hook (src/client/hooks/useWarRoom.ts)
export const useWarRoom = (context: DevvitContext) => {
  // Syncs and maintains real-time state between local React state, Redis, and Devvit webview triggers
  const [metrics, setMetrics] = useState<ShiftMetrics>({ scanned: 0, filtered: 0 });
  const [config, setConfig] = useState<WarRoomConfig>(defaultConfig);
};
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/config` | Retrieves the active War Room configuration (minimum age, CPM thresholds) |
| `POST` | `/api/config` | Updates the active War Room configuration settings |
| `POST` | `/api/action/activate` | Starts a live moderator shift and activates real-time Redis triggers |
| `POST` | `/api/action/deactivate` | Stands down the War Room and pushes summary report to modmail |
| `POST` | `/api/action/broadcast` | Publishes a live update string to the public community widget |

---

## Running Locally

```bash
# Clone the repository
git clone https://github.com/merezki-11/subreddit-war-room.git
cd subreddit-war-room

# Install dependencies
npm install
```

Make sure you are logged in to your Reddit account in your Devvit CLI:
```bash
npx devvit login
```

Start the local development playtest server on your sandbox subreddit:
```bash
npx devvit playtest <your_sandbox_subreddit>
```

Upload and deploy version to the Reddit App portal:
```bash
npx devvit upload
```

---

## Project Structure

```text
subreddit-war-room/
│
├── src/
│   ├── client/          # Vite/React Webview frontend
│   │   ├── components/  # Mod Dashboard & Public Widget views
│   │   ├── hooks/       # Real-time state synchronization logic
│   │   ├── index.css    # Premium HSL color scheme stylesheet
│   │   └── global.ts    # Typings and configurations
│   │
│   ├── server/          # Devvit Serverless Hono backend
│   │   ├── core/        # Post creation & Modmail archive logic
│   │   └── routes/      # Trigger events & REST API endpoints
│   │
│   └── shared/          # Shared interfaces and types
│
├── images/              # Screen assets for Devpost & GitHub
├── devvit.json          # Devvit App config & endpoint definitions
├── eslint.config.js     # Code-quality linter configurations
├── tsconfig.json        # TypeScript compile directives
└── README.md
```

---

## Author

**Macnelson Chibuike**
- GitHub: [@merezki-11](https://github.com/merezki-11)
- LinkedIn: [Macnelson Chibuike](https://www.linkedin.com/in/macnelson-chibuike)

---

## License

This project is open source and available under the [MIT License](LICENSE).
