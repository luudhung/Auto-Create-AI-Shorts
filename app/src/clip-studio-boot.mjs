import data from './studio-data.mjs';
import { icon, paletteFor, installStudioScenes } from './clip-scenes.mjs';

const { plan, spans, duration, width, insert } = data;
const scale = width / 1080;
const depth =
  plan.phong_cach.khong_gian === '3d'
    ? (await import('./clip-depth.mjs')).createDepth(icon, paletteFor(plan), width)
    : null;
const shots = installStudioScenes(plan, spans, depth);
const timeline = window.__timelines.main;
const root = document.querySelector('#root');
const cover = document.querySelector('#c');
const timed = Array.from(root.querySelectorAll('.clip'), (node) => {
  const start = Number(node.dataset.start);
  return { node, start, end: start + Number(node.dataset.duration) };
});
const canvases = [0, 1].map(() => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = cover.height;
  return canvas;
});
const active = [];
for (const [index, shot] of shots.entries()) {
  const layer = document.querySelector('#c' + index);
  const wrapper = document.querySelector('#w' + index);
  const end = shot.start + Number(layer.dataset.duration);
  active.push({ node: wrapper, start: shot.start, end });
}
let insertStage;
let iframe;
if (insert) {
  insertStage = document.createElement('div');
  insertStage.id = 'insert-stage';
  insertStage.hidden = true;
  iframe = document.createElement('iframe');
  iframe.id = 'insert';
  iframe.src = 'insert/index.html';
  const loaded = new Promise((resolve) => iframe.addEventListener('load', resolve, { once: true }));
  insertStage.append(iframe);
  root.append(insertStage);
  await loaded;
}
window.CLIP_INSERT = insert;

window.finishClipCover = () => {
  cover.hidden = true;
};
window.drawClipFrame = (frame) => {
  const time = frame / 30;
  for (const entry of timed)
    entry.node.style.visibility = time >= entry.start && time < entry.end ? 'visible' : 'hidden';
  for (const [i, entry] of active.entries()) {
    const visible = time >= entry.start && time < entry.end;
    entry.node.style.display = visible ? 'block' : 'none';
    if (!visible) continue;
    const layer = document.querySelector('#c' + i);
    const canvas = canvases[i % 2];
    if (!layer.contains(canvas)) layer.append(canvas);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.save();
    shots[i].draw(ctx, time - entry.start, time);
    ctx.restore();
  }
  timeline.seek(time, false);
  if (insertStage) {
    const t = time - insert.start;
    insertStage.hidden = t < 0 || t >= insert.length;
    if (!insertStage.hidden) {
      const child = iframe.contentWindow;
      if (insert.event && child.CLIP_INSERT_READY)
        child.dispatchEvent(new child.CustomEvent('hf-seek', { detail: { time: t } }));
      else if (child.__timelines?.main) child.__timelines.main.pause().seek(t, false);
      else throw new Error('Không khởi động được timeline của skill ' + plan.skill);
    }
  }
  return null;
};
window.TOTAL_FRAMES = Math.round(duration * 30);
