const TRANSFORMS = {
  UPPERCASE: { title: 'UPPERCASE', fn: s => s.toUpperCase() },
  lowercase: { title: 'lowercase', fn: s => s.toLowerCase() },
  'Title Case': { title: 'Title Case', fn: s => s.replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase()) },
  'camelCase': { title: 'camelCase', fn: s => s.replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()) },
  'kebab-case': { title: 'kebab-case', fn: s => s.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') },
  'snake_case': { title: 'snake_case', fn: s => s.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') },
  'Remove Spaces': { title: 'Remove Spaces', fn: s => s.replace(/\s+/g, '') },
  'Reverse': { title: 'Reverse', fn: s => s.split('').reverse().join('') },
  'Count Words': { title: 'Count Words', fn: s => `Words: ${s.trim() ? s.trim().split(/\s+/).length : 0}\nChars: ${s.length}\nLines: ${s.split('\n').length}` },
  'Sort Lines': { title: 'Sort Lines', fn: s => s.split('\n').filter(l => l.trim()).sort().join('\n') },
  'Remove Duplicate Lines': { title: 'Remove Duplicate Lines', fn: s => [...new Set(s.split('\n').filter(l => l.trim()))].join('\n') },
  'Base64 Encode': { title: 'Base64 Encode', fn: s => btoa(unescape(encodeURIComponent(s))) },
  'Base64 Decode': { title: 'Base64 Decode', fn: s => { try { return decodeURIComponent(escape(atob(s))); } catch { return 'Invalid Base64'; } } },
  'URL Encode': { title: 'URL Encode', fn: s => encodeURIComponent(s) },
  'URL Decode': { title: 'URL Decode', fn: s => { try { return decodeURIComponent(s); } catch { return 'Invalid URL encoding'; } } },
  'JSON Format': { title: 'JSON Format', fn: s => { try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return 'Invalid JSON'; } } },
  'JSON Minify': { title: 'JSON Minify', fn: s => { try { return JSON.stringify(JSON.parse(s)); } catch { return 'Invalid JSON'; } } },
  'Strip HTML Tags': { title: 'Strip HTML Tags', fn: s => s.replace(/<[^>]*>/g, '') },
  'Extract URLs': { title: 'Extract URLs', fn: s => (s.match(/https?:\/\/[^\s<>"']+/g) || []).join('\n') || 'No URLs found' }
};

async function copyToClipboard(text) {
  try {
    await chrome.clipboard.write({ text: [{ text }] });
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {
      console.error('Clipboard write failed:', e);
    }
  }
}

chrome.runtime.onInstalled.addListener(() => {
  const parent = chrome.contextMenus.create({
    id: 'textTransformer',
    title: 'TextTransformer',
    contexts: ['selection']
  });

  for (const [key, t] of Object.entries(TRANSFORMS)) {
    chrome.contextMenus.create({
      id: `transform_${key}`,
      title: t.title,
      parentId: 'textTransformer',
      contexts: ['selection']
    });
  }

  chrome.contextMenus.create({
    id: 'separator',
    type: 'separator',
    parentId: 'textTransformer',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'openTextTransformer',
    title: 'Open TextTransformer',
    parentId: 'textTransformer',
    contexts: ['selection']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'openTextTransformer') {
    chrome.action.openPopup();
    return;
  }

  if (info.menuItemId.startsWith('transform_')) {
    const key = info.menuItemId.replace('transform_', '');
    const transform = TRANSFORMS[key];
    if (transform && info.selectionText) {
      const result = transform.fn(info.selectionText);
      copyToClipboard(result);
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'transform') {
    const transform = TRANSFORMS[message.transform];
    if (transform) {
      sendResponse({ result: transform.fn(message.text) });
    } else {
      sendResponse({ result: 'Unknown transform' });
    }
    return true;
  }

  if (message.action === 'getTransforms') {
    sendResponse(Object.keys(TRANSFORMS));
    return true;
  }
});
