// ===== BACKGROUND SERVICE WORKER =====

console.log('🚀 Unified Inbox Background Service Worker starting...');

// ===== CLIC SUR L'ICÔNE - OUVRE L'INTERFACE PRINCIPALE =====
chrome.action.onClicked.addListener((tab) => {
  chrome.tabs.create({ url: 'chrome://newtab' });
});

// ===== INSTALLATION =====
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Unified Inbox installed/reloaded:', details.reason);

  // Set default settings
  chrome.storage.local.get(['settings'], (result) => {
    if (!result.settings) {
      const defaultSettings = {
        theme: 'light',
        cardDensity: 'comfortable',
        autoRefresh: true,
        refreshFrequency: 15,
        darkMode: false
      };
      chrome.storage.local.set({ settings: defaultSettings });
    }
  });

  // Setup alarms for auto-refresh
  setupAlarms();
});

// ===== ALARMS =====
function setupAlarms() {
  chrome.storage.local.get(['settings'], (result) => {
    const settings = result.settings || {};

    if (settings.autoRefresh) {
      const frequency = settings.refreshFrequency || 15;
      chrome.alarms.create('refreshFeeds', {
        periodInMinutes: frequency
      });
      console.log(`Auto-refresh setup: every ${frequency} minutes`);
    }
  });
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'refreshFeeds') {
    console.log('🔄 Auto-refreshing feeds...');
    notifyContentToRefresh();
  }
});

function notifyContentToRefresh() {
  chrome.tabs.query({ url: ['chrome://newtab/*'] }, (tabs) => {
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, { action: 'refresh' });
    });
  });
}

// ===== SETTINGS CHANGES =====
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.settings) {
    const newSettings = changes.settings.newValue;

    // Update alarms if refresh settings changed
    if (changes.settings.oldValue) {
      const oldFreq = changes.settings.oldValue.refreshFrequency;
      const newFreq = newSettings.refreshFrequency;
      const oldAuto = changes.settings.oldValue.autoRefresh;
      const newAuto = newSettings.autoRefresh;

      if (oldFreq !== newFreq || oldAuto !== newAuto) {
        chrome.alarms.clear('refreshFeeds');

        if (newAuto) {
          chrome.alarms.create('refreshFeeds', {
            periodInMinutes: newFreq
          });
          console.log(`Alarms updated: every ${newFreq} minutes`);
        }
      }
    }
  }
});

// ===== MESSAGE HANDLING =====
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Message received:', request.action);

  switch (request.action) {
    case 'fetchRSS':
      handleRSSFetch(request.url)
        .then(data => sendResponse(data))
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'fetchGmail':
      handleGmailFetch()
        .then(data => sendResponse(data))
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'authenticateGmail':
      handleGmailAuth()
        .then(data => sendResponse(data))
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'getAuthToken':
      getAuthToken()
        .then(token => sendResponse({ token }))
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'clearData':
      handleClearData()
        .then(() => sendResponse({ success: true }))
        .catch(error => sendResponse({ error: error.message }));
      return true;

    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// ===== RSS FETCHING =====
async function handleRSSFetch(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const text = await response.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(text, 'text/xml');

    // Check for parsing errors
    const parseError = xml.querySelector('parsererror');
    if (parseError) {
      throw new Error('Invalid RSS feed format');
    }

    const channel = xml.querySelector('channel');
    if (!channel) {
      throw new Error('No channel found in RSS feed');
    }

    const title = channel.querySelector('title')?.textContent || 'Untitled Feed';
    const description = channel.querySelector('description')?.textContent || '';
    const items = Array.from(channel.querySelectorAll('item')).map(item => ({
      title: item.querySelector('title')?.textContent || '',
      description: item.querySelector('description')?.textContent || '',
      link: item.querySelector('link')?.textContent || '',
      pubDate: item.querySelector('pubDate')?.textContent || '',
      guid: item.querySelector('guid')?.textContent || '',
      thumbnail: extractThumbnail(item)
    }));

    return {
      success: true,
      feed: {
        title,
        description,
        items
      }
    };

  } catch (error) {
    console.error('RSS fetch error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

function extractThumbnail(item) {
  // Try enclosure
  const enclosure = item.querySelector('enclosure[type^="image"]');
  if (enclosure?.getAttribute('url')) {
    return enclosure.getAttribute('url');
  }

  // Try media:content
  const mediaContent = item.querySelector('media\\:content, content[type^="image"]');
  if (mediaContent?.getAttribute('url')) {
    return mediaContent.getAttribute('url');
  }

  // Try to extract from description
  const description = item.querySelector('description')?.textContent || '';
  const imgMatch = description.match(/<img[^>]+src="([^">]+)"/);
  return imgMatch ? imgMatch[1] : null;
}

// ===== GMAIL AUTHENTICATION =====
async function handleGmailAuth() {
  try {
    const token = await chrome.identity.getAuthToken({
      interactive: true,
      scopes: ['https://www.googleapis.com/auth/gmail.readonly']
    });

    if (token) {
      return {
        success: true,
        authenticated: true,
        token
      };
    } else {
      return {
        success: false,
        authenticated: false,
        error: 'No token returned'
      };
    }
  } catch (error) {
    console.error('Gmail auth error:', error);
    return {
      success: false,
      authenticated: false,
      error: error.message
    };
  }
}

async function getAuthToken() {
  try {
    const token = await chrome.identity.getAuthToken({
      interactive: false,
      scopes: ['https://www.googleapis.com/auth/gmail.readonly']
    });
    return token;
  } catch (error) {
    throw new Error('Failed to get auth token');
  }
}

// ===== GMAIL FETCHING =====
async function handleGmailFetch() {
  try {
    const token = await getAuthToken();

    const response = await fetch(
      'https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=20&q=is:inbox',
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      if (response.status === 401) {
        // Token expired, clear it
        await chrome.identity.removeCachedAuthToken({ token });
        throw new Error('Token expired, please re-authenticate');
      }
      throw new Error(`Gmail API error: ${response.status}`);
    }

    const data = await response.json();
    const messages = data.messages || [];

    return {
      success: true,
      messages: messages.map(msg => ({
        id: msg.id,
        threadId: msg.threadId
      }))
    };

  } catch (error) {
    console.error('Gmail fetch error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// ===== DATA MANAGEMENT =====
async function handleClearData() {
  try {
    await chrome.storage.local.clear();

    // Revoke Google token
    try {
      const token = await chrome.identity.getAuthToken({ interactive: false });
      if (token) {
        await chrome.identity.removeCachedAuthToken({ token });
      }
    } catch (error) {
      console.error('Error revoking token:', error);
    }

    return { success: true };
  } catch (error) {
    console.error('Clear data error:', error);
    throw error;
  }
}

// ===== NOTIFICATIONS =====
function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title,
    message
  });
}

// ===== CONTEXT MENU =====
chrome.runtime.onStartup.addListener(() => {
  // Create context menu for adding RSS feeds
  chrome.contextMenus.create({
    id: 'addRSSFeed',
    title: 'Ajouter ce flux à Unified Inbox',
    contexts: ['link'],
    targetUrlPatterns: ['*://*/*rss*', '*://*/*feed*']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'addRSSFeed' && info.linkUrl) {
    chrome.tabs.sendMessage(tab.id, {
      action: 'addFeed',
      url: info.linkUrl
    });
  }
});

// ===== BADGE =====
async function updateBadge() {
  chrome.storage.local.get(['unreadCount'], (result) => {
    const count = result.unreadCount || 0;

    if (count > 0) {
      chrome.action.setBadgeText({ text: count.toString() });
      chrome.action.setBadgeBackgroundColor({ color: '#6366f1' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  });
}

// Update badge periodically
chrome.alarms.create('updateBadge', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'updateBadge') {
    updateBadge();
  }
});

console.log('✅ Unified Inbox Background Service Worker ready');