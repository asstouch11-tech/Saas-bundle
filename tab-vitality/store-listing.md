# Chrome Web Store Listing — Tab Vitality

## Item Name
Tab Vitality — Smart Tab Memory Optimizer

## Short Description (132 chars max)
Reclaim RAM without closing tabs. See memory usage, auto-suspend inactive tabs, and keep your browser fast.

## Full Description

**Tab Vitality** is a lightweight, privacy-first tab manager that automatically suspends inactive tabs to free up system memory — keeping your browser fast and responsive without losing your workflow.

### Why Tab Vitality?

Open 20+ tabs? Chrome can consume 2–4 GB of RAM just sitting there. Tab Vitality intelligently identifies tabs you haven't touched in a while and suspends them, freeing their memory. When you need a tab back, just click it — Chrome reloads it instantly.

### Features

- **Auto-Suspend**: Configurable timer (5–120 min) automatically suspends inactive tabs
- **Memory Dashboard**: See at a glance how many tabs are open, suspended, and how much memory you've saved
- **Smart Whitelist**: Keep important tabs (Gmail, Slack, etc.) alive — never suspend them
- **Per-Tab Control**: Manually suspend or restore any tab with one click
- **Suspend All Inactive**: Free up all memory at once with the "Suspend Inactive" button
- **System Memory Monitor**: View available system RAM in the popup
- **Keyboard Shortcut**: Open Tab Vitality instantly with `Ctrl+Shift+V` (Windows) or `Cmd+Shift+V` (Mac)
- **Dark Theme**: Easy-on-the-eyes dark interface
- **Privacy First**: No data collection. No analytics. No user tracking. Everything stays local.

### How It Works

1. Tab Vitality tracks which tabs you're actively using
2. After a configurable period of inactivity, tabs are automatically suspended using Chrome's native discard mechanism
3. Suspended tabs remain visible in your tab bar — they're just unloaded from memory
4. Click any suspended tab or use the popup to instantly restore it

### Permissions Explained

- **tabs**: Needed to read tab URLs and titles for the activity list
- **storage**: Saves your settings and tab activity data locally
- **alarms**: Used for the periodic sweep that finds inactive tabs
- **idle**: Detects when you're away to trigger immediate suspension
- **system.memory**: Shows available system RAM in the dashboard

### Perfect For

- Developers with many research tabs open
- Researchers juggling multiple sources
- Anyone who keeps 20+ tabs open "for later"
- Users on memory-constrained laptops

Tab Vitality is free, open-source, and built with Manifest V3 for maximum security and performance.

## Categories
Productivity > Tools
(Also listed under: Productivity > Workflow & Planning)

## Language
English only

## Screenshots (1280×800)

### Screenshot 1 — Main Dashboard
[Screenshot showing the Tab Vitality popup with tab activity list, memory stats bar showing 24 tabs, 8 suspended, 640 MB saved, and 3.2 GB free RAM, with a mix of active and suspended tab entries]

### Screenshot 2 — Settings Panel
[Screenshot showing the Settings panel with the auto-suspend timeout slider set to 30 minutes, whitelist textarea with domains like "mail.google.com" and "github.com", and the dark theme toggle checked]

### Screenshot 3 — Action in Browser
[Screenshot showing the Chrome browser window with multiple tabs where several dimmed/suspended tabs are visible in the tab strip, with the Tab Vitality popup open showing suspended tab stats]

## Promotional Tiles

### Small Tile (440×280)
[Icon + "Reclaim RAM. Keep your tabs." — Dark background with the Tab Vitality icon]

### Large Tile (920×680)
[Dashboard mockup showing the memory savings counter with key features listed]

## Additional Fields

### Website
https://tabvitality.app (placeholder — not created yet)

### Support Email
support@tabvitality.app (placeholder — not created yet)

---

## Package Checklist
- [x] manifest.json (MV3)
- [x] background.js (service worker)
- [x] popup/popup.html
- [x] popup/popup.css
- [x] popup/popup.js
- [x] icons/icon16.png
- [x] icons/icon48.png
- [x] icons/icon128.png
- [ ] screenshots/ (1280x800 PNG — to be captured)
- [x] store listing description
