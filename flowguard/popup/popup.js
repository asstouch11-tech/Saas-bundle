let currentData = null;
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

async function loadData() {
  currentData = await chrome.runtime.sendMessage({ action: 'getData' });
  if (!currentData) return;
  render();
}

function render() {
  const { blockedSites, whitelist, schedule, stats, blocking } = currentData;

  $('#blockedCount').textContent = blockedSites.length;
  $('#todayBlocked').textContent = stats.totalBlocked || 0;

  const badge = $('#statusBadge');
  if (blocking && blockedSites.length > 0) {
    badge.textContent = 'Active';
    badge.className = 'status-badge active';
    $('#scheduleStatus').textContent = 'Active';
  } else {
    badge.textContent = schedule.enabled ? 'Paused' : 'Off';
    badge.className = 'status-badge inactive';
    $('#scheduleStatus').textContent = schedule.enabled ? 'Paused' : 'Off';
  }

  renderSites(blockedSites, whitelist);
  renderSchedule(schedule);
}

function renderSites(sites, whitelist) {
  const container = $('#siteList');
  const now = Date.now();

  if (!sites.length) {
    container.innerHTML = '<div class="empty-state">No sites blocked. Add a domain above.</div>';
    return;
  }

  container.innerHTML = sites.map(d => {
    const temp = whitelist[d];
    const remaining = temp ? Math.ceil((temp - now) / 60000) : 0;
    const note = temp && remaining > 0 ? ` (${remaining}min)` : '';
    return `<div class="site-item" data-domain="${d}">
      <span class="site-name">${d}${note ? `<span style="color:var(--success);font-size:10px">${escapeHtml(note)}</span>` : ''}</span>
      <button class="site-remove" data-action="remove" title="Remove">✕</button>
    </div>`;
  }).join('');
}

function renderSchedule(schedule) {
  $('#scheduleToggle').checked = schedule.enabled;
  populateTimeSelect($('#startHour'), schedule.startHour);
  populateTimeSelect($('#endHour'), schedule.endHour);

  $$('.day-btn').forEach(btn => {
    const day = parseInt(btn.dataset.day);
    btn.classList.toggle('active', schedule.days.includes(day));
  });
}

function populateTimeSelect(select, selected) {
  select.innerHTML = '';
  for (let h = 0; h < 24; h++) {
    const opt = document.createElement('option');
    opt.value = h;
    const ampm = h < 12 ? 'AM' : 'PM';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    opt.textContent = `${h12}:00 ${ampm}`;
    if (h === selected) opt.selected = true;
    select.appendChild(opt);
  }
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

$('#addSiteBtn').addEventListener('click', async () => {
  const input = $('#siteInput');
  const url = input.value.trim();
  if (!url) return;
  const result = await chrome.runtime.sendMessage({ action: 'addBlockedSite', url });
  if (result.success) {
    input.value = '';
    loadData();
  }
});

$('#siteInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('#addSiteBtn').click();
});

$('#siteList').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action="remove"]');
  if (btn) {
    const item = btn.closest('.site-item');
    const domain = item.dataset.domain;
    await chrome.runtime.sendMessage({ action: 'removeBlockedSite', domain });
    loadData();
  }
});

function readSchedule() {
  return {
    enabled: $('#scheduleToggle').checked,
    startHour: parseInt($('#startHour').value),
    endHour: parseInt($('#endHour').value),
    days: Array.from($$('.day-btn.active')).map(b => parseInt(b.dataset.day))
  };
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

const saveSchedule = debounce(async () => {
  const schedule = readSchedule();
  await chrome.runtime.sendMessage({ action: 'updateSchedule', schedule });
  loadData();
}, 300);

$('#scheduleToggle').addEventListener('change', saveSchedule);
$('#startHour').addEventListener('change', saveSchedule);
$('#endHour').addEventListener('change', saveSchedule);

$('#daysRow').addEventListener('click', (e) => {
  const btn = e.target.closest('.day-btn');
  if (!btn) return;
  btn.classList.toggle('active');
  saveSchedule();
});

$$('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    $$('.tab').forEach(t => t.classList.remove('active'));
    $$('.view').forEach(v => v.classList.remove('active'));
    tab.classList.add('active');
    $(`#${tab.dataset.tab}View`).classList.add('active');
  });
});

loadData();
