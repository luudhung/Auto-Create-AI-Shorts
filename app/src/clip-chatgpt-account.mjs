import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { DU_LIEU, docJson, ghiJson } from './config.mjs';
import { timTrinhDuyet } from './browser-automation.mjs';

const folder = path.join(DU_LIEU, 'clip-ai', 'chatgpt');
const selection = path.join(folder, 'account.json');
const sessionId = /^session-[0-9a-f-]{36}$/;
let pending;
let failed = false;

export function clipChatgptAccount() {
  const state = docJson(selection, {});
  const privateAccount = state.shared !== true && sessionId.test(state.id || '');
  return {
    home: privateAccount ? path.join(folder, state.id) : '',
    email: privateAccount ? state.email || '' : '',
    savedEmail: state.email || '',
    hasSaved: sessionId.test(state.id || ''),
    pending: Boolean(pending),
    failed,
  };
}

export function selectClipChatgptAccount(shared) {
  if (pending) throw new Error('Hãy hoàn tất phiên đăng nhập ChatGPT đang mở.');
  const saved = docJson(selection, {});
  if (!shared && !sessionId.test(saved.id || ''))
    throw new Error('Chưa có tài khoản ChatGPT riêng.');
  ghiJson(selection, { ...saved, shared });
  failed = false;
}

export function privateCodexEnv(env, home) {
  if (!home) return env;
  const result = { ...env, CODEX_HOME: home };
  for (const key of [
    'CODEX_ACCESS_TOKEN',
    'CODEX_API_KEY',
    'OPENAI_BASE_URL',
    'CODEX_API_BASE_URL',
    'CODEX_OAUTH_CLIENT_ID_OVERRIDE',
    'CODEX_OAUTH_ISSUER_OVERRIDE',
  ])
    delete result[key];
  return result;
}

function openPrivateBrowser(browser, url, home) {
  const mode =
    path.basename(browser).toLowerCase() === 'msedge.exe' ? '--inprivate' : '--incognito';
  return new Promise((resolve, reject) => {
    const child = spawn(
      browser,
      [mode, '--new-window', '--user-data-dir=' + path.join(home, 'browser'), url],
      { detached: true, stdio: 'ignore' },
    );
    child.once('spawn', () => {
      child.unref();
      resolve();
    });
    child.once('error', reject);
  });
}

export async function startClipChatgptLogin(
  invocation,
  env,
  { open = openPrivateBrowser, browser = timTrinhDuyet() } = {},
) {
  if (pending) return;
  if (!browser) throw new Error('Cần Chrome hoặc Edge trên máy này để đăng nhập ChatGPT.');
  const id = 'session-' + randomUUID();
  const home = path.join(folder, id);
  // The CLI owns credentials and OAuth. The app only selects its isolated home.
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(home, 'config.toml'), 'cli_auth_credentials_store = "file"\n');
  const [file, args, options] = invocation;
  const child = spawn(file, args, {
    ...options,
    cwd: home,
    env: privateCodexEnv(env, home),
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  pending = child;
  failed = false;
  const output = createInterface({ input: child.stdout, crlfDelay: Infinity });
  const lines = output[Symbol.asyncIterator]();
  const timer = setTimeout(() => child.kill(), 8 * 60_000);
  const startup = setTimeout(() => child.kill(), 20_000);
  timer.unref();
  startup.unref();
  child.on('error', () => output.close());
  child.stdin.on('error', () => output.close());
  const send = (message) => child.stdin.write(JSON.stringify(message) + '\n');
  async function waitFor(matches) {
    for (;;) {
      const next = await lines.next();
      if (next.done) throw new Error('Phiên đăng nhập ChatGPT đã đóng.');
      const message = JSON.parse(next.value);
      if (!matches(message)) continue;
      if (message.error) throw new Error('Codex không mở được phiên đăng nhập.');
      return message;
    }
  }
  function finish() {
    clearTimeout(startup);
    clearTimeout(timer);
    output.close();
    child.stdin.end();
    child.kill();
    pending = undefined;
  }
  try {
    send({
      id: 0,
      method: 'initialize',
      params: { clientInfo: { name: 'nhip_clip_ai', title: 'Nhịp Clip AI', version: '1.0' } },
    });
    await waitFor((msg) => msg.id === 0);
    send({ method: 'initialized' });
    send({
      id: 1,
      method: 'account/login/start',
      params: { type: 'chatgpt', appBrand: 'chatgpt' },
    });
    const { result } = await waitFor((msg) => msg.id === 1);
    const url = new URL(result.authUrl);
    if (
      result.type !== 'chatgpt' ||
      !result.loginId ||
      url.origin !== 'https://auth.openai.com' ||
      url.username ||
      url.password
    )
      throw new Error('Codex không trả trang đăng nhập OpenAI hợp lệ.');
    await open(browser, url.href, home);
    clearTimeout(startup);
    const complete = async () => {
      const { params } = await waitFor(
        (msg) => msg.method === 'account/login/completed' && msg.params?.loginId === result.loginId,
      );
      if (!params.success) throw new Error('Đăng nhập ChatGPT chưa hoàn tất.');
      send({ id: 2, method: 'account/read', params: { refreshToken: false } });
      const { result: actual } = await waitFor((msg) => msg.id === 2);
      if (actual.account?.type !== 'chatgpt')
        throw new Error('Không xác nhận được tài khoản ChatGPT.');
      ghiJson(selection, {
        id,
        email: String(actual.account.email || '').slice(0, 160),
        shared: false,
      });
    };
    complete()
      .catch(() => {
        failed = true;
      })
      .finally(finish);
  } catch {
    failed = true;
    finish();
    throw new Error(
      'Chưa mở được trang đăng nhập ChatGPT. Thử lại sau khi đóng lượt đăng nhập khác.',
    );
  }
}
