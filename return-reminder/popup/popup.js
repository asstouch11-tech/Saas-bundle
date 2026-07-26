let allPurchases = [];

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T23:59:59');
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function loadPurchases() {
  allPurchases = await chrome.runtime.sendMessage({ action: 'getPurchases' });
  renderPurchases();
}

function renderPurchases() {
  const container = $('#purchaseList');
  const searchTerm = $('#searchInput').value.toLowerCase();
  const filter = $('#filterSelect').value;

  let filtered = allPurchases;
  if (searchTerm) {
    filtered = filtered.filter(p =>
      p.product.toLowerCase().includes(searchTerm) ||
      p.store.toLowerCase().includes(searchTerm)
    );
  }
  if (filter === 'urgent') filtered = filtered.filter(p => p.daysLeft <= 2 && !p.expired);
  else if (filter === 'active') filtered = filtered.filter(p => !p.expired);
  else if (filter === 'expired') filtered = filtered.filter(p => p.expired);

  filtered.sort((a, b) => {
    if (a.expired !== b.expired) return a.expired ? 1 : -1;
    return a.daysLeft - b.daysLeft;
  });

  const total = allPurchases.length;
  const urgent = allPurchases.filter(p => p.daysLeft <= 2 && !p.expired).length;
  const expired = allPurchases.filter(p => p.expired).length;

  $('#totalCount').textContent = total;
  $('#urgentCount').textContent = urgent;
  $('#expiredCount').textContent = expired;
  $('#purchaseCount').textContent = `${filtered.length} purchase${filtered.length !== 1 ? 's' : ''}`;

  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        <p>${allPurchases.length ? 'No matching purchases' : 'No purchases tracked'}</p>
        <span class="empty-hint">${allPurchases.length ? 'Try adjusting filters' : 'Click + to add a purchase'}</span>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map(p => {
    const daysClass = p.expired ? 'expired' : p.daysLeft <= 2 ? 'urgent' : 'ok';
    const itemClass = p.expired ? 'expired' : p.daysLeft <= 2 ? 'urgent' : '';
    const daysText = p.expired ? 'EXPIRED' : p.daysLeft === 0 ? 'DUE' : `${p.daysLeft}d`;

    return `
      <div class="purchase-item ${itemClass}" data-purchase-id="${p.id}">
        <div class="purchase-info">
          <div class="purchase-product">${escapeHtml(p.product)}</div>
          <div class="purchase-meta">
            <span>${escapeHtml(p.store || '—')}</span>
            ${p.price ? '<span class="dot"></span><span>' + escapeHtml(p.price) + '</span>' : ''}
          </div>
        </div>
        <div class="purchase-deadline">
          <span class="deadline-days ${daysClass}">${daysText}</span>
          <span class="deadline-label">${formatDate(p.deadline)}</span>
        </div>
        <button class="purchase-delete" data-action="delete" title="Remove">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>`;
  }).join('');
}

$('#purchaseList').addEventListener('click', async (e) => {
  const del = e.target.closest('[data-action="delete"]');
  if (del) {
    const item = del.closest('.purchase-item');
    if (item) {
      await chrome.runtime.sendMessage({ action: 'removePurchase', purchaseId: item.dataset.purchaseId });
      loadPurchases();
    }
  }
});

$('#addBtn').addEventListener('click', () => {
  $('#app').classList.add('hidden');
  $('#addPanel').classList.remove('hidden');
  $('#productInput').focus();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 30);
  $('#deadlineInput').value = tomorrow.toISOString().split('T')[0];
});

$('#cancelAddBtn').addEventListener('click', () => {
  $('#addPanel').classList.add('hidden');
  $('#app').classList.remove('hidden');
});

$('#savePurchaseBtn').addEventListener('click', async () => {
  const product = $('#productInput').value.trim();
  const deadline = $('#deadlineInput').value;

  if (!product) { $('#productInput').focus(); return; }
  if (!deadline) { $('#deadlineInput').focus(); return; }

  await chrome.runtime.sendMessage({
    action: 'addPurchase',
    data: {
      product,
      store: $('#storeInput').value.trim(),
      price: $('#priceInput').value.trim(),
      deadline,
      category: $('#categorySelect').value,
      notes: $('#notesInput').value.trim()
    }
  });

  $('#productInput').value = '';
  $('#storeInput').value = '';
  $('#priceInput').value = '';
  $('#notesInput').value = '';
  $('#addPanel').classList.add('hidden');
  $('#app').classList.remove('hidden');
  loadPurchases();
});

$('#searchInput').addEventListener('input', () => renderPurchases());
$('#filterSelect').addEventListener('change', () => renderPurchases());

loadPurchases();
