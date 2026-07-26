const MAX_REQUESTS = 500;
const requests = new Map();
let requestIdCounter = 0;

const METHOD_COLORS = {
  GET: '#66bb6a',
  POST: '#42a5f5',
  PUT: '#ffa726',
  PATCH: '#ab47bc',
  DELETE: '#ef5350',
  HEAD: '#78909c',
  OPTIONS: '#78909c'
};

function getMethodColor(method) {
  return METHOD_COLORS[method] || '#78909c';
}

function getTypeLabel(type) {
  const labels = {
    main_frame: 'Document',
    sub_frame: 'Frame',
    stylesheet: 'Stylesheet',
    script: 'Script',
    image: 'Image',
    font: 'Font',
    xhr: 'XHR',
    fetch: 'Fetch',
    websocket: 'WebSocket',
    ping: 'Ping',
    other: 'Other'
  };
  return labels[type] || type || 'Other';
}

function truncateUrl(url, maxLen = 80) {
  if (!url) return '';
  if (url.length <= maxLen) return url;
  return url.substring(0, maxLen - 3) + '...';
}

chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    if (details.tabId === -1) return;

    const id = ++requestIdCounter;
    const now = Date.now();

    requests.set(id, {
      id,
      tabId: details.tabId,
      url: details.url,
      method: details.method || 'GET',
      type: details.type,
      time: now,
      requestHeaders: null,
      responseHeaders: null,
      statusCode: null,
      statusLine: null,
      ip: null,
      fromCache: false,
      responseTime: null,
      requestSize: details.requestSize || 0,
      responseSize: 0,
      completed: false,
      error: null
    });

    while (requests.size > MAX_REQUESTS) {
      const oldestKey = requests.keys().next().value;
      requests.delete(oldestKey);
    }

    return {};
  },
  { urls: ['http://*/*', 'https://*/*'] },
  ['requestBody']
);

chrome.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    for (const [id, req] of requests) {
      if (req.tabId === details.tabId && req.url === details.url && !req.requestHeaders) {
        req.requestHeaders = details.requestHeaders || [];
        break;
      }
    }
    return {};
  },
  { urls: ['http://*/*', 'https://*/*'] },
  ['requestHeaders', 'extraHeaders']
);

chrome.webRequest.onHeadersReceived.addListener(
  (details) => {
    for (const [id, req] of requests) {
      if (req.tabId === details.tabId && req.url === details.url && !req.responseHeaders) {
        req.responseHeaders = details.responseHeaders || [];
        req.statusCode = details.statusCode;
        req.statusLine = details.statusLine;
        req.ip = details.ip;
        req.fromCache = details.fromCache;
        req.responseTime = details.timeStamp;
        break;
      }
    }
    return {};
  },
  { urls: ['http://*/*', 'https://*/*'] },
  ['responseHeaders', 'extraHeaders']
);

chrome.webRequest.onCompleted.addListener(
  (details) => {
    for (const [id, req] of requests) {
      if (req.tabId === details.tabId && req.url === details.url && !req.completed) {
        req.completed = true;
        req.statusCode = details.statusCode || req.statusCode;
        req.responseSize = details.responseSize || 0;
        req.ip = details.ip || req.ip;
        req.fromCache = details.fromCache || req.fromCache;
        req.responseTime = details.timeStamp;
        break;
      }
    }
  },
  { urls: ['http://*/*', 'https://*/*'] }
);

chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    for (const [id, req] of requests) {
      if (req.tabId === details.tabId && req.url === details.url && !req.completed) {
        req.completed = true;
        req.error = details.error;
        break;
      }
    }
  },
  { urls: ['http://*/*', 'https://*/*'] }
);

chrome.tabs.onRemoved.addListener((tabId) => {
  for (const [id, req] of requests) {
    if (req.tabId === tabId) {
      requests.delete(id);
    }
  }
});

function formatHeaders(headers) {
  if (!headers) return [];
  return headers.map(h => ({ name: h.name, value: h.value }));
}

function generateCurl(req) {
  let cmd = `curl -X ${req.method} '${req.url}'`;
  if (req.requestHeaders) {
    for (const h of req.requestHeaders) {
      const lower = h.name.toLowerCase();
      if (['host', 'cookie', 'user-agent', 'content-length', 'connection'].includes(lower)) continue;
      cmd += ` \\\n  -H '${h.name}: ${h.value}'`;
    }
  }
  return cmd;
}

function generateFetch(req) {
  let code = `fetch('${req.url}', {\n  method: '${req.method}'`;
  if (req.requestHeaders && req.requestHeaders.length > 0) {
    code += ',\n  headers: {';
    for (const h of req.requestHeaders) {
      const lower = h.name.toLowerCase();
      if (['host', 'cookie', 'user-agent', 'content-length', 'connection'].includes(lower)) continue;
      code += `\n    '${h.name}': '${h.value.replace(/'/g, "\\'")}',`;
    }
    code += '\n  }';
  }
  code += '\n});';
  return code;
}

function generatePython(req) {
  let code = `import requests\n\nresponse = requests.${req.method.toLowerCase()}(\n  '${req.url}'`;
  if (req.requestHeaders && req.requestHeaders.length > 0) {
    code += ',\n  headers={';
    for (const h of req.requestHeaders) {
      const lower = h.name.toLowerCase();
      if (['host', 'cookie', 'user-agent', 'content-length', 'connection'].includes(lower)) continue;
      code += `\n    '${h.name}': '${h.value.replace(/'/g, "\\'")}',`;
    }
    code += '\n  }';
  }
  code += '\n)';
  return code;
}

function generateHttpie(req) {
  let cmd = `http ${req.method} '${req.url}'`;
  if (req.requestHeaders) {
    for (const h of req.requestHeaders) {
      const lower = h.name.toLowerCase();
      if (['host', 'cookie', 'user-agent', 'content-length', 'connection'].includes(lower)) continue;
      cmd += ` \\\n  '${h.name}:${h.value}'`;
    }
  }
  return cmd;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'getRequests':
      const tabId = message.tabId;
      const result = [];
      for (const [id, req] of requests) {
        if (req.tabId === tabId || !tabId) {
          result.push({
            ...req,
            methodColor: getMethodColor(req.method),
            typeLabel: getTypeLabel(req.type),
            urlTruncated: truncateUrl(req.url)
          });
        }
      }
      result.sort((a, b) => b.time - a.time);
      sendResponse(result);
      return true;

    case 'getRequestDetail':
      const req = requests.get(Number(message.requestId));
      if (req) {
        sendResponse({
          ...req,
          requestHeaders: formatHeaders(req.requestHeaders),
          responseHeaders: formatHeaders(req.responseHeaders),
          curl: generateCurl(req),
          fetch: generateFetch(req),
          python: generatePython(req),
          httpie: generateHttpie(req)
        });
      } else {
        sendResponse(null);
      }
      return true;

    case 'clearRequests':
      const targetTabId = message.tabId;
      for (const [id, req] of requests) {
        if (req.tabId === targetTabId || !targetTabId) {
          requests.delete(id);
        }
      }
      sendResponse({ success: true });
      return true;

    case 'getTabsWithRequests':
      const tabIds = new Set();
      for (const [, req] of requests) {
        if (req.tabId > 0) tabIds.add(req.tabId);
      }
      Promise.all(
        [...tabIds].map(id =>
          chrome.tabs.get(id).catch(() => null)
        )
      ).then(tabs => {
        sendResponse(tabs.filter(Boolean));
      });
      return true;
  }
});
