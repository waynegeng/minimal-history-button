let allHistory = [];
let uiLanguage = 'en';
let dayFormatter = null;
let timeFormatter = null;

const COPY_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
  </svg>`;

const CHECK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>`;

function t(key, substitutions) {
  const message = chrome.i18n.getMessage(key, substitutions);
  return message || key;
}

function init() {
  // Apply i18n
  applyI18n();

  // Load initial 20 items from the past 30 days
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  chrome.history.search({
    text: '',
    startTime: thirtyDaysAgo,
    maxResults: 20
  }, (items) => {
    allHistory = items;
    displayHistory(items);
    document.getElementById('app').style.visibility = 'visible';

    // Lazy load remaining items after popup is displayed
    setTimeout(() => {
      loadMoreHistory();
    }, 100);
  });
}

function applyI18n() {
  uiLanguage = chrome.i18n.getUILanguage() || navigator.language || 'en';
  document.documentElement.lang = uiLanguage;

  // Locale-aware date/time formatters (fall back to English if the locale is unknown)
  const makeFormatter = (options) => {
    try {
      return new Intl.DateTimeFormat(uiLanguage, options);
    } catch (error) {
      return new Intl.DateTimeFormat('en', options);
    }
  };
  dayFormatter = makeFormatter({ year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
  timeFormatter = makeFormatter({ hour: '2-digit', minute: '2-digit' });

  // Elements with data-i18n attribute
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const message = chrome.i18n.getMessage(element.getAttribute('data-i18n'));
    if (message) {
      element.textContent = message;
    }
  });

  // Elements with data-i18n-placeholder attribute
  document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
    const message = chrome.i18n.getMessage(element.getAttribute('data-i18n-placeholder'));
    if (message) {
      element.placeholder = message;
    }
  });
}

function loadMoreHistory() {
  // Load up to 1000 items from the past 30 days
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  chrome.history.search({
    text: '',
    startTime: thirtyDaysAgo,
    maxResults: 1000
  }, (items) => {
    allHistory = items;
    // Update display if not searching
    const searchBar = document.getElementById('searchBar');
    if (!searchBar.value) {
      displayHistory(items);
    }
  });
}

function displayHistory(items) {
  const list = document.getElementById('historyList');

  if (!items.length) {
    list.innerHTML = `<div class="empty-state">${escapeHtml(t('noResults'))}</div>`;
    return;
  }

  // Newest first, then split into one section per calendar day
  const sorted = items.slice().sort((a, b) => b.lastVisitTime - a.lastVisitTime);

  let currentDay = null;
  let html = '';

  sorted.forEach(item => {
    const visited = new Date(item.lastVisitTime);
    const key = dayKey(visited);

    if (key !== currentDay) {
      currentDay = key;
      html += `<div class="day-header">${escapeHtml(dayLabel(visited))}</div>`;
    }

    const title = item.title || item.url;
    const domain = getDomain(item.url);

    html += `
      <div class="history-item" data-url="${escapeAttr(item.url)}" data-title="${escapeAttr(title)}">
        <img class="favicon" src="${escapeAttr(faviconSrc(item.url))}" data-domain="${escapeAttr(domain)}" width="16" height="16" alt="">
        <div class="history-item-title">${escapeHtml(title)}</div>
        <span class="history-item-time">${escapeHtml(timeFormatter.format(visited))}</span>
        <button class="copy-btn copy-title" title="${escapeAttr(t('copyTitle'))}">${COPY_ICON}</button>
        <button class="copy-btn copy-url" title="${escapeAttr(t('copyUrl'))}">${COPY_ICON}</button>
      </div>
    `;
  });

  list.innerHTML = html;

  // Local (bundled) favicon store is the primary source; use Google's service as a fallback
  list.querySelectorAll('img.favicon').forEach(img => {
    img.addEventListener('error', () => {
      if (img.dataset.fallbackApplied) {
        return;
      }
      img.dataset.fallbackApplied = '1';
      if (img.dataset.domain) {
        img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(img.dataset.domain)}&sz=64`;
      } else {
        img.src = chrome.runtime.getURL('icons/icon16.png');
      }
    });
  });

  list.querySelectorAll('.history-item').forEach(item => {
    const url = item.dataset.url;
    const title = item.dataset.title;

    // Copy title button
    const copyTitleBtn = item.querySelector('.copy-title');
    copyTitleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyText(title, copyTitleBtn);
    });

    // Copy URL button
    const copyUrlBtn = item.querySelector('.copy-url');
    copyUrlBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyText(url, copyUrlBtn);
    });

    // Reset copy buttons to the copy icon when leaving the row
    item.addEventListener('mouseleave', () => {
      resetCopyButton(copyTitleBtn);
      resetCopyButton(copyUrlBtn);
    });

    // Item click
    item.addEventListener('click', (e) => {
      if (e.target.closest('.copy-btn')) {
        return;
      }

      if (e.metaKey || e.ctrlKey) {
        chrome.tabs.create({ url });
      } else {
        chrome.tabs.update({ url });
      }

      // Close popup after navigation
      window.close();
    });
  });
}

function copyText(text, button) {
  const result = navigator.clipboard.writeText(text);
  if (result && typeof result.catch === 'function') {
    result.catch(() => {});
  }
  showCopyFeedback(button);
}

function showCopyFeedback(button) {
  // Change to check icon
  button.innerHTML = CHECK_ICON;
  button.style.color = '#1a73e8';
}

function resetCopyButton(button) {
  // Reset to copy icon
  button.innerHTML = COPY_ICON;
  button.style.color = '';
}

function faviconSrc(url) {
  // MV3 favicon API (Chrome 102+ / Brave): resolved from the local favicon store,
  // so no third-party (google.com) request is required.
  return chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`);
}

function getDomain(url) {
  try {
    return new URL(url).hostname;
  } catch (error) {
    return '';
  }
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function dayLabel(date) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfThatDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfThatDay) / 86400000);

  if (diffDays === 0) {
    return t('today');
  }
  if (diffDays === 1) {
    return t('yesterday');
  }
  return dayFormatter.format(date);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text == null ? '' : text;
  return div.innerHTML;
}

function escapeAttr(text) {
  return escapeHtml(text).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Brave ships the same Chromium extension APIs as Chrome, but exposes its own
// brave:// scheme which is the canonical URL for its built-in WebUI pages.
function isBraveBrowser() {
  try {
    if (navigator.brave && typeof navigator.brave.isBrave === 'function') {
      return true;
    }
  } catch (error) {
    // ignore
  }
  return /\bBrave\//.test(navigator.userAgent);
}

function openAllHistory(newTab) {
  const primary = isBraveBrowser() ? 'brave://history/' : 'chrome://history/';
  const candidates = [primary, primary === 'brave://history/' ? 'chrome://history/' : 'brave://history/'];

  const attempt = (index) => {
    if (index >= candidates.length) {
      // Could not open a history page; keep the popup open so the user can retry.
      return;
    }

    const url = candidates[index];
    const callback = () => {
      if (chrome.runtime.lastError) {
        attempt(index + 1);
      } else {
        window.close();
      }
    };

    if (newTab) {
      chrome.tabs.create({ url }, callback);
    } else {
      chrome.tabs.update({ url }, callback);
    }
  };

  attempt(0);
}

// The toolbar icon follows the browser color scheme; the service worker owns
// that logic, this is an extra nudge whenever the popup is opened.
function syncToolbarIcon() {
  if (!window.matchMedia) {
    return;
  }
  const scheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const result = chrome.runtime.sendMessage({ type: 'color-scheme', scheme });
  if (result && typeof result.catch === 'function') {
    result.catch(() => {});
  }
}

window.addEventListener('DOMContentLoaded', () => {
  syncToolbarIcon();

  // Search functionality
  document.getElementById('searchBar').addEventListener('input', (e) => {
    const search = e.target.value.toLowerCase();
    const filtered = search ? allHistory.filter(item => {
      return (item.title || '').toLowerCase().includes(search) ||
        item.url.toLowerCase().includes(search);
    }) : allHistory;
    displayHistory(filtered);
  });

  // View all history button
  document.getElementById('viewAllHistory').addEventListener('click', (e) => {
    openAllHistory(e.metaKey || e.ctrlKey);
  });

  init();
});
