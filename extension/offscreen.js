// Reports the current color scheme to the service worker, and again whenever
// the browser switches between light and dark.
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function reportColorScheme(scheme) {
  const result = chrome.runtime.sendMessage({ type: 'color-scheme', scheme });
  if (result && typeof result.catch === 'function') {
    result.catch(() => {});
  }
}

darkQuery.addEventListener('change', (event) => {
  reportColorScheme(event.matches ? 'dark' : 'light');
});

reportColorScheme(darkQuery.matches ? 'dark' : 'light');
