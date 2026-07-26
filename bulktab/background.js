const STORAGE_KEY = 'bulktabPresets';

async function getPresets() {
  const r = await chrome.storage.local.get(STORAGE_KEY);
  return r.presets || [];
}

async function savePresets(presets) {
  await chrome.storage.local.set({ [STORAGE_KEY]: presets });
}

function isValidUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch { return false; }
}

function normalizeUrl(str) {
  str = str.trim();
  if (!str) return null;
  if (!/^https?:\/\//i.test(str)) str = 'http://' + str;
  if (isValidUrl(str)) return str;
  return null;
}

chrome.runtime.onInstalled.addListener(async () => {
  const r = await chrome.storage.local.get(STORAGE_KEY);
  if (!r.presets) await chrome.storage.local.set({ [STORAGE_KEY]: [] });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'getPresets':
      getPresets().then(p => sendResponse(p));
      return true;

    case 'savePreset':
      getPresets().then(presets => {
        const existing = presets.findIndex(p => p.name === message.preset.name);
        if (existing >= 0) presets[existing] = message.preset;
        else presets.push(message.preset);
        savePresets(presets).then(() => sendResponse({ success: true }));
      });
      return true;

    case 'deletePreset':
      getPresets().then(presets => {
        savePresets(presets.filter(p => p.name !== message.name)).then(() => sendResponse({ success: true }));
      });
      return true;

    case 'openUrls':
      const urls = message.urls;
      const delay = message.delay || 0;
      (async () => {
        for (let i = 0; i < urls.length; i++) {
          const url = normalizeUrl(urls[i]);
          if (!url) continue;
          if (i > 0 && delay > 0) await new Promise(r => setTimeout(r, delay));
          chrome.tabs.create({ url, active: false });
        }
        sendResponse({ success: true, count: urls.length });
      })();
      return true;
  }
});
