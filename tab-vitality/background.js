const DEFAULT_SETTINGS = {
  timeoutMinutes: 30,
  whitelist: [],
  theme: 'dark'
};

const STORAGE_KEYS = {
  SETTINGS: 'settings',
  STATS: 'stats',
  TAB_ACTIVITY: 'tabActivity'
};

async function getSettings() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  return result.settings || DEFAULT_SETTINGS;
}

async function getStats() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.STATS);
  return result.stats || { totalSuspended: 0, memorySavedMB: 0, suspendedTabs: {} };
}

async function saveStats(stats) {
  await chrome.storage.local.set({ [STORAGE_KEYS.STATS]: stats });
}

async function getTabActivity() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.TAB_ACTIVITY);
  return result.tabActivity || {};
}

async function saveTabActivity(activity) {
  await chrome.storage.local.set({ [STORAGE_KEYS.TAB_ACTIVITY]: activity });
}

function isUrlWhitelisted(url, whitelist) {
  if (!url || !whitelist.length) return false;
  return whitelist.some(pattern => url.includes(pattern));
}

function shouldSkipTab(tab, whitelist) {
  if (!tab || !tab.url) return true;
  if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) return true;
  if (tab.url.startsWith('about:') || tab.url.startsWith('devtools://')) return true;
  if (tab.discarded) return true;
  if (isUrlWhitelisted(tab.url, whitelist)) return true;
  return false;
}

async function recordActivity(tabId) {
  const activity = await getTabActivity();
  activity[String(tabId)] = Date.now();
  await saveTabActivity(activity);
}

async function clearActivity(tabId) {
  const activity = await getTabActivity();
  delete activity[String(tabId)];
  await saveTabActivity(activity);
}

async function sweepInactiveTabs() {
  const settings = await getSettings();
  const timeout = settings.timeoutMinutes * 60 * 1000;
  const now = Date.now();
  const activity = await getTabActivity();

  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (shouldSkipTab(tab, settings.whitelist)) continue;

    const lastActive = activity[String(tab.id)];
    if (!lastActive) continue;

    if (now - lastActive >= timeout) {
      const stats = await getStats();
      stats.totalSuspended++;
      stats.memorySavedMB += 80;
      stats.suspendedTabs[String(tab.id)] = {
        url: tab.url,
        title: tab.title,
        suspendedAt: now
      };
      await saveStats(stats);

      await clearActivity(tab.id);
      chrome.tabs.discard(tab.id);
    }
  }
}

async function restoreTab(tabId) {
  const stats = await getStats();
  delete stats.suspendedTabs[String(tabId)];
  await saveStats(stats);
  await recordActivity(tabId);
}

async function initStats() {
  let stats = await getStats();
  if (!stats.suspendedTabs) {
    stats.suspendedTabs = {};
    await saveStats(stats);
  }

  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (!tab.discarded) {
      await recordActivity(tab.id);
    }
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  if (!result.settings) {
    await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: DEFAULT_SETTINGS });
  }

  await initStats();

  chrome.alarms.create('sweep', { periodInMinutes: 2 });
  chrome.alarms.create('syncDiscarded', { periodInMinutes: 5 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'sweep') {
    await sweepInactiveTabs();
  } else if (alarm.name === 'syncDiscarded') {
    const stats = await getStats();
    const tabs = await chrome.tabs.query({});
    const activeTabIds = new Set(tabs.map(t => String(t.id)));

    for (const tabIdStr of Object.keys(stats.suspendedTabs)) {
      if (!activeTabIds.has(tabIdStr)) {
        delete stats.suspendedTabs[tabIdStr];
      }
    }
    await saveStats(stats);
  }
});

chrome.tabs.onCreated.addListener(async (tab) => {
  if (!tab.discarded) {
    await recordActivity(tab.id);
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && !tab.discarded) {
    await recordActivity(tabId);
  }
  if (changeInfo.discarded === false) {
    await recordActivity(tabId);
    const stats = await getStats();
    delete stats.suspendedTabs[String(tabId)];
    await saveStats(stats);
  }
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  await recordActivity(activeInfo.tabId);
});

chrome.tabs.onReplaced.addListener(async (addedTabId) => {
  await recordActivity(addedTabId);
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  await clearActivity(tabId);
  const stats = await getStats();
  delete stats.suspendedTabs[String(tabId)];
  await saveStats(stats);
});

chrome.idle.onStateChanged.addListener(async (newState) => {
  if (newState === 'idle' || newState === 'locked') {
    await sweepInactiveTabs();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'getData':
      Promise.all([
        getSettings(),
        getStats(),
        getTabActivity(),
        chrome.tabs.query({})
      ]).then(([settings, stats, activity, tabs]) => {
        sendResponse({ settings, stats, activity, tabs });
      });
      return true;

    case 'updateSettings':
      chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: message.settings }).then(() => {
        sendResponse({ success: true });
      });
      return true;

    case 'suspendTab':
      chrome.tabs.discard(message.tabId).then(() => {
        sendResponse({ success: true });
      });
      return true;

    case 'restoreTab':
      chrome.tabs.update(message.tabId, { active: true }).then(() => {
        return restoreTab(message.tabId);
      }).then(() => {
        sendResponse({ success: true });
      });
      return true;

    case 'suspendAllInactive':
      chrome.tabs.query({}).then(tabs => {
        return getSettings().then(settings => {
          const promises = [];
          for (const tab of tabs) {
            if (!shouldSkipTab(tab, settings.whitelist)) {
              promises.push(chrome.tabs.discard(tab.id));
            }
          }
          return Promise.all(promises);
        });
      }).then(() => {
        sendResponse({ success: true });
      });
      return true;

    case 'getMemoryInfo':
      chrome.system.memory.getInfo().then(info => {
        sendResponse(info);
      });
      return true;
  }
});
