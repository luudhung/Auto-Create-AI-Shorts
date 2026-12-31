import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { congCu } from './media.mjs';

const tileCount = 120;
const pixelCount = 48 * 84;
const bytes = pixelCount * 3;
const rgb = (rgb) =>
  '#' +
  rgb
    .map((x) => Math.round(x).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
const round = (x) => Math.round(x * 100) / 100;

export async function analyzeFrames(file, folder, index, progress) {
  // Keep every decoded frame, including irregularly spaced ones. A small RGB stream
  // provides per-frame change measurements while the parallel output preserves detail.
  const mix =
    '[0:v]split=2[scan][grid];[scan]scale=48:84,format=rgb24,showinfo[raw];' +
    '[grid]scale=144:256:force_original_aspect_ratio=decrease:force_divisible_by=2,' +
    'pad=144:256:(ow-iw)/2:(oh-ih)/2:color=black,tile=12x10:padding=1:margin=1[tiles]';
  const prefix = 'dai-' + index + '-';
  const child = spawn(
    congCu('ffmpeg'),
    [
      '-nostdin',
      '-hide_banner',
      '-loglevel',
      'info',
      '-y',
      '-i',
      file,
      '-filter_complex',
      mix,
      '-map',
      '[raw]',
      '-pix_fmt',
      'rgb24',
      '-fps_mode',
      'passthrough',
      '-f',
      'rawvideo',
      'pipe:1',
      '-map',
      '[tiles]',
      '-fps_mode',
      'passthrough',
      '-q:v',
      '4',
      path.join(folder, prefix + '%04d.jpg'),
    ],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const times = [];
  let log = '';
  let pending = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (part) => {
    log = (log + part).slice(-1800);
    const lines = (pending + part).split(/\r?\n/);
    pending = lines.pop();
    for (const line of lines) {
      const match = /\bn:\s*(\d+).*?\bpts_time:([-\d.]+)/.exec(line);
      if (match) times[Number(match[1])] = Number(match[2]);
    }
  });
  const closed = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', resolve);
  });
  const frames = [];
  let buffer = Buffer.alloc(0);
  let previous = null;
  const palette = new Map();
  const timer = setTimeout(() => child.kill(), 15 * 60000);
  try {
    for await (const chunk of child.stdout) {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= bytes) {
        const raw = buffer.subarray(0, bytes);
        buffer = buffer.subarray(bytes);
        let brightness = 0,
          motion = 0;
        const zones = [0, 0, 0];
        for (let offset = 0; offset < bytes; offset += 3) {
          const r = raw[offset],
            g = raw[offset + 1],
            b = raw[offset + 2];
          const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          brightness += y;
          zones[Math.floor((offset / bytes) * 3)] += y;
          if (previous)
            motion +=
              Math.abs(r - previous[offset]) +
              Math.abs(g - previous[offset + 1]) +
              Math.abs(b - previous[offset + 2]);
          const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
          const bin = palette.get(key) || [0, 0, 0, 0];
          bin[0] += r;
          bin[1] += g;
          bin[2] += b;
          bin[3]++;
          palette.set(key, bin);
        }
        frames.push({
          brightness: round(brightness / pixelCount),
          motion: round(motion / bytes),
          zones: zones.map((z) => round((z * 3) / pixelCount)),
        });
        previous = Buffer.from(raw);
        if (frames.length % 150 === 0)
          progress('Đang đo màu, ánh sáng và chuyển động · ' + frames.length + ' khung hình');
      }
    }
    if ((await closed) !== 0 || buffer.length || !frames.length || times.length !== frames.length)
      throw new Error(
        'Không đọc được toàn bộ khung hình. ' + log.split('\n').slice(-2).join(' ').slice(0, 160),
      );
  } finally {
    clearTimeout(timer);
  }
  const cuts = [];
  const peaks = [];
  for (const [i, f] of frames.entries()) {
    f.time = round(times[i] - times[0]);
    if (f.motion > 30 && f.time - (cuts.at(-1) ?? -1) > 0.18) cuts.push(f.time);
    if (i && Math.abs(f.brightness - frames[i - 1].brightness) > 20)
      peaks.push([f.time, f.brightness]);
  }
  const colors = [...palette.values()]
    .sort((a, b) => b[3] - a[3])
    .slice(0, 6)
    .map(
      ([r, g, b, n]) =>
        rgb([r / n, g / n, b / n]) + ' ' + round((100 * n) / (pixelCount * frames.length)) + '%',
    );
  const sheets = fs
    .readdirSync(folder)
    .filter((name) => name.startsWith(prefix) && name.endsWith('.jpg'))
    .sort();
  if (sheets.length !== Math.ceil(frames.length / tileCount))
    throw new Error('Thiếu dải ảnh khi phân tích video mẫu.');
  const grid = sheets.map((name, i) => {
    const from = i * tileCount;
    const segment = frames.slice(from, from + tileCount);
    return {
      name,
      first: from + 1,
      last: from + segment.length,
      start: segment[0].time,
      end: segment.at(-1).time,
      mean: round(segment.reduce((t, x) => t + x.brightness, 0) / segment.length),
      motion: round(segment.reduce((t, x) => t + x.motion, 0) / segment.length),
      zones: [0, 1, 2].map((z) =>
        round(segment.reduce((t, x) => t + x.zones[z], 0) / segment.length),
      ),
    };
  });
  return { grid, count: frames.length, cuts, colors, peaks: peaks.slice(0, 30) };
}
