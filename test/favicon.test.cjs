const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const extension = join(__dirname, '..', 'extension');
const popup = readFileSync(join(extension, 'popup.js'), 'utf8');
const origin = 'chrome-extension://test-extension';
const historyUrl = 'https://private-history.example/path?keep=local';

test('popup keeps the favicon lookup and its one-shot fallback local', () => {
  const image = new EventTarget();
  const requests = [];
  Object.defineProperty(image, 'src', { set: url => requests.push(url) });
  const list = {
    innerHTML: '',
    querySelectorAll: selector => selector === 'img.favicon' ? [image] : [],
  };
  const document = {
    documentElement: {},
    getElementById: () => list,
    querySelectorAll: () => [],
    createElement: () => ({
      get innerHTML() {
        return String(this.textContent).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
      },
    }),
  };
  const chrome = {
    i18n: { getMessage: key => key, getUILanguage: () => 'en' },
    runtime: { getURL: path => new URL(path, origin + '/').href },
  };
  runInNewContext(popup + '\napplyI18n(); displayHistory(items);', {
    chrome, document, window: new EventTarget(),
    items: [{ url: historyUrl, title: 'Example', lastVisitTime: Date.now() }],
  });
  const source = list.innerHTML.match(/<img class="favicon" src="([^"]+)"/)[1];
  const lookup = new URL(source.replaceAll('&amp;', '&'));
  assert.equal(lookup.protocol + '//' + lookup.host, origin);
  assert.equal(lookup.pathname, '/_favicon/');
  assert.equal(lookup.searchParams.get('pageUrl'), historyUrl);
  assert.deepEqual(requests, []);
  image.dispatchEvent(new Event('error'));
  image.dispatchEvent(new Event('error'));
  assert.deepEqual(requests, [origin + '/icons/icon16.png']);
});

test('extension pages allow image requests only to the extension origin', () => {
  const manifest = JSON.parse(readFileSync(join(extension, 'manifest.json'), 'utf8'));
  const directives = manifest.content_security_policy.extension_pages.split(';').map(s => s.trim());
  assert.equal(directives.find(s => s.startsWith('img-src ')), "img-src 'self'");
});
