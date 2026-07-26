const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

function getUrls() {
  return $('#urlInput').value.split('\n').filter(l => l.trim());
}

function updateCount() {
  const urls = getUrls();
  $('#urlCount').textContent = `${urls.length} URL${urls.length !== 1 ? 's' : ''}`;
}

async function loadPresets() {
  const presets = await chrome.runtime.sendMessage({ action: 'getPresets' });
  const sel = $('#presetSelect');
  sel.innerHTML = '<option value="">Load preset...</option>' +
    presets.map(p => `<option value="${escapeAttr(p.name)}">${escapeHtml(p.name)} (${p.urls.length})</option>`).join('');
}

function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
function escapeAttr(s) { return s.replace(/"/g, '&quot;'); }

$('#urlInput').addEventListener('input', updateCount);

$('#openAllBtn').addEventListener('click', () => {
  const urls = getUrls();
  if (!urls.length) return;
  const delay = parseInt($('#delaySelect').value);
  chrome.runtime.sendMessage({ action: 'openUrls', urls, delay });
});

$('#clearBtn').addEventListener('click', () => { $('#urlInput').value = ''; updateCount(); });
$('#sortBtn').addEventListener('click', () => {
  const urls = getUrls().sort();
  $('#urlInput').value = urls.join('\n');
  updateCount();
});
$('#dedupBtn').addEventListener('click', () => {
  const urls = [...new Set(getUrls())];
  $('#urlInput').value = urls.join('\n');
  updateCount();
});
$('#pasteBtn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    const existing = $('#urlInput').value;
    $('#urlInput').value = existing ? existing + '\n' + text : text;
    updateCount();
  } catch {}
});

$('#savePresetBtn').addEventListener('click', () => {
  const urls = getUrls();
  if (!urls.length) return;
  $('#presetPanel').classList.remove('hidden');
  $('#presetNameInput').value = '';
  $('#presetNameInput').focus();
});

$('#cancelPresetBtn').addEventListener('click', () => {
  $('#presetPanel').classList.add('hidden');
});

$('#confirmPresetBtn').addEventListener('click', async () => {
  const name = $('#presetNameInput').value.trim();
  if (!name) return;
  const urls = getUrls();
  await chrome.runtime.sendMessage({ action: 'savePreset', preset: { name, urls } });
  $('#presetPanel').classList.add('hidden');
  loadPresets();
});

$('#presetSelect').addEventListener('change', async () => {
  const name = $('#presetSelect').value;
  if (!name) return;
  const presets = await chrome.runtime.sendMessage({ action: 'getPresets' });
  const preset = presets.find(p => p.name === name);
  if (preset) {
    $('#urlInput').value = preset.urls.join('\n');
    updateCount();
  }
  $('#presetSelect').value = '';
});

updateCount();
loadPresets();
