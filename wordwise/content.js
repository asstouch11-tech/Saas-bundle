let popupEl = null;

document.addEventListener('dblclick', async (e) => {
  const sel = window.getSelection();
  const text = sel.toString().trim();
  if (!text) return;

  const word = text.split(/\s+/)[0].replace(/[^a-zA-Z-]/g, '');
  if (word.length < 2) return;

  const range = sel.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  const definition = await chrome.runtime.sendMessage({ action: 'lookup', word });
  if (!definition) return;

  showPopup(definition, rect);
});

document.addEventListener('mousedown', (e) => {
  if (popupEl && !popupEl.contains(e.target)) {
    hidePopup();
  }
});

function showPopup(def, rect) {
  hidePopup();

  popupEl = document.createElement('div');
  popupEl.id = '__wordwise_popup';

  const meanings = def.meanings.map(m => `
    <div class="ww-meaning">
      <span class="ww-pos">${m.partOfSpeech}</span>
      ${m.definitions.map(d => `<div class="ww-def">${escapeHtml(d)}</div>`).join('')}
      ${m.synonyms.length ? `<div class="ww-syn">Synonyms: ${m.synonyms.map(s => `<span class="ww-syn-word">${escapeHtml(s)}</span>`).join(', ')}</div>` : ''}
    </div>
  `).join('');

  popupEl.innerHTML = `
    <div class="ww-header">
      <strong class="ww-word">${escapeHtml(def.word)}</strong>
      ${def.phonetic ? `<span class="ww-phonetic">${escapeHtml(def.phonetic)}</span>` : ''}
    </div>
    ${meanings}
    <div class="ww-footer">WordWise</div>
  `;

  const style = document.createElement('style');
  style.textContent = `
    #__wordwise_popup {
      position: fixed; z-index: 2147483647;
      background: #1a1a2e; color: #e0e0ee;
      border: 1px solid #2a2a44; border-radius: 10px;
      padding: 14px 16px; max-width: 360px; min-width: 220px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.5);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 13px; line-height: 1.5;
      pointer-events: auto;
    }
    #__wordwise_popup .ww-header { margin-bottom: 10px; }
    #__wordwise_popup .ww-word { font-size: 18px; color: #7cc; }
    #__wordwise_popup .ww-phonetic { color: #8888aa; margin-left: 8px; font-size: 12px; }
    #__wordwise_popup .ww-meaning { margin-bottom: 10px; }
    #__wordwise_popup .ww-pos { display: inline-block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #f0b040; margin-bottom: 3px; background: rgba(240,176,64,0.1); padding: 1px 6px; border-radius: 3px; }
    #__wordwise_popup .ww-def { color: #c0c0d0; margin: 3px 0; padding-left: 4px; font-size: 12px; }
    #__wordwise_popup .ww-syn { margin-top: 4px; font-size: 11px; color: #8888aa; }
    #__wordwise_popup .ww-syn-word { color: #a78bfa; }
    #__wordwise_popup .ww-footer { margin-top: 8px; font-size: 9px; color: #555; text-align: right; }
  `;

  popupEl.appendChild(style);

  let left = rect.left + window.scrollX;
  let top = rect.bottom + window.scrollY + 8;

  document.body.appendChild(popupEl);
  const pw = popupEl.offsetWidth;
  const ph = popupEl.offsetHeight;

  if (left + pw > window.innerWidth) left = window.innerWidth - pw - 10;
  if (left < 10) left = 10;
  if (top + ph > window.innerHeight + window.scrollY) {
    top = rect.top + window.scrollY - ph - 8;
  }
  if (top < window.scrollY + 10) top = window.scrollY + 10;

  popupEl.style.left = left + 'px';
  popupEl.style.top = top + 'px';
}

function hidePopup() {
  if (popupEl) { popupEl.remove(); popupEl = null; }
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
