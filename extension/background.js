// Keeps the toolbar icon in sync with the browser's color scheme.
// An offscreen document is used because a service worker cannot evaluate
// `prefers-color-scheme` media queries itself.

const LIGHT_ICONS = {
  16: 'icons/icon16.png',
  32: 'icons/icon32.png',
  48: 'icons/icon48.png',
  128: 'icons/icon128.png'
};

const DARK_ICONS = {
  16: 'icons/icon16-dark.png',
  32: 'icons/icon32-dark.png',
  48: 'icons/icon48-dark.png',
  128: 'icons/icon128-dark.png'
};

async function applyColorScheme(scheme) {
  try {
    await chrome.action.setIcon({ path: scheme === 'dark' ? DARK_ICONS : LIGHT_ICONS });
  } catch (error) {
    // Ignore: the manifest default icon stays in place.
  }
}

async function ensureColorSchemeWatcher() {
  try {
    const contexts = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
    if (contexts.length > 0) {
      return;
    }
  } catch (error) {
    // getContexts is unavailable on older browsers; createDocument below will
    // simply report that the document already exists.
  }

  try {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['MATCH_MEDIA'],
      justification: 'Watch prefers-color-scheme so the toolbar icon follows the browser theme.'
    });
  } catch (error) {
    // Already created.
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message && message.type === 'color-scheme') {
    applyColorScheme(message.scheme);
  }
});

chrome.runtime.onStartup.addListener(ensureColorSchemeWatcher);
chrome.runtime.onInstalled.addListener(ensureColorSchemeWatcher);

ensureColorSchemeWatcher();
