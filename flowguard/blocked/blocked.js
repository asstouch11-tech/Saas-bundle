const params = new URLSearchParams(location.search);
const domain = params.get('domain') || 'this site';
document.getElementById('blockedDomain').textContent = domain;

chrome.runtime.sendMessage({ action: 'recordAttempt', domain });

document.getElementById('allow5min').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'temporarilyAllow', url: domain, minutes: 5 }, () => {
    window.location.href = `http://${domain}`;
  });
});

document.getElementById('allow30min').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'temporarilyAllow', url: domain, minutes: 30 }, () => {
    window.location.href = `http://${domain}`;
  });
});

document.getElementById('allowToday').addEventListener('click', () => {
  const now = new Date();
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const minutesLeft = Math.ceil((endOfDay - now) / 60000);
  chrome.runtime.sendMessage({ action: 'temporarilyAllow', url: domain, minutes: minutesLeft }, () => {
    window.location.href = `http://${domain}`;
  });
});
