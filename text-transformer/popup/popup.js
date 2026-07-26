const TRANSFORMS = [
  'UPPERCASE', 'lowercase', 'Title Case', 'camelCase', 'kebab-case', 'snake_case',
  'Remove Spaces', 'Reverse',
  'Sort Lines', 'Remove Duplicate Lines', 'Count Words',
  'Base64 Encode', 'Base64 Decode',
  'URL Encode', 'URL Decode',
  'JSON Format', 'JSON Minify',
  'Strip HTML Tags', 'Extract URLs'
];

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

function updateStats(text) {
  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lines = text ? text.split('\n').length : 0;
  $('#charCount').textContent = `${chars} chars`;
  $('#wordCount').textContent = `${words} words`;
  $('#lineCount').textContent = `${lines} lines`;
}

function renderTools() {
  const grid = $('#toolGrid');
  grid.innerHTML = TRANSFORMS.map(t =>
    `<button class="tool-btn" data-transform="${t}">${t}</button>`
  ).join('');
}

async function applyTransform(name, text) {
  if (!text.trim()) return;
  const result = await chrome.runtime.sendMessage({ action: 'transform', transform: name, text });
  showResult(name, result.result);
}

function showResult(label, text) {
  $('#resultLabel').textContent = label;
  $('#resultOutput').textContent = text;
  $('#resultArea').classList.remove('hidden');
}

$('#textInput').addEventListener('input', () => {
  updateStats($('#textInput').value);
});

$('#toolGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('.tool-btn');
  if (!btn) return;
  const text = $('#textInput').value;
  applyTransform(btn.dataset.transform, text);
});

$('#clearBtn').addEventListener('click', () => {
  $('#textInput').value = '';
  $('#resultArea').classList.add('hidden');
  updateStats('');
  $('#textInput').focus();
});

$('#copyBtn').addEventListener('click', async () => {
  const text = $('#resultOutput').textContent;
  try {
    await navigator.clipboard.writeText(text);
    $('#copyBtn').innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>';
    setTimeout(() => {
      $('#copyBtn').innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>';
    }, 1500);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
});

renderTools();
updateStats('');
