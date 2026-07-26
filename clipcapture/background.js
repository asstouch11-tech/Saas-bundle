const STORAGE_KEY = 'clips';
const MAX_CLIPS = 1000;

async function getClips() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result.clips || [];
}

async function saveClips(clips) {
  await chrome.storage.local.set({ [STORAGE_KEY]: clips });
}

async function addClip(data) {
  const clips = await getClips();
  if (clips.length >= MAX_CLIPS) clips.shift();

  const clip = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    type: data.type,
    text: data.text || '',
    title: data.title || data.text?.slice(0, 80) || 'Untitled',
    url: data.url || '',
    pageTitle: data.pageTitle || '',
    collection: data.collection || 'default',
    createdAt: Date.now(),
    favIconUrl: data.favIconUrl || ''
  };

  clips.push(clip);
  await saveClips(clips);
  return clip;
}

async function removeClip(clipId) {
  let clips = await getClips();
  clips = clips.filter(c => c.id !== clipId);
  await saveClips(clips);
}

async function updateClip(clipId, updates) {
  let clips = await getClips();
  const idx = clips.findIndex(c => c.id === clipId);
  if (idx !== -1) {
    clips[idx] = { ...clips[idx], ...updates };
    await saveClips(clips);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  if (!result.clips) {
    await chrome.storage.local.set({ [STORAGE_KEY]: [] });
  }

  chrome.contextMenus.create({
    id: 'clipSelection',
    title: 'Clip "%s"',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'clipLink',
    title: 'Clip this link',
    contexts: ['link']
  });

  chrome.contextMenus.create({
    id: 'clipPage',
    title: 'Clip this page',
    contexts: ['page']
  });

  chrome.contextMenus.create({
    id: 'separator1',
    type: 'separator',
    contexts: ['selection', 'link', 'page']
  });

  chrome.contextMenus.create({
    id: 'openClipCapture',
    title: 'Open ClipCapture',
    contexts: ['action']
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  switch (info.menuItemId) {
    case 'clipSelection':
      if (info.selectionText && tab) {
        await addClip({
          type: 'selection',
          text: info.selectionText,
          title: info.selectionText.slice(0, 80),
          url: tab.url,
          pageTitle: tab.title,
          favIconUrl: tab.favIconUrl || ''
        });
        await showNotification('Text clipped', `"${info.selectionText.slice(0, 50)}..."`);
      }
      break;

    case 'clipLink':
      if (info.linkUrl && tab) {
        await addClip({
          type: 'link',
          text: info.linkUrl,
          title: info.linkUrl,
          url: info.linkUrl,
          pageTitle: tab.title,
          favIconUrl: tab.favIconUrl || ''
        });
        await showNotification('Link clipped', info.linkUrl.slice(0, 60));
      }
      break;

    case 'clipPage':
      if (tab) {
        await addClip({
          type: 'page',
          text: tab.url,
          title: tab.title || 'Untitled page',
          url: tab.url,
          pageTitle: tab.title,
          favIconUrl: tab.favIconUrl || ''
        });
        await showNotification('Page clipped', tab.title?.slice(0, 60) || '');
      }
      break;

    case 'openClipCapture':
      chrome.action.openPopup();
      break;
  }
});

async function showNotification(title, message) {
  try {
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title,
      message: message || ''
    });
  } catch {
    // notifications may not be available
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'getClips':
      getClips().then(clips => sendResponse(clips));
      return true;

    case 'addClip':
      addClip(message.data).then(clip => sendResponse(clip));
      return true;

    case 'removeClip':
      removeClip(message.clipId).then(() => sendResponse({ success: true }));
      return true;

    case 'updateClip':
      updateClip(message.clipId, message.updates).then(() => sendResponse({ success: true }));
      return true;

    case 'clearAllClips':
      chrome.storage.local.set({ [STORAGE_KEY]: [] }).then(() => sendResponse({ success: true }));
      return true;

    case 'exportClips':
      getClips().then(clips => {
        const format = message.format || 'json';
        let output;
        switch (format) {
          case 'json':
            output = JSON.stringify(clips, null, 2);
            break;
          case 'markdown':
            output = clips.map(c => {
              const date = new Date(c.createdAt).toLocaleDateString();
              return `- [${c.title}](${c.url}) — clipped on ${date}`;
            }).join('\n');
            break;
          case 'csv':
            const header = 'id,type,title,url,pageTitle,createdAt\n';
            output = header + clips.map(c => {
              const esc = s => `"${(s || '').replace(/"/g, '""')}"`;
              return `${esc(c.id)},${esc(c.type)},${esc(c.title)},${esc(c.url)},${esc(c.pageTitle)},${c.createdAt}`;
            }).join('\n');
            break;
          default:
            output = JSON.stringify(clips, null, 2);
        }
        sendResponse(output);
      });
      return true;
  }
});
