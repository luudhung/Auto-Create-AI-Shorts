import fs from 'node:fs';
import path from 'node:path';
import { DU_LIEU, docJson, ghiJson } from './config.mjs';
export { SKILLS } from './clip-animation-skills.mjs';

const FILE = path.join(DU_LIEU, 'clip-ai-settings.json');
const MANAGED =
  process.env.LDH_CLIP_RUNTIME_DIR || path.join(path.dirname(DU_LIEU), 'clip-runtime');
export const KICH_CO = {
  '4k': [2160, 3840],
  '1440p': [1440, 2560],
  '1080p': [1080, 1920],
  '720p': [720, 1280],
};
export const POPPINS = {
  400: 'Regular',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
  800: 'ExtraBold',
};
export const MAC_DINH = {
  mui_gio: 'Asia/Ho_Chi_Minh',
  giay_tu: 45,
  giay_den: 60,
  do_phan_giai: '4k',
  chatgpt_model: 'gpt-6.3-astra',
  chatgpt_effort: 'xhigh',
  claude_model: 'opus',
  skill_root: 'F:/CODEX/2026-12-28/text-h-y-clone-repository-https/outputs/claude-animation-skills',
  voice_python: 'F:/VieNeu-TTS/.venv/Scripts/python.exe',
  voice_cache: 'F:/VieNeu-Runtime/huggingface',
  voice_device: 'auto',
  voice: 'Hải Đăng',
  font_root: 'F:/FZ POPPIN',
};

export function caiDatClip() {
  const settings = { ...MAC_DINH, ...docJson(FILE, {}) };
  const packaged = {
    skill_root: path.join(MANAGED, 'animation-skills'),
    font_root: path.join(MANAGED, 'fonts'),
  };
  for (const [key, folder] of Object.entries(packaged)) {
    if (settings[key] === MAC_DINH[key] && !fs.existsSync(settings[key]) && fs.existsSync(folder))
      settings[key] = folder;
  }
  return settings;
}

export function luuCaiDatClip(value) {
  const curr = caiDatClip();
  const next = Object.fromEntries(
    Object.keys(MAC_DINH).map((key) => [key, value[key] ?? curr[key]]),
  );
  try {
    new Intl.DateTimeFormat('vi', { timeZone: next.mui_gio });
  } catch {
    throw new Error('Nhập múi giờ IANA hợp lệ, ví dụ Asia/Ho_Chi_Minh.');
  }
  for (const key of ['giay_tu', 'giay_den']) {
    next[key] = Number(next[key]);
    if (!Number.isInteger(next[key]) || next[key] < 15 || next[key] > 120)
      throw new Error('Độ dài phải từ 15 đến 120 giây.');
  }
  if (next.giay_tu > next.giay_den)
    throw new Error('Giới hạn dưới phải nhỏ hơn hoặc bằng giới hạn trên.');
  if (!Object.hasOwn(KICH_CO, next.do_phan_giai)) throw new Error('Chọn độ phân giải hợp lệ.');
  for (const key of ['chatgpt_model', 'claude_model']) {
    next[key] = String(next[key]).trim();
    if (!/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(next[key]))
      throw new Error('Mã mô hình không hợp lệ.');
  }
  for (const key of ['skill_root', 'voice_python', 'voice_cache', 'font_root']) {
    next[key] = String(next[key]).trim();
    if (!path.isAbsolute(next[key]))
      throw new Error('Nhập đường dẫn đầy đủ cho bộ chạy và giọng đọc.');
  }
  next.voice = String(next.voice).trim().slice(0, 80) || MAC_DINH.voice;
  if (!['auto', 'cuda', 'cpu'].includes(next.voice_device))
    throw new Error('Chọn chế độ VieNeu hợp lệ.');
  if (!['low', 'medium', 'high', 'xhigh'].includes(next.chatgpt_effort))
    throw new Error('Chọn mức suy luận ChatGPT hợp lệ.');
  ghiJson(FILE, next);
  return next;
}

function managedVoice(device) {
  const dir = path.join(MANAGED, 'vieneu-' + device);
  const python = path.join(dir, 'Scripts', 'python.exe');
  const cache = path.join(MANAGED, 'huggingface');
  if (docJson(path.join(dir, 'nhip-clip-ready.json'), null)?.device !== device) return null;
  return fs.existsSync(python) && fs.existsSync(cache) ? { device, python, cache } : null;
}

export function runtimeClip(settings) {
  const root = path.resolve(settings.skill_root);
  const kit = path.join(root, 'kit');
  const engine = path.join(root, 'skills', 'stick-figure', 'engine');
  const device = settings.voice_device || 'auto';
  const localVoice =
    fs.existsSync(settings.voice_python) && fs.existsSync(settings.voice_cache)
      ? { device: 'cpu', python: settings.voice_python, cache: settings.voice_cache }
      : null;
  const cpuVoice = localVoice || managedVoice('cpu');
  const gpuVoice = device === 'cpu' ? null : managedVoice('cuda');
  const voices = [gpuVoice, device === 'cuda' ? null : cpuVoice].filter(Boolean);
  const fonts = Object.fromEntries(
    Object.entries(POPPINS).map(([weight, name]) => [
      weight,
      path.join(settings.font_root || MAC_DINH.font_root, 'FZ Poppins-' + name + '.ttf'),
    ]),
  );
  const components = [
    [
      path.join(kit, 'node_modules', 'playwright', 'package.json'),
      'Playwright của Animation Skills',
    ],
    [path.join(engine, 'template', 'web', 'main.js'), 'Stick Figure'],
    [path.join(kit, 'vendor', 'gsap.min.js'), 'Hiệu ứng Animation Skills'],
    ...Object.entries(fonts).map(([weight, file]) => [file, 'FZ Poppins ' + POPPINS[weight]]),
  ];
  const missing = components.filter(([file]) => !fs.existsSync(file)).map(([, label]) => label);
  if (!voices.length)
    missing.push(device === 'cuda' ? 'VieNeu CUDA đã kiểm tra' : 'Python và mô hình VieNeu');
  return { root, kit, engine, voices, fonts, missing };
}
