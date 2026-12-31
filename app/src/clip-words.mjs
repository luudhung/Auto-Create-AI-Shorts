import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { DU_LIEU, docJson, ghiJson } from './config.mjs';
import { wordKey } from './clip-toon-plan.mjs';

const exec = promisify(execFile);
const fallback = 'F:/PHAN MEM EDIT VIDEO/PHAN MEM/ma-nguon/tools/whisper/whisper.cpp';
export function whisperRuntime() {
  const managed = path.join(path.dirname(DU_LIEU), 'clip-runtime', 'whisper');
  for (const dir of [managed, fallback]) {
    const cli = path.join(dir, 'Release', 'whisper-cli.exe');
    const model = path.join(dir, 'ggml-large-v3-turbo.bin');
    if (fs.existsSync(cli) && fs.existsSync(model)) return { cli, model };
  }
  return null;
}

const fold = (word) => wordKey(word).normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Align the spoken words monotonically to the original captions. Recognition errors
// must never change the text or move an action outside its own sentence.
export function alignWords(cue, segments, waveform) {
  const words = cue.text.trim().split(/\s+/u);
  const spoken = segments.filter(
    (s) =>
      s.text?.trim() && s.offsets?.to / 1000 > cue.s - 0.2 && s.offsets.from / 1000 < cue.e + 0.2,
  );
  const expected = words.map(fold);
  const heard = spoken.map((s) => fold(s.text));
  const scores = Array.from({ length: words.length + 1 }, () => new Float64Array(heard.length + 1));
  const match = (i, j) => {
    if (!expected[i] || expected[i] !== heard[j]) return 0;
    const time = spoken[j].offsets.from / 1000;
    const estimated = cue.s + ((cue.e - cue.s) * i) / words.length;
    return 1 - Math.min(0.6, Math.abs(time - estimated) * 0.25);
  };
  for (let i = words.length - 1; i >= 0; i--)
    for (let j = heard.length - 1; j >= 0; j--)
      scores[i][j] = Math.max(
        scores[i + 1][j],
        scores[i][j + 1],
        scores[i + 1][j + 1] + match(i, j),
      );
  const anchors = new Map([
    [0, cue.s],
    [words.length, cue.e],
  ]);
  const observed = new Set();
  let i = 0,
    j = 0;
  while (i < words.length && j < heard.length) {
    const score = match(i, j);
    if (score && scores[i][j] === scores[i + 1][j + 1] + score) {
      if (i > 0) anchors.set(i, clamp(spoken[j].offsets.from / 1000, cue.s, cue.e));
      observed.add(i);
      i++;
      j++;
    } else if (scores[i + 1][j] > scores[i][j + 1]) i++;
    else j++;
  }
  const limits = [...anchors.keys()].sort((a, b) => a - b);
  const boundaries = [cue.s];
  for (let n = 1; n < limits.length; n++) {
    const left = limits[n - 1];
    const right = limits[n];
    const start = anchors.get(left);
    const end = anchors.get(right);
    for (let k = left + 1; k <= right; k++) {
      const guess = start + ((end - start) * (k - left)) / (right - left);
      let time = guess;
      if (k < right && waveform) {
        // Search for a local quiet point only between known speech anchors.
        const range = Math.min(0.095, ((end - start) / (right - left)) * 0.38);
        let best = Infinity;
        for (let t = guess - range; t <= guess + range; t += 0.01) {
          const level = waveform[Math.round(t * 100)] ?? 0;
          const cost = level + Math.abs(t - guess) * 0.09;
          if (cost < best) {
            best = cost;
            time = t;
          }
        }
      }
      const min = Math.min(0.045, (cue.e - cue.s) / words.length);
      boundaries.push(clamp(time, boundaries.at(-1) + min, cue.e - (words.length - k) * min));
    }
  }
  return words.map((text, index) => ({
    text,
    s: boundaries[index],
    e: boundaries[index + 1],
    matched: observed.has(index),
  }));
}

export async function timeWords(project, cues, ffmpeg, log) {
  const audio = path.join(project, 'audio');
  const source = path.join(audio, 'voice-timed.wav');
  const raw = path.join(audio, 'align.pcm');
  const prefix = path.join(audio, 'whisper');
  const report = path.join(audio, 'word-timing.json');
  const runtime = whisperRuntime();
  const signal = fs.readFileSync(source);
  const signature = JSON.stringify([
    cues,
    signal.length,
    signal.subarray(0, 1024).toString('base64'),
    fs.statSync(path.join(audio, 'vo.wav')).mtimeMs,
    !!runtime,
  ]);
  const prior = docJson(report, null);
  if (prior?.signature === signature) return prior.cues;
  const options = { windowsHide: true, timeout: 300000, maxBuffer: 8 * 1024 * 1024 };
  let segments = [];
  if (runtime) {
    try {
      await exec(
        runtime.cli,
        [
          '-m',
          runtime.model,
          '-f',
          source,
          '-l',
          'vi',
          '-oj',
          '-of',
          prefix,
          '-np',
          '-t',
          '6',
          '-sns',
          '-sow',
          '-ml',
          '1',
          '--prompt',
          cues[0].text,
        ],
        options,
      );
      segments = docJson(prefix + '.json', {}).transcription || [];
    } catch {
      fs.appendFileSync(log, '\nWhisper không trả mốc từ. Dùng biên độ lời đọc để ước lượng.\n');
    }
  }
  await exec(
    ffmpeg,
    ['-nostdin', '-v', 'error', '-y', '-i', source, '-ar', '16000', '-ac', '1', '-f', 's16le', raw],
    options,
  );
  const samples = fs.readFileSync(raw);
  const waveform = [];
  for (let offset = 0; offset + 320 <= samples.length; offset += 320) {
    let energy = 0;
    for (let i = offset; i < offset + 320; i += 2) energy += Math.abs(samples.readInt16LE(i));
    waveform.push(energy / (160 * 32768));
  }
  fs.unlinkSync(raw);
  const timed = cues.map((cue) => ({ ...cue, words: alignWords(cue, segments, waveform) }));
  const words = timed.flatMap((c) => c.words);
  const matches = words.filter((w) => w.matched).length;
  fs.appendFileSync(
    log,
    '\nMốc từ VieNeu · Whisper ' +
      matches +
      '/' +
      words.length +
      ' tiếng khớp. Các mốc còn lại ước lượng từ âm thanh.\n',
  );
  ghiJson(report, { signature, cues: timed, matches, total: words.length });
  return timed;
}
