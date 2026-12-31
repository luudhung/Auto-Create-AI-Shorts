import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeStoryScenes } from './clip-story-plan.mjs';
import {
  CARTOON,
  TOON,
  animationFor,
  canonicalSkill,
  isStorySkill,
  hasWordTiming,
} from './clip-animation-skills.mjs';
import { prepareStoryStage } from './clip-animation-stage.mjs';
import { normalizeCartoon } from './clip-cartoon-plan.mjs';
import { normalizeToon, wordIndex } from './clip-toon-plan.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

export function storyTimeline(plan, cues, duration, { fixed = false, samples = [] } = {}) {
  if (plan.skill === TOON) normalizeToon(plan);
  else if (plan.skill === CARTOON && plan.mo_hinh) normalizeCartoon(plan);
  else if (isStorySkill(plan.skill) || !plan.skill) {
    normalizeStoryScenes(plan.canh, { threeD: animationFor(plan.skill)?.mode === 'story3d' });
  }
  if (cues.length !== plan.canh.length) throw new Error('Thiếu mốc giọng đọc cho Hanoibike Story.');
  const spans = [];
  for (const [i, cue] of cues.entries()) {
    if (
      cue.text !== plan.canh[i].loi_doc ||
      !Number.isFinite(cue.s) ||
      !Number.isFinite(cue.e) ||
      cue.e <= cue.s ||
      cue.s < (cues[i - 1]?.e || 0) ||
      cue.e > duration
    )
      throw new Error(`Lời đọc hoặc mốc phụ đề cảnh ${i + 1} không hợp lệ.`);
    if (plan.skill === TOON && cue.words?.length !== cue.text.trim().split(/\s+/u).length)
      throw new Error('Thiếu mốc từng từ cho What If Toon Kit.');
    const end = fixed
      ? ((i + 1) * duration) / cues.length
      : i === cues.length - 1
        ? duration
        : (cue.e + cues[i + 1].s) / 2;
    const start = spans.at(-1)?.end || 0;
    if (!(end - start > 0.35)) throw new Error(`Cảnh ${i + 1} không đủ khung hình.`);
    const span = { start, end };
    const beat = plan.canh[i];
    if (hasWordTiming(plan.skill) && cue.words?.length) {
      const moment = cue.words[wordIndex(cue.text, beat.moc || '')];
      const cut = cue.words[wordIndex(cue.text, beat.tu_cat || '')];
      span.actionAt = moment?.s ?? start + (end - start) * 0.65;
      span.shots = [{ start, end, angle: beat.may_quay }];
      if (cut && beat.may_phu && end - start >= 1.4) {
        const time = Math.max(start + 0.7, Math.min(end - 0.7, cut.s));
        span.shots[0].end = time;
        span.shots.push({ start: time, end, angle: beat.may_phu });
      }
    }
    spans.push(span);
  }
  const points = [
    ...spans.flatMap(({ start, end }, i) => {
      const span = spans[i];
      if (span.shots) {
        const points = span.shots.map((shot) => (shot.start + shot.end) / 2);
        points.push(Math.max(start, Math.min(end - 1 / 30, span.actionAt)));
        const contact = ['cham', 'lap', 'tach', 'go-the', 'bam-chuong', 'chi-the'].includes(
          plan.canh[i].dong_tac,
        );
        if (
          contact ||
          (plan.skill === CARTOON && ['dat', 'day', 'keo', 'lan'].includes(plan.canh[i].dong_tac))
        ) {
          points.push(Math.max(start, span.actionAt - Math.min(0.46, (end - start) * 0.24)));
          points.push(Math.min(end - 1 / 30, span.actionAt + Math.min(0.46, (end - start) * 0.24)));
        }
        return points;
      }
      const reveal = plan.canh[i].dong_tac === 'minh-hoa-tach-banh';
      const contact =
        plan.skill === CARTOON && ['cham', 'lap', 'tach'].includes(plan.canh[i].dong_tac);
      const ratios = contact
        ? [0.15, 0.65, 0.9]
        : plan.co_dao_dien_hinh
          ? reveal
            ? [0.13, 0.57]
            : [0.27, 0.89]
          : [0.63];
      return ratios.map((ratio) => start + (end - start) * ratio);
    }),
    ...samples,
  ];
  const frames = [
    ...new Set(
      points.map((t) => Math.min(Math.round(duration * 30) - 1, Math.max(0, Math.round(t * 30)))),
    ),
  ].sort((a, b) => a - b);
  const checkpoints = frames.map((frame) => ({
    frame,
    scene: spans.findIndex(({ end }) => frame / 30 < end) + 1,
  }));
  return { spans, checkpoints };
}

export function prepareStory(web, plan, cues, duration, width, preview, runtime) {
  const timeline = storyTimeline(plan, cues, duration, preview);
  const { mode, label } = animationFor(plan.skill);
  const engine =
    mode === 'story3d'
      ? prepareStoryStage(web, runtime, plan.skill, duration, plan)
      : label + ' · Canvas 2D';
  const rendererFiles =
    mode === 'graphic'
      ? ['clip-editorial-scenes.mjs', 'clip-scenes.mjs']
      : mode === 'story'
        ? ['clip-story-draw.mjs']
        : [];
  for (const file of ['clip-story-boot.mjs', ...rendererFiles]) {
    fs.copyFileSync(path.join(here, file), path.join(web, file));
  }
  fs.writeFileSync(
    path.join(web, 'story-data.mjs'),
    'export default ' +
      JSON.stringify({
        plan: {
          skill: canonicalSkill(plan.skill),
          canh: plan.canh,
          anh_bia: plan.anh_bia,
          phong_cach: plan.phong_cach,
          bang_mau: plan.bang_mau,
          mo_hinh: plan.mo_hinh,
        },
        mode,
        greybox: Boolean(preview.greybox),
        cues,
        duration,
        width,
        ...timeline,
      }) +
      ';\n',
  );
  fs.writeFileSync(
    path.join(web, 'clip.html'),
    `<!doctype html><html lang="vi"><head>
    <meta charset="utf-8"><link rel="stylesheet" href="poppins.css">
    <style>body{margin:0;overflow:hidden}canvas{display:block;width:1080px;height:1920px}</style></head>
    <body><canvas id="c" width="${width}" height="${Math.round((width * 16) / 9)}"></canvas>
    ${mode === 'story3d' ? '<iframe id="story-stage" title="Bộ dựng 3D" src="story-stage.html?render=1" style="position:absolute;left:-2000px;top:0;width:1080px;height:1920px;border:0"></iframe>' : ''}
    <script type="module" src="clip-story-boot.mjs"></script></body></html>`,
  );
  return {
    engine,
    scene_assets: plan.canh.map((scene, i) => ({
      scene: i + 1,
      ...timeline.spans[i],
      set: scene.boi_canh,
      character: scene.nhan_vat,
      props: scene.dao_cu || [scene.vat_the, scene.vat_the_phu],
      camera: scene.may_quay,
      ...(scene.chuyen_may ? { camera_move: scene.chuyen_may } : {}),
      ...(scene.hinh_chinh ? { expected: scene.hinh_chinh } : {}),
      action: scene.dong_tac,
      detail: scene.chi_tiet || 'mac-dinh',
      sound: scene.am_thanh,
      from: scene.trang_thai_dau,
      to: scene.trang_thai_cuoi,
    })),
  };
}

// Foley ngắn, tổng hợp cục bộ. Không có nhạc nền.
export function storyFoley(file, plan, spans, duration) {
  const sampleRate = 24000;
  const length = Math.ceil(duration * sampleRate);
  const pcm = Buffer.alloc(44 + length * 2);
  pcm.write('RIFF', 0);
  pcm.writeUInt32LE(pcm.length - 8, 4);
  pcm.write('WAVEfmt ', 8);
  pcm.writeUInt32LE(16, 16);
  pcm.writeUInt16LE(1, 20);
  pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(sampleRate, 24);
  pcm.writeUInt32LE(sampleRate * 2, 28);
  pcm.writeUInt16LE(2, 32);
  pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36);
  pcm.writeUInt32LE(length * 2, 40);
  const timing = {
    'mua-nhe': [0.02, 0.88, 0.011, 0],
    'go-kim-loai': [0.68, 0.09, 0.033, 840],
    'chia-roi': [0.8, 0.2, 0.059, 940],
    'keo-khoa': [0.61, 0.25, 0.055, 310],
    'banh-quay': [0.26, 0.45, 0.027, 140],
    vai: [0.45, 0.34, 0.039, 0],
  };
  const hit = {
    cham: 0.65,
    lap: 0.65,
    'mo-khoa-banh': 0.5,
    'doi-khoa-sang-khung': 0.84,
    'lay-chia': 0.28,
    'cat-chia': 0.66,
    'roi-chia': 0.81,
  };
  for (const [i, scene] of plan.canh.entries()) {
    if (!timing[scene.am_thanh]) continue;
    const { start, end } = spans[i];
    const [point, tail, volume, pitch] = timing[scene.am_thanh];
    const time = spans[i].actionAt ?? start + (hit[scene.dong_tac] ?? point) * (end - start);
    const seconds = scene.am_thanh === 'mua-nhe' ? Math.min(3, (end - start) * tail) : tail;
    let seed = 217 + i;
    for (let s = 0; s < seconds * sampleRate; s++) {
      const offset = 44 + 2 * (Math.floor(time * sampleRate) + s);
      if (offset >= pcm.length) break;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const sample = s / sampleRate;
      const noise = seed / 2147483648 - 1;
      const tone = pitch ? Math.sin(sample * 2 * Math.PI * pitch) * 0.42 : 0;
      const env =
        Math.min(1, sample * 100, (seconds - sample) * 22) * Math.exp((-3 * sample) / seconds);
      pcm.writeInt16LE(Math.round((noise * 0.55 + tone) * env * volume * 32767), offset);
    }
  }
  if (plan.skill === TOON) {
    // Sound is keyed to the same instant as contact, not the midpoint of the sentence.
    for (const [i, beat] of plan.canh.entries()) {
      const { start, end, actionAt } = spans[i];
      const bell = beat.dong_tac === 'bam-chuong';
      const paper = beat.dong_tac === 'go-the';
      const ticks =
        beat.dong_tac === 'quay-banh'
          ? [start + 0.08, start + 0.41]
          : beat.dong_tac === 'quay-cham'
            ? [Math.min(end - 0.05, actionAt + 1.7)]
            : ['dung-banh', 'chi-the'].includes(beat.dong_tac)
              ? [actionAt]
              : [];
      if (bell || paper) ticks.push(actionAt);
      for (const at of ticks) {
        const limit = bell ? 0.92 : paper ? 0.22 : 0.08;
        for (let n = 0; n < limit * sampleRate; n++) {
          const offset = 44 + 2 * (Math.round(at * sampleRate) + n);
          if (offset + 1 >= pcm.length) break;
          const t = n / sampleRate;
          const noise = Math.sin(n * 2.17 + Math.sin(n * 0.31) * 9);
          const tone = bell
            ? Math.sin(t * 2 * Math.PI * 1270) + 0.46 * Math.sin(t * 2 * Math.PI * 1890)
            : paper
              ? noise * 0.55
              : Math.sin(t * 2 * Math.PI * 470) + 0.75 * noise;
          const sample =
            tone * Math.min(1, t * 350) * Math.exp((-4 * t) / limit) * (bell ? 0.105 : 0.074);
          pcm.writeInt16LE(
            Math.round(Math.max(-1, Math.min(1, sample + pcm.readInt16LE(offset) / 32768)) * 32767),
            offset,
          );
        }
      }
    }
  }
  fs.writeFileSync(file, pcm);
}
