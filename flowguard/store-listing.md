# Chrome Web Store Listing — FlowGuard

## Item Name
FlowGuard — Distraction Blocker & Focus Timer

## Short Description (132 chars max)
Block distracting websites on a schedule. Stay focused during work hours with smart site blocking.

## Full Description

**FlowGuard** blocks distracting websites during your focus hours so you can get into flow and stay there. Set a schedule, add sites to block, and FlowGuard automatically redirects you to a friendly reminder page.

### Why FlowGuard?

Willpower is finite. Instead of fighting the urge to check social media, let FlowGuard block it entirely. When you try to visit a blocked site during focus hours, you get a clean "Site Blocked" page with the option to temporarily allow it.

### Features

- **Smart Schedule**: Set blocking hours and days. FlowGuard only blocks when you want it to.
- **Custom Block List**: Add any domain — social media, news, forums, video sites.
- **Temporary Override**: Need 5 minutes on a blocked site? Click "Allow 5 min" from the blocked page.
- **Visual Dashboard**: See blocked sites, today's blocked attempts, and current status at a glance.
- **Efficient Blocking**: Uses Chrome's declarativeNetRequest API — no content scripts, no performance impact.
- **Schedule Toggle**: One-click pause/resume all blocking.
- **Statistics**: Track how many times you've been blocked from distracting sites.
- **Privacy First**: All data stored locally. No accounts. No tracking.

### How It Works

1. Open FlowGuard and add domains you want to block (e.g., reddit.com, twitter.com)
2. Set your focus hours (e.g., 9 AM — 5 PM, weekdays)
3. When you try to visit a blocked site during focus hours, you see a blocked page
4. If you really need access, click "Allow 5 min" — it temporarily unblocks the site
5. Check the popup to see your stats and manage your list

### Use Cases

- **Remote Workers**: Block social media during work hours
- **Students**: Stay focused during study sessions
- **Freelancers**: Protect your deep work time
- **Anyone**: Reduce digital distractions and improve focus

### Permissions Explained

- **storage**: Saves your block list and schedule settings
- **declarativeNetRequest**: Blocks requests to specified domains (efficient, no performance cost)
- **alarms**: Checks schedule every 5 minutes to activate/deactivate blocking
- **tabs**: Reads the active tab URL for the "Add current site" feature

### Permissions (Host)

- All URLs: Required by declarativeNetRequest to block requests across all websites

### Privacy

FlowGuard operates entirely in your browser. No data is sent anywhere. No analytics, no tracking, no accounts.

Free, open-source, Manifest V3.

## Categories
Productivity > Tools | Well-being

## Language
English

---

## Package Checklist
- [x] manifest.json (MV3)
- [x] background.js
- [x] popup/popup.html, popup.css, popup.js
- [x] blocked/blocked.html, blocked.css, blocked.js
- [x] icons (16/48/128 PNG)
- [x] store listing
- [ ] screenshots (1280x800)
