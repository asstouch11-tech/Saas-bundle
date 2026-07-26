# Chrome Web Store Listing — ClipCapture

## Item Name
ClipCapture — Right-Click Research Clipper

## Short Description (132 chars max)
Right-click any text, link, or page to clip it. Organize, search, and export your research — all stored locally.

## Full Description

**ClipCapture** is a privacy-first research clipper that lets you capture text selections, links, and entire pages with a single right-click. Everything is stored locally — no accounts, no cloud, no tracking.

### Why ClipCapture?

You read something important, but you don't have time to organize it right now. Right-click → Clip. Done. Later, open ClipCapture to search, filter, and export everything you've saved. It's like a personal research database that lives in your browser.

### Features

- **Three Capture Methods**:
  - **Clip Selection**: Right-click highlighted text to save it instantly
  - **Clip Link**: Save any link with its full URL
  - **Clip Page**: Save the current page title and URL
- **Smart Search**: Search across all your clips by text, title, or URL
- **Collection Filtering**: Organize clips into collections for different projects
- **Rich Metadata**: Each clip stores the source URL, page title, timestamp, and type
- **Easy Navigation**: Click any clip to open its source URL in a new tab
- **Multiple Export Formats**:
  - **JSON** — Full data export for programmatic use
  - **Markdown** — Readable list with clickable links
  - **CSV** — Spreadsheet-ready format
- **Desktop Notifications**: Confirmation when you clip something
- **One-Click Delete**: Remove individual clips or clear all with confirmation
- **Keyboard Shortcut**: Open with `Ctrl+Shift+C` (Windows) or `Cmd+Shift+C` (Mac)
- **Privacy First**: All data stored in your browser's local storage. Nothing is sent anywhere.

### How It Works

1. Browse any webpage
2. Select text, right-click a link, or right-click anywhere on a page
3. Choose "Clip" from the context menu
4. Open ClipCapture anytime to view, search, and manage your clips
5. Export your collection as JSON, Markdown, or CSV

### Use Cases

- **Researchers**: Clip quotes and sources as you browse
- **Students**: Save references for papers and projects
- **Writers**: Collect inspiration and source material
- **Developers**: Save documentation links and code snippets
- **Journalists**: Track sources and quotes for articles

### Permissions Explained

- **contextMenus**: Adds the "Clip" options to your right-click menu
- **storage**: Saves all your clips locally in your browser
- **tabs**: Reads the current tab's URL and title when you clip a page
- **notifications**: Shows a brief confirmation when something is clipped

### Privacy

ClipCapture never sends data anywhere. All clips are stored in your browser's local storage. The extension has no network requests, no analytics, and no third-party dependencies.

Free, open-source, and built with Manifest V3.

## Categories
Productivity > Tools
(Also listed under: Productivity > Workflow & Planning)

## Language
English only

## Screenshots (1280×800)

### Screenshot 1 — Clip List
[Popup showing a list of saved clips with type badges (selection, link, page), text previews, page titles, timestamps, and the search bar at the top with collection filter buttons.]

### Screenshot 2 — Context Menu
[Chrome window showing the right-click context menu with the "Clip selection" option highlighted, demonstrating how to save highlighted text.]

### Screenshot 3 — Export Options
[ClipCapture popup with the export format buttons (JSON, MD, CSV) visible in the footer, showing the user how to export their clip collection.]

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
