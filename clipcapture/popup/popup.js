let allClips = [];
let currentCollection = 'default';
let collections = new Set();

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function formatDate(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diff = now - d;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getTypeIcon(type) {
  switch (type) {
    case 'selection': return 'text';
    case 'link': return '🔗';
    case 'page': return '📄';
    default: return '📋';
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function loadClips() {
  allClips = await chrome.runtime.sendMessage({ action: 'getClips' });
  collections = new Set(allClips.map(c => c.collection));
  renderClips();
  renderCollections();
}

function renderClips() {
  const container = $('#clipList');
  const searchTerm = $('#searchInput').value.toLowerCase();

  let filtered = allClips;
  if (searchTerm) {
    filtered = filtered.filter(c =>
      (c.text && c.text.toLowerCase().includes(searchTerm)) ||
      (c.title && c.title.toLowerCase().includes(searchTerm)) ||
      (c.url && c.url.toLowerCase().includes(searchTerm)) ||
      (c.pageTitle && c.pageTitle.toLowerCase().includes(searchTerm))
    );
  }
  if (currentCollection !== 'default') {
    filtered = filtered.filter(c => c.collection === currentCollection);
  }

  filtered.sort((a, b) => b.createdAt - a.createdAt);

  $('#clipCount').textContent = `${filtered.length} clip${filtered.length !== 1 ? 's' : ''}`;

  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">
          <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/>
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
        </svg>
        <p>${allClips.length ? 'No matching clips' : 'No clips yet'}</p>
        <span class="empty-hint">${allClips.length ? 'Try a different search' : 'Right-click any text, link, or page and select "Clip"'}</span>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map(c => `
    <div class="clip-item" data-clip-id="${c.id}">
      <div class="clip-icon">${getTypeIcon(c.type)}</div>
      <div class="clip-content">
        <div class="clip-title" title="${escapeHtml(c.title)}">${escapeHtml(c.title)}</div>
        ${c.type === 'selection' ? `<div class="clip-text">${escapeHtml(c.text?.slice(0, 200))}</div>` : ''}
        <div class="clip-meta">
          <span class="clip-type-badge">${c.type}</span>
          <span class="dot"></span>
          <span>${escapeHtml(c.pageTitle?.slice(0, 40) || getDomain(c.url))}</span>
          <span class="dot"></span>
          <span>${formatDate(c.createdAt)}</span>
        </div>
      </div>
      <button class="clip-delete" data-action="delete" title="Delete clip">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
  `).join('');
}

function getDomain(url) {
  try { return new URL(url).hostname.replace('www.', ''); }
  catch { return url; }
}

function renderCollections() {
  const bar = $('#collectionBar');
  const allCollections = ['default', ...Array.from(collections).filter(c => c !== 'default')];
  bar.innerHTML = allCollections.map(c =>
    `<button class="collection-btn ${c === currentCollection ? 'active' : ''}" data-collection="${c}">${c === 'default' ? 'All' : escapeHtml(c)}</button>`
  ).join('');
}

$('#clipList').addEventListener('click', async (e) => {
  const deleteBtn = e.target.closest('[data-action="delete"]');
  if (deleteBtn) {
    const item = deleteBtn.closest('.clip-item');
    if (item) {
      const clipId = item.dataset.clipId;
      await chrome.runtime.sendMessage({ action: 'removeClip', clipId });
      loadClips();
    }
    return;
  }

  const item = e.target.closest('.clip-item');
  if (item) {
    const clipId = item.dataset.clipId;
    const clip = allClips.find(c => c.id === clipId);
    if (clip && clip.url) {
      chrome.tabs.create({ url: clip.url });
    }
  }
});

$('#collectionBar').addEventListener('click', (e) => {
  const btn = e.target.closest('.collection-btn');
  if (!btn) return;
  currentCollection = btn.dataset.collection;
  renderCollections();
  renderClips();
});

$('#searchInput').addEventListener('input', () => renderClips());

$('#clearAllBtn').addEventListener('click', async () => {
  if (allClips.length === 0) return;
  if (confirm('Clear all clips? This cannot be undone.')) {
    await chrome.runtime.sendMessage({ action: 'clearAllClips' });
    loadClips();
  }
});

$('#exportBtn').addEventListener('click', () => {
  const footer = document.querySelector('.footer-actions');
  footer.style.display = footer.style.display === 'none' ? 'flex' : 'none';
});

async function exportClips(format) {
  const output = await chrome.runtime.sendMessage({ action: 'exportClips', format });
  const blob = new Blob([output], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const exts = { json: 'json', markdown: 'md', csv: 'csv' };
  a.download = `clipcapture-export.${exts[format] || 'txt'}`;
  a.click();
  URL.revokeObjectURL(url);
}

$('#exportJsonBtn').addEventListener('click', () => exportClips('json'));
$('#exportMdBtn').addEventListener('click', () => exportClips('markdown'));
$('#exportCsvBtn').addEventListener('click', () => exportClips('csv'));

loadClips();
