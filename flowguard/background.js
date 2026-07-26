const STORAGE_KEYS = {
  BLOCKED_SITES: 'blockedSites',
  WHITELIST: 'whitelist',
  SCHEDULE: 'schedule',
  STATS: 'stats'
};

const DEFAULT_SCHEDULE = {
  enabled: true,
  startHour: 9,
  endHour: 17,
  days: [1, 2, 3, 4, 5]
};

async function getBlockedSites() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.BLOCKED_SITES);
  return result.blockedSites || [];
}

async function getWhitelist() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.WHITELIST);
  return result.whitelist || {};
}

async function getSchedule() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SCHEDULE);
  return result.schedule || DEFAULT_SCHEDULE;
}

function domainFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function isInSchedule(schedule) {
  if (!schedule.enabled) return true;
  const now = new Date();
  const day = now.getDay();
  if (!schedule.days.includes(day)) return false;
  const hour = now.getHours();
  return hour >= schedule.startHour && hour < schedule.endHour;
}

async function updateRules() {
  const blockedSites = await getBlockedSites();
  const whitelist = await getWhitelist();
  const schedule = await getSchedule();
  const blocking = isInSchedule(schedule);

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: Array.from({ length: 1000 }, (_, i) => i + 1)
  });

  if (!blocking || blockedSites.length === 0) return;

  const rules = [];
  for (let i = 0; i < blockedSites.length; i++) {
    const domain = blockedSites[i];
    if (!domain) continue;

    const ruleId = i + 1;
    const now = Date.now();
    const tempWhitelist = whitelist[domain];

    if (tempWhitelist && tempWhitelist > now) continue;

    rules.push({
      id: ruleId,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: { extensionPath: `/blocked/blocked.html?domain=${encodeURIComponent(domain)}` }
      },
      condition: {
        urlFilter: `||${domain}`,
        resourceTypes: ['main_frame']
      }
    });
  }

  if (rules.length > 0) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      addRules: rules
    });
  }
}

async function recordAttempt(domain) {
  const result = await chrome.storage.local.get(STORAGE_KEYS.STATS);
  const stats = result.stats || { attempts: {}, totalBlocked: 0 };
  stats.attempts[domain] = (stats.attempts[domain] || 0) + 1;
  stats.totalBlocked = (stats.totalBlocked || 0) + 1;
  await chrome.storage.local.set({ [STORAGE_KEYS.STATS]: stats });
}

chrome.runtime.onInstalled.addListener(async () => {
  const s = await chrome.storage.local.get(STORAGE_KEYS.SCHEDULE);
  if (!s.schedule) {
    await chrome.storage.local.set({ [STORAGE_KEYS.SCHEDULE]: DEFAULT_SCHEDULE });
  }
  const st = await chrome.storage.local.get(STORAGE_KEYS.STATS);
  if (!st.stats) {
    await chrome.storage.local.set({ [STORAGE_KEYS.STATS]: { attempts: {}, totalBlocked: 0 } });
  }
  await chrome.storage.local.set({ [STORAGE_KEYS.WHITELIST]: {} });
  await updateRules();
  chrome.alarms.create('checkSchedule', { periodInMinutes: 5 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'checkSchedule') {
    await updateRules();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'getData':
      Promise.all([
        getBlockedSites(),
        getWhitelist(),
        getSchedule(),
        chrome.storage.local.get(STORAGE_KEYS.STATS)
      ]).then(([blockedSites, whitelist, schedule, statsResult]) => {
        const now = Date.now();
        const activeWhitelist = {};
        for (const [domain, expiry] of Object.entries(whitelist)) {
          if (expiry > now) activeWhitelist[domain] = expiry;
        }
        sendResponse({
          blockedSites,
          whitelist: activeWhitelist,
          schedule,
          stats: statsResult.stats || { attempts: {}, totalBlocked: 0 },
          blocking: isInSchedule(schedule)
        });
      });
      return true;

    case 'updateBlockedSites':
      chrome.storage.local.set({ [STORAGE_KEYS.BLOCKED_SITES]: message.sites }).then(() => {
        updateRules().then(() => sendResponse({ success: true }));
      });
      return true;

    case 'addBlockedSite':
      getBlockedSites().then(sites => {
        const domain = domainFromUrl(message.url);
        if (domain && !sites.includes(domain)) {
          sites.push(domain);
          chrome.storage.local.set({ [STORAGE_KEYS.BLOCKED_SITES]: sites }).then(() => {
            updateRules().then(() => sendResponse({ success: true, domain }));
          });
        } else {
          sendResponse({ success: false, reason: 'already exists or invalid' });
        }
      });
      return true;

    case 'removeBlockedSite':
      getBlockedSites().then(sites => {
        const filtered = sites.filter(s => s !== message.domain);
        chrome.storage.local.set({ [STORAGE_KEYS.BLOCKED_SITES]: filtered }).then(() => {
          updateRules().then(() => sendResponse({ success: true }));
        });
      });
      return true;

    case 'updateSchedule':
      chrome.storage.local.set({ [STORAGE_KEYS.SCHEDULE]: message.schedule }).then(() => {
        updateRules().then(() => sendResponse({ success: true }));
      });
      return true;

    case 'temporarilyAllow':
      getWhitelist().then(wl => {
        const domain = domainFromUrl(message.url);
        const expiry = Date.now() + (message.minutes || 5) * 60 * 1000;
        wl[domain] = expiry;
        chrome.storage.local.set({ [STORAGE_KEYS.WHITELIST]: wl }).then(() => {
          updateRules().then(() => sendResponse({ success: true }));
        });
      });
      return true;

    case 'recordAttempt':
      recordAttempt(message.domain);
      return true;
  }
});
