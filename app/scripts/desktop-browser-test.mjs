import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { JSDOM } from 'jsdom';
process.env.LDH_DESKTOP_TOKEN = 'isolated-test-token-'.repeat(4);
const bridge = await import('../src/desktop-browser.mjs');
assert.equal(bridge.authorized(''), false);
assert.equal(bridge.authorized('incorrect'), false);
assert.equal(bridge.authorized(process.env.LDH_DESKTOP_TOKEN), true);
assert.equal(bridge.validChannelId('facebook-ab12cd34'), true);
assert.equal(bridge.validChannelId('../facebook'), false);
await assert.rejects(bridge.open('facebook', 'http://example.com'), /HTTPS/);
await assert.rejects(bridge.open('unknown', 'https://example.com'), /hợp lệ/);
const opening = bridge.open('facebook', 'https://example.com', { purpose: 'chat' });
const open = await bridge.nextCommand({ inline: true });
assert.equal(bridge.inlineSupported(), true);
assert.equal(open.target, 'facebook:chat');
bridge.complete({ id: open.id, ok: true });
const chat = await opening;
const evaluating = chat.gui('Runtime.evaluate', { expression: '1+1' });
const evaluate = await bridge.nextCommand();
assert.equal(bridge.inlineSupported(), false);
assert.equal(evaluate.target, open.target);
bridge.complete({ id: evaluate.id, ok: true, result: { result: { value: 2 } } });
assert.equal((await evaluating).result.value, 2);
chat.dong();
await assert.rejects(chat.gui('Runtime.evaluate'), /đóng/);
const closing = bridge.closeAutomation('facebook');
const close = await bridge.nextCommand();
assert.equal(close.op, 'close-automation');
bridge.complete({ id: close.id, ok: false, error: 'fixture failure' });
await assert.rejects(closing, /fixture failure/);
const timedOut = bridge.command('fixture-timeout', {}, 20);
const rejected = assert.rejects(timedOut, /trả lời/);
await delay(40);
await rejected;
assert.equal(bridge.complete({ id: 'missing', ok: true }), false);
// Read enabled state at import: a source server without the desktop host fails closed.
delete process.env.LDH_DESKTOP_TOKEN;
const source = await import('../src/desktop-browser.mjs?source');
await assert.rejects(source.open('facebook', 'https://example.com'), /Windows/);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ldh-desktop-session-test-'));
process.env.LDH_DATA_DIR = temp;
try {
  const profiles = await import('../src/profiles.mjs');
  const config = await import('../src/config.mjs');
  config.ghiBiMatKenh('facebook', { cach: 'trinh-duyet', ten: 'Fixture', ma_tk: 'test-only' });
  assert.equal(profiles.daKetNoi('facebook'), false, 'Legacy Chrome session needs native sign-in');
  config.ghiBiMatKenh('facebook', { engine: 'webview2' });
  assert.equal(
    profiles.daKetNoi('facebook'),
    true,
    'Embedded session is ready for chat and posting',
  );
  const { nutBoKiemTraTikTok, docTrangThaiFacebook, _thuDichFacebook } = await import(
    '../src/browser-automation.mjs'
  );
  const name = { id: 'p12345', page_id: '12345', ten: 'Fanpage mẫu', loai: 'trang' };
  const cookiePage = (id) => ({ cookie: async () => [{ name: 'i_user', value: id }] });
  await _thuDichFacebook.chuyenDich(cookiePage('12345'), 'facebook', name);
  await _thuDichFacebook.kiemDichFacebook(cookiePage('12345'), name);
  await assert.rejects(_thuDichFacebook.kiemDichFacebook(cookiePage('54321'), name), /đích đăng/);
  const facebookPage = (switchesTo) => {
    let active = '';
    let url = '';
    const clicks = [];
    const browser = {
      den: async (target) => {
        url = target;
      },
      url: async () => url,
      js: async () => 'complete',
      cookie: async () => (active ? [{ name: 'i_user', value: active }] : []),
      bamNeuCo: async (selector) => {
        if (selector.includes('Chuyển sang Trang')) {
          clicks.push('page');
          return true;
        }
        if (selector.includes('Fanpage mẫu')) {
          clicks.push('picker');
          active = switchesTo;
          return true;
        }
        return !selector.includes('alertdialog');
      },
    };
    return { browser, clicks };
  };
  const fixturePage = facebookPage('12345');
  await _thuDichFacebook.chuyenTrangFacebook(fixturePage.browser, name, async () => {});
  assert.deepEqual(fixturePage.clicks, ['page', 'picker']);
  const wrongPage = facebookPage('54321');
  await assert.rejects(
    _thuDichFacebook.chuyenTrangFacebook(wrongPage.browser, name, async () => {}),
    /trước khi tải clip/,
  );

  const fixture = new JSDOM(
    '<main><button id="send">Đăng</button></main>' +
      '<section role="alertdialog"><h2>Bật kiểm tra nội dung tự động?</h2>' +
      '<button id="later">Không bật</button><button>Bật</button></section>',
    { runScripts: 'outside-only', url: 'https://www.facebook.com/reels/create/' },
  );
  try {
    const { window } = fixture;
    const { document } = window;
    window.HTMLElement.prototype.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 40,
      height: 20,
      bottom: 20,
    });
    const later = document.querySelector('#later');
    document.elementFromPoint = () => later;
    const dismiss = () => window.eval(`(${nutBoKiemTraTikTok.toString()})()`);
    assert.equal(dismiss(), later);
    document.querySelector('h2').textContent = 'Tiếp tục đăng?';
    assert.equal(dismiss(), null, 'the popup closer must leave publish confirmations alone');
    document.querySelector('h2').textContent = 'Bật kiểm tra nội dung tự động?';
    document.elementFromPoint = () => document.querySelector('#send');
    assert.equal(dismiss(), null, 'the popup closer must skip covered buttons');
    later.setAttribute('aria-label', 'Chuyển trang cá nhân');
    const selectFacebook = _thuDichFacebook.nutChuyenFacebook(
      ['Chuyển trang cá nhân'],
      '[role="alertdialog"]',
    );
    assert.equal(window.eval('(() => {' + selectFacebook + '})()'), later);
    document.body.innerText = 'Đang đăng';
    const facebook = () =>
      window.eval(`(${docTrangThaiFacebook.toString()})(false, location.href)`);
    assert.equal(facebook().trangThai, 'dang');
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div role="status">Thước phim đã được đăng</div>',
    );
    document.querySelector('[role="status"]').innerText = 'Thước phim đã được đăng';
    assert.equal(
      facebook().trangThai,
      'xong',
      'the success message outranks a stale progress label',
    );
  } finally {
    fixture.window.close();
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
console.log(
  'Desktop transport OK: authentication, scope, CDP response, close, timeout, source guard.',
);
