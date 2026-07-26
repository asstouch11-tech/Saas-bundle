const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function formatTime(ms) {
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  const remainMins = mins % 60;
  if (hrs < 24) return `${hrs}h ${remainMins}m ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function getDomain(url) {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
}

function getFavicon(url) {
  try {
    return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=32`;
  } catch {
    return '';
  }
}

async function loadData() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getData' });
    return response;
  } catch {
    return null;
  }
}

async function loadMemoryInfo() {
  try {
    const info = await chrome.runtime.sendMessage({ action: 'getMemoryInfo' });
    return info;
  } catch {
    return null;
  }
}

function getTabStatus(tab, activity, now) {
  if (tab.discarded) return 'suspended';
  if (tab.active) return 'active';
  const lastActive = activity[String(tab.id)];
  if (!lastActive) return 'inactive';
  const elapsed = now - lastActive;
  if (elapsed > 600000) return 'inactive';
  return 'active';
}

function renderTabList(data) {
  const { tabs, activity, stats } = data;
  const container = $('#tabList');
  const now = Date.now();

  const sorted = [...tabs].sort((a, b) => {
    const aAct = activity[String(a.id)] || 0;
    const bAct = activity[String(b.id)] || 0;
    return bAct - aAct;
  });

  if (!sorted.length) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">
          <rect x="2" y="3" width="20" height="14" rx="2"/>
          <path d="M8 21h8M12 17v4"/>
        </svg>
        <p>No tabs open</p>
      </div>`;
    return;
  }

  container.innerHTML = sorted.map(tab => {
    const status = getTabStatus(tab, activity, now);
    const lastActive = activity[String(tab.id)];
    const timeAgo = lastActive ? formatTime(now - lastActive) : 'never';
    const domain = tab.url ? getDomain(tab.url) : 'unknown';
    const favicon = tab.url ? getFavicon(tab.url) : '';
    const isSuspended = stats.suspendedTabs && stats.suspendedTabs[String(tab.id)];

    return `
      <div class="tab-item ${status === 'suspended' ? 'suspended' : ''} ${tab.active ? 'active' : ''}" data-tab-id="${tab.id}">
        <div class="tab-favicon">
          ${favicon ? `<img src="${favicon}" width="16" height="16" alt="">` : '🌐'}
        </div>
        <div class="tab-info">
          <div class="tab-title" title="${escapeHtml(tab.title || 'Untitled')}">${escapeHtml(tab.title || 'Untitled')}</div>
          <div class="tab-meta">
            <span>${escapeHtml(domain)}</span>
            <span class="dot"></span>
            <span>${timeAgo}</span>
          </div>
        </div>
        <span class="tab-status ${status}">${status}</span>
        <div class="tab-actions">
          ${status === 'suspended'
            ? `<button class="tab-action-btn restore" data-action="restore" title="Restore tab">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
               </button>`
            : `<button class="tab-action-btn suspend" data-action="suspend" title="Suspend tab">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <rect x="6" y="4" width="4" height="16"/>
                  <rect x="14" y="4" width="4" height="16"/>
                </svg>
               </button>`
          }
        </div>
      </div>`;
  }).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function updateStats(data) {
  const memInfo = await loadMemoryInfo();
  const { tabs, stats } = data;

  const totalTabs = tabs.length;
  const suspendedTabs = tabs.filter(t => t.discarded).length;
  const totalSaved = stats.memorySavedMB || 0;

  $('#tabCount').textContent = totalTabs;
  $('#suspendedCount').textContent = suspendedTabs;
  $('#memorySaved').textContent = totalSaved >= 1024
    ? `${(totalSaved / 1024).toFixed(1)} GB`
    : `${totalSaved} MB`;

  if (memInfo) {
    const freeGB = (memInfo.availableCapacity / 1024 / 1024 / 1024).toFixed(1);
    $('#systemMemory').textContent = `${freeGB} GB`;
  }
}

async function refresh() {
  const data = await loadData();
  if (!data) return;
  updateStats(data);
  renderTabList(data);
}

$('#tabList').addEventListener('click', async (e) => {
  const btn = e.target.closest('.tab-action-btn');
  if (!btn) return;

  const tabItem = btn.closest('.tab-item');
  if (!tabItem) return;

  const tabId = parseInt(tabItem.dataset.tabId);
  const action = btn.dataset.action;

  if (action === 'suspend') {
    await chrome.runtime.sendMessage({ action: 'suspendTab', tabId });
  } else if (action === 'restore') {
    await chrome.runtime.sendMessage({ action: 'restoreTab', tabId });
  }

  refresh();
});

$('#suspendAllBtn').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ action: 'suspendAllInactive' });
  refresh();
});

$('#settingsBtn').addEventListener('click', () => {
  $('#settingsPanel').classList.remove('hidden');
  $('#app').classList.add('hidden');
  loadSettings();
});

$('#settingsBackBtn').addEventListener('click', () => {
  $('#settingsPanel').classList.add('hidden');
  $('#app').classList.remove('hidden');
  refresh();
});

async function loadSettings() {
  const data = await loadData();
  if (!data) return;
  const settings = data.settings;

  $('#timeoutSlider').value = settings.timeoutMinutes;
  $('#timeoutLabel').textContent = `${settings.timeoutMinutes} min`;
  $('#themeToggle').checked = settings.theme === 'dark';
  $('#whitelistInput').value = (settings.whitelist || []).join('\n');
}

$('#timeoutSlider').addEventListener('input', (e) => {
  const val = e.target.value;
  $('#timeoutLabel').textContent = `${val} min`;
  debounceSaveSettings();
});

$('#whitelistInput').addEventListener('input', debounceSaveSettings);
$('#themeToggle').addEventListener('change', debounceSaveSettings);

let saveTimeout;

function debounceSaveSettings() {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(saveSettings, 500);
}

async function saveSettings() {
  const whitelistRaw = $('#whitelistInput').value;
  const whitelist = whitelistRaw.split('\n')
    .map(s => s.trim())
    .filter(s => s.length > 0);

  const settings = {
    timeoutMinutes: parseInt($('#timeoutSlider').value),
    whitelist,
    theme: $('#themeToggle').checked ? 'dark' : 'light'
  };

  await chrome.runtime.sendMessage({ action: 'updateSettings', settings });
}

refresh();
setInterval(refresh, 5000);
