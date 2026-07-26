# Chrome Web Store Listing — RequestForge

## Item Name
RequestForge — Network Request Inspector & Exporter

## Short Description (132 chars max)
Capture, inspect, and export network requests. View headers, timing, and export as cURL, fetch(), or Python.

## Full Description

**RequestForge** is a lightweight developer tool that captures network requests from any page you visit. Inspect request and response headers, timing, status codes, and export requests as cURL commands, JavaScript fetch(), Python requests, or HTTPie — all without leaving your browser.

### Why RequestForge?

Stop switching between your browser and Postman just to inspect a request. RequestForge watches the network traffic on your current tab and gives you instant access to every request's details. Need to replay an API call? Export it as a cURL command with one click.

### Features

- **Live Request Capture**: Automatically captures all network requests from the active tab
- **Rich Detail View**: Inspect method, URL, status code, timing, size, IP, and cache status
- **Full Header Inspection**: View both request and response headers in a clean table format
- **Multiple Export Formats**:
  - **cURL** — Ready-to-run shell commands
  - **fetch()** — Browser-native JavaScript
  - **Python requests** — For scripting and automation
  - **HTTPie** — Modern HTTP client syntax
- **One-Click Copy**: Export any request to your clipboard instantly
- **Smart Filtering**: Filter by URL, method, or request type (XHR, Fetch, Script, etc.)
- **Open URL Directly**: Open any request URL in a new tab for quick testing
- **Per-Tab Tracking**: Requests are organized by tab — switch tabs to see different traffic
- **Keyboard Shortcut**: Open with `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
- **Zero Dependencies**: No desktop app needed. No account required. No data sent anywhere.
- **Dark Theme**: Easy on the eyes during long debugging sessions

### How It Works

1. Browse any website normally — RequestForge silently captures all network requests
2. Open the popup to see the request list for your current tab
3. Click any request to view full details: headers, timing, status, and more
4. Switch to the Export tab to get the request as cURL, fetch(), Python, or HTTPie
5. Copy and paste directly into your terminal or code editor

### Use Cases

- **API Debugging**: See exactly what data an API endpoint returns
- **Web Scraping**: Capture the exact requests needed for scraping scripts
- **Reverse Engineering**: Understand how web apps communicate with their backends
- **Learning**: See real-world API patterns and authentication flows
- **QA Testing**: Verify that requests have correct headers and parameters

### Permissions Explained

- **webRequest**: Reads network request data (URLs, headers, status codes)
- **storage**: Saves your preferences locally
- **tabs**: Knows which tab is active to show the right requests
- **Host permissions (all URLs)**: Captures requests for any website you visit

### Privacy

RequestForge processes all data locally in your browser. No data is ever sent to any server. There are no analytics, no tracking, and no third-party services.

Free, open-source, and built with Manifest V3.

## Categories
Developer Tools
(Also listed under: Productivity)

## Language
English only

## Screenshots (1280×800)

### Screenshot 1 — Request List
[Popup showing a list of captured network requests with method badges (GET, POST), status codes, URLs, type labels, and timestamps. Showing a mix of XHR, fetch, script, and stylesheet requests with the search/filter bar at top.]

### Screenshot 2 — Request Detail
[Detail view showing a selected request's full URL, overview grid (method, status, host, path, type, timing, size, IP, cache), and both request/response header tables with name-value pairs.]

### Screenshot 3 — Export View
[Export view showing a captured request formatted as a cURL command, with the format selector bar (curl, fetch, python, httpie) and the "Copy to Clipboard" button.]

## Promotional Tiles

### Small Tile (440×280)
[Icon + "Capture. Inspect. Export." — Dark background with the RequestForge lightning bolt icon]

### Large Tile (920×680)
[Full popup screenshot showing the request list with highlighted export tab]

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
