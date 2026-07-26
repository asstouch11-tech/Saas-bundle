chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'defineSelection',
    title: 'Define "%s"',
    contexts: ['selection']
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId === 'defineSelection' && info.selectionText) {
    const word = info.selectionText.trim().split(/\s+/)[0];
    const definition = await lookupWord(word);
    if (definition) {
      chrome.action.openPopup();
      chrome.storage.local.set({ pendingDefinition: definition });
    }
  }
});

async function lookupWord(word) {
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data[0]) return null;
    const entry = data[0];
    const meanings = (entry.meanings || []).slice(0, 2).map(m => ({
      partOfSpeech: m.partOfSpeech,
      definitions: (m.definitions || []).slice(0, 2).map(d => d.definition),
      synonyms: (m.synonyms || []).slice(0, 4)
    }));
    return {
      word: entry.word,
      phonetic: entry.phonetic || '',
      meanings,
      source: 'api.dictionaryapi.dev'
    };
  } catch {
    return null;
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'lookup') {
    lookupWord(message.word).then(sendResponse);
    return true;
  }
  if (message.action === 'getPendingDefinition') {
    chrome.storage.local.get('pendingDefinition').then(r => {
      sendResponse(r.pendingDefinition || null);
      chrome.storage.local.remove('pendingDefinition');
    });
    return true;
  }
});
