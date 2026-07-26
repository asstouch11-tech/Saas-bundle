let selectedRequestId = null;
let currentTabId = null;
let currentFormat = 'curl';
let allRequests = [];
let allTabs = [];

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function statusClass(code) {
  if (!code) return 'pending';
  if (code < 300) return 'ok';
  if (code < 400) return 'redirect';
  if (code < 500) return 'client-error';
  return 'server-error';
}

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function loadRequests() {
  const tab = await getCurrentTab();
  if (!tab) return;
  currentTabId = tab.id;
  $('#currentTabLabel').textContent = tab.title
    ? tab.title.substring(0, 30) + (tab.title.length > 30 ? '...' : '')
    : 'Current tab';

  const reqs = await chrome.runtime.sendMessage({ action: 'getRequests', tabId: tab.id });
  allRequests = reqs;
  renderRequestList(reqs);
}

function renderRequestList(reqs) {
  const container = $('#requestList');
  const searchTerm = $('#searchInput').value.toLowerCase();
  const typeFilter = $('#typeFilter').value;

  let filtered = reqs;
  if (searchTerm) {
    filtered = filtered.filter(r =>
      r.url.toLowerCase().includes(searchTerm) ||
      r.method.toLowerCase().includes(searchTerm)
    );
  }
  if (typeFilter) {
    filtered = filtered.filter(r => r.type === typeFilter);
  }

  $('#requestCount').textContent = `${filtered.length} requests`;

  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
        </svg>
        <p>${reqs.length ? 'No matching requests' : 'No requests captured yet'}</p>
        <span class="empty-hint">${reqs.length ? 'Try adjusting your filters' : 'Browse any page to see network requests'}</span>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map(r => `
    <div class="req-item ${selectedRequestId === r.id ? 'selected' : ''}" data-request-id="${r.id}">
      <span class="req-method" style="color:${r.methodColor}">${r.method}</span>
      <span class="req-status ${statusClass(r.statusCode)}">${r.statusCode || '...'}</span>
      <span class="req-url" title="${escapeAttr(r.url)}">${escapeHtml(r.urlTruncated)}</span>
      <span class="req-type">${r.typeLabel}</span>
      <span class="req-time">${r.completed ? formatTime(r.time) : '...'}</span>
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escapeAttr(str) {
  return str.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function showDetail(requestId) {
  selectedRequestId = requestId;
  const detail = await chrome.runtime.sendMessage({ action: 'getRequestDetail', requestId });

  if (!detail) return;

  $('#detailTabBtn').disabled = false;
  $('#exportTabBtn').disabled = false;
  $('#detailTabBtn').classList.add('active');
  $('#requestsView').classList.remove('active');
  $('#detailView').classList.add('active');
  $('#exportView').classList.remove('active');

  const tabBtns = $$('.tab-btn');
  tabBtns.forEach(b => b.classList.remove('active'));
  $('#detailTabBtn').classList.add('active');

  const urlObj = new URL(detail.url);
  const timing = detail.completed
    ? `${((detail.responseTime - detail.time) / 1000).toFixed(2)}s`
    : 'pending';

  const reqHeaders = (detail.requestHeaders || []).map(h =>
    `<tr><td class="h-name">${escapeHtml(h.name)}</td><td class="h-value">${escapeHtml(h.value)}</td></tr>`
  ).join('');

  const resHeaders = (detail.responseHeaders || []).map(h =>
    `<tr><td class="h-name">${escapeHtml(h.name)}</td><td class="h-value">${escapeHtml(h.value)}</td></tr>`
  ).join('');

  $('#detailContent').innerHTML = `
    <div class="detail-section">
      <h3>Request URL</h3>
      <div class="detail-url">${escapeHtml(detail.url)}</div>
    </div>

    <div class="detail-section">
      <h3>Overview</h3>
      <div class="detail-grid">
        <span class="label">Method</span>
        <span class="value" style="color:${detail.methodColor}">${detail.method}</span>
        <span class="label">Status</span>
        <span class="value">${detail.statusCode || '—'} ${detail.statusLine ? '(' + escapeHtml(detail.statusLine.split(' ').slice(1).join(' ')) + ')' : ''}</span>
        <span class="label">Host</span>
        <span class="value">${escapeHtml(urlObj.hostname)}${urlObj.port ? ':' + urlObj.port : ''}</span>
        <span class="label">Path</span>
        <span class="value">${escapeHtml(urlObj.pathname)}</span>
        <span class="label">Type</span>
        <span class="value">${detail.typeLabel}</span>
        <span class="label">Timing</span>
        <span class="value">${timing}</span>
        <span class="label">Size</span>
        <span class="value">${detail.responseSize ? formatBytes(detail.responseSize) : '—'}</span>
        <span class="label">IP</span>
        <span class="value">${detail.ip || '—'}</span>
        <span class="label">Cache</span>
        <span class="value">${detail.fromCache ? 'Yes' : 'No'}</span>
      </div>
    </div>

    <div class="detail-section">
      <h3>Request Headers</h3>
      ${reqHeaders ? `<table class="header-table">${reqHeaders}</table>` : '<div class="detail-url" style="color:var(--text-secondary)">No headers captured</div>'}
    </div>

    <div class="detail-section">
      <h3>Response Headers</h3>
      ${resHeaders ? `<table class="header-table">${resHeaders}</table>` : '<div class="detail-url" style="color:var(--text-secondary)">No headers</div>'}
    </div>

    <div class="detail-actions">
      <button class="btn" onclick="openInTab('${escapeAttr(detail.url)}')">Open URL</button>
      <button class="btn" onclick="switchToExport('${detail.id}')">Export</button>
    </div>
  `;
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB'];
  let i = 0;
  let size = bytes;
  while (size >= 1024 && i < units.length - 1) { size /= 1024; i++; }
  return `${size.toFixed(1)} ${units[i]}`;
}

function openInTab(url) {
  chrome.tabs.create({ url });
}

async function switchToExport(requestId) {
  selectedRequestId = Number(requestId);
  await showExport(selectedRequestId);
}

async function showExport(requestId) {
  selectedRequestId = requestId;
  const detail = await chrome.runtime.sendMessage({ action: 'getRequestDetail', requestId });
  if (!detail) return;

  $('#detailTabBtn').disabled = false;
  $('#exportTabBtn').disabled = false;
  $$('.tab-btn').forEach(b => b.classList.remove('active'));
  $('#exportTabBtn').classList.add('active');
  $('#requestsView').classList.remove('active');
  $('#detailView').classList.remove('active');
  $('#exportView').classList.add('active');

  renderExportCode(detail);
}

function renderExportCode(detail) {
  const codeMap = {
    curl: detail.curl,
    fetch: detail.fetch,
    python: detail.python,
    httpie: detail.httpie
  };

  const code = codeMap[currentFormat] || '';

  $('#exportContent').innerHTML = `
    <div class="export-format-bar">
      ${['curl', 'fetch', 'python', 'httpie'].map(f =>
        `<button class="format-btn ${f === currentFormat ? 'active' : ''}" data-format="${f}">${f}</button>`
      ).join('')}
    </div>
    <pre class="export-code">${escapeHtml(code)}</pre>
    <button class="copy-btn" id="copyExportBtn">Copy to Clipboard</button>
  `;

  $$('.format-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFormat = btn.dataset.format;
      renderExportCode(detail);
    });
  });

  $('#copyExportBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      $('#copyExportBtn').textContent = 'Copied!';
      setTimeout(() => { $('#copyExportBtn').textContent = 'Copy to Clipboard'; }, 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      $('#copyExportBtn').textContent = 'Copied!';
      setTimeout(() => { $('#copyExportBtn').textContent = 'Copy to Clipboard'; }, 2000);
    }
  });
}

$('#requestList').addEventListener('click', async (e) => {
  const item = e.target.closest('.req-item');
  if (!item) return;
  const reqId = Number(item.dataset.requestId);
  await showDetail(reqId);
});

$$('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    $$('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    $('#requestsView').classList.toggle('active', tab === 'requests');
    $('#detailView').classList.toggle('active', tab === 'detail');
    $('#exportView').classList.toggle('active', tab === 'export');

    if (tab === 'detail' && selectedRequestId) {
      showDetail(selectedRequestId);
    }
    if (tab === 'export' && selectedRequestId) {
      showExport(selectedRequestId);
    }
  });
});

$('#clearBtn').addEventListener('click', async () => {
  const tab = await getCurrentTab();
  if (tab) {
    await chrome.runtime.sendMessage({ action: 'clearRequests', tabId: tab.id });
    selectedRequestId = null;
    loadRequests();
  }
});

$('#searchInput').addEventListener('input', () => {
  renderRequestList(allRequests);
});

$('#typeFilter').addEventListener('change', () => {
  renderRequestList(allRequests);
});

loadRequests();
setInterval(loadRequests, 3000);
