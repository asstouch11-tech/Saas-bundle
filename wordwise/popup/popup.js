const $ = (s) => document.querySelector(s);

function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

async function lookupWord(word) {
  word = word.trim().replace(/[^a-zA-Z-]/g, '');
  if (!word) return;

  $('#emptyState').classList.add('hidden');
  $('#resultArea').classList.remove('hidden');
  $('#wordDisplay').innerHTML = `<span class="word">${escapeHtml(word)}</span><span class="phonetic">Looking up...</span>`;
  $('#defList').innerHTML = '';
  $('#errorMsg').classList.add('hidden');

  const def = await chrome.runtime.sendMessage({ action: 'lookup', word });

  if (!def) {
    $('#wordDisplay').innerHTML = `<span class="word">${escapeHtml(word)}</span>`;
    $('#errorMsg').textContent = 'Word not found. Check spelling or try another word.';
    $('#errorMsg').classList.remove('hidden');
    return;
  }

  $('#wordDisplay').innerHTML = `
    <span class="word">${escapeHtml(def.word)}</span>
    ${def.phonetic ? `<span class="phonetic">${escapeHtml(def.phonetic)}</span>` : ''}
  `;

  $('#defList').innerHTML = def.meanings.map(m => `
    <div class="def-group">
      <div class="def-pos">${m.partOfSpeech}</div>
      ${m.definitions.map(d => `<div class="def-item">${escapeHtml(d)}</div>`).join('')}
      ${m.synonyms.length ? `<div class="def-syn">Synonyms: ${m.synonyms.map(s => `<span>${escapeHtml(s)}</span>`).join(', ')}</div>` : ''}
    </div>
  `).join('');
}

$('#searchBtn').addEventListener('click', () => lookupWord($('#wordInput').value));
$('#wordInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') lookupWord(e.target.value); });

(async () => {
  const pending = await chrome.runtime.sendMessage({ action: 'getPendingDefinition' });
  if (pending) {
    lookupWord(pending.word);
  }
})();
