const STORAGE_KEY = 'purchases';
const NOTIFIED_KEY = 'notifiedPurchases';

async function getPurchases() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result.purchases || [];
}

async function savePurchases(purchases) {
  await chrome.storage.local.set({ [STORAGE_KEY]: purchases });
}

async function getNotified() {
  const result = await chrome.storage.local.get(NOTIFIED_KEY);
  return result.notifiedPurchases || {};
}

async function saveNotified(notified) {
  await chrome.storage.local.set({ [NOTIFIED_KEY]: notified });
}

function daysUntil(deadline) {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const diff = deadlineDate - now;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  if (!result.purchases) {
    await chrome.storage.local.set({ [STORAGE_KEY]: [] });
  }
  await chrome.storage.local.set({ [NOTIFIED_KEY]: {} });
  chrome.alarms.create('checkDeadlines', { periodInMinutes: 60 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'checkDeadlines') {
    await checkDeadlines();
  }
});

async function checkDeadlines() {
  const purchases = await getPurchases();
  const notified = await getNotified();
  const now = Date.now();

  for (const p of purchases) {
    const deadline = new Date(p.deadline).getTime();
    const daysLeft = daysUntil(p.deadline);

    if (daysLeft <= 2 && daysLeft >= 0 && !notified[p.id]) {
      const title = daysLeft === 0
        ? '⚠️ Return deadline is TODAY!'
        : daysLeft === 1
          ? '⚠️ Return deadline TOMORROW!'
          : `⏰ Return deadline in ${daysLeft} days`;

      try {
        await chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon48.png',
          title,
          message: `${p.product} — return by ${new Date(p.deadline).toLocaleDateString()}`
        });
      } catch {}
      notified[p.id] = true;
    }

    if (deadline < now) {
      notified[p.id] = true;
    }
  }

  await saveNotified(notified);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'getPurchases':
      getPurchases().then(purchases => {
        const now = Date.now();
        purchases.forEach(p => {
          p.daysLeft = daysUntil(p.deadline);
          p.expired = new Date(p.deadline).getTime() < now;
        });
        sendResponse(purchases);
      });
      return true;

    case 'addPurchase':
      getPurchases().then(purchases => {
        const purchase = {
          id: Date.now().toString(36),
          product: message.data.product,
          store: message.data.store,
          price: message.data.price || '',
          deadline: message.data.deadline,
          category: message.data.category || 'Other',
          notes: message.data.notes || '',
          createdAt: Date.now()
        };
        purchases.push(purchase);
        return savePurchases(purchases).then(() => sendResponse(purchase));
      });
      return true;

    case 'removePurchase':
      getPurchases().then(purchases => {
        const filtered = purchases.filter(p => p.id !== message.purchaseId);
        return savePurchases(filtered).then(() => {
          getNotified().then(notified => {
            delete notified[message.purchaseId];
            saveNotified(notified);
            sendResponse({ success: true });
          });
        });
      });
      return true;

    case 'updatePurchase':
      getPurchases().then(purchases => {
        const idx = purchases.findIndex(p => p.id === message.purchaseId);
        if (idx !== -1) {
          purchases[idx] = { ...purchases[idx], ...message.updates };
          savePurchases(purchases).then(() => sendResponse({ success: true }));
        } else {
          sendResponse({ success: false });
        }
      });
      return true;
  }
});
