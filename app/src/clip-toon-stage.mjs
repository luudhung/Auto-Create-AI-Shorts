import data from './story-data.mjs';
import models from './toon-models.mjs';
import {
  THREE,
  loadLocal,
  begin,
  light,
  use,
  block,
  move,
  turn,
  now,
  pose,
  look,
  face,
  blink,
  reach,
  shot,
  render,
  finish,
} from './kit/web/toon.js';
import { makeBike } from './clip-toon-bike.mjs';

const { plan, width, spans, duration, cues } = data;
const canvas = document.querySelector('#c');
const v = (position) => new THREE.Vector3(...position);
const actors = new Map();
const props = new Map();
const bikeStory = plan.canh[0].vat === 'xe-dap';
const set = plan.canh[0].boi_canh;
loadLocal(
  {
    size: [width, Math.round((width * 16) / 9)],
    length: duration,
    models,
    timing: Object.fromEntries(
      cues.map((c, i) => [
        'a' + (i + 1),
        { start: c.s, end: c.e, words: (c.words || []).map((w) => [w.text, w.s, w.e]) },
      ]),
    ),
  },
  canvas,
);
begin(set === 'studio' ? 'studio' : 'day');
light({
  sun: [-0.6, -0.7, 0.95],
  shade: [0.63, 0.68, 0.82],
  lit: [1, 0.98, 0.94],
  rim: 0.07,
  bloom: 0,
  fog: '#C4D8E7',
  fogAt: [6.5, 16],
  range: 3.6,
  around: [0, 0, 0.8],
});

async function environment() {
  const position = {
    town_street: [0, 3.3, 0],
    garage: [0, 2.8, 0],
    house_front: [0, 4.2, 0],
    lake_shore: [0, 4, 0],
    bedroom: [0, 2.7, 0],
    living: [0, 3.5, 0],
    cafe: [0, 4.3, 0],
    gym: [0, 3, 0],
  };
  if (set !== 'studio') {
    const place = await use(set, { at: position[set] });
    // Keep the picture readable behind the moving hands and bicycle spokes.
    place.traverse((o) => {
      if (o.userData.ink) o.visible = false;
    });
  }
  block([12, 8, 0.1], { at: [0, -1.65, -0.05], color: '#CFD3D4', bevel: 0.01 });
  if (set === 'studio') {
    block([12, 0.18, 5], { at: [0, 2.3, 2.4], color: '#94C5CF' });
    block([12, 0.22, 0.24], { at: [0, 2.18, 0.12], color: '#57758D' });
  }
}

async function cast() {
  const names = [...new Set(plan.canh.flatMap((s) => [s.nhan_vat, s.ban_dien]).filter(Boolean))];
  for (const [i, name] of names.entries()) {
    const actor = await use(name, { at: [i ? 0.74 : -0.67, 0.44, 0], turn: i ? -23 : 28 });
    actors.set(name, actor);
  }
  for (const [i, s] of plan.canh.entries()) {
    const person = actors.get(s.nhan_vat);
    const other = actors.get(s.ban_dien);
    const { start, actionAt: at, end } = spans[i];
    const poseName =
      {
        vay: 'wave',
        chi: 'point',
        nhac: 'grab',
        dat: 'grab',
        nhin: 'think',
        nghe: 'think',
        cuoi: 'cheer',
        'phan-ung': 'idle',
      }[s.dong_tac] || 'idle';
    const expression = s.bieu_cam === 'think' ? 'neutral' : s.bieu_cam;
    pose(person, start + 0.22, poseName, 0.22);
    face(person, Math.max(start, at - 0.08), expression, 0.18);
    blink(person, start + 0.4 + (i % 3) * 0.23);
    if (other) {
      pose(other, start + 0.25, 'idle', 0.2);
      look(other, start + 0.42, other === actors.values().next().value ? 24 : -24, -5);
      face(other, start + 0.16, 'neutral', 0.2);
      blink(other, start + 0.88 + (i % 4) * 0.18);
    }
    if (s.dong_tac === 'cuoi') {
      pose(person, Math.min(end - 0.12, start + 0.8), 'cheer', 0.35);
      face(person, start + 0.45, 'happy');
    }
    if (s.dong_tac === 'vay') pose(person, at, 'wave', 0.42);
  }
}

async function tabletop() {
  block([1.48, 0.72, 0.08], { at: [0, 0, 0.78], color: '#C78C60', line: 0.003 });
  for (const x of [-0.63, 0.63])
    for (const y of [-0.28, 0.28])
      block([0.06, 0.06, 0.74], { at: [x, y, 0.37], color: '#6B4B41' });
  const names = [...new Set(plan.canh.flatMap((s) => [s.vat, s.dich]).filter(Boolean))];
  for (const [i, id] of names.entries()) {
    const model = models.find((m) => m.id === id);
    const size = 0.42 / Math.max(...model.size);
    const obj = await use(id, {
      size,
      at: [(i - (names.length - 1) / 2) * 0.47, 0, 0.82 - (model.low || 0) * size],
    });
    props.set(id, obj);
  }
  for (const [i, s] of plan.canh.entries()) {
    const { start, actionAt: at, end } = spans[i];
    const obj = props.get(s.vat),
      person = actors.get(s.nhan_vat);
    const from = now(obj, 'location', start);
    const to = from.slice();
    if (s.dong_tac === 'nhac') to[2] = 1.18;
    if (s.dong_tac === 'dat') to[2] = obj.position.z;
    if (s.dong_tac === 'day' || s.dong_tac === 'keo') to[1] = s.dong_tac === 'day' ? -0.19 : 0.13;
    const offset = person.position.x > 0 ? 1 : -1;
    if (['chi', 'nhac', 'dat', 'day', 'keo', 'xoay'].includes(s.dong_tac)) {
      const hand = offset < 0 ? 'hand.L' : 'hand.R';
      const touch = Math.max(start, at - 0.36);
      const until = Math.min(end - 0.08, at + 0.42);
      move(obj, touch, at, to);
      if (s.dong_tac === 'xoay') turn(obj, touch, until, now(obj, 'rotation', touch)[2] + 145);
      reach(person, hand, touch, until, (t) => now(obj, 'location', t), {
        at: [offset * 0.1, 0.03, 0.12],
        blend: 0.22,
      });
    }
    look(person, Math.max(start, at - 0.24), -offset * 25, -16, 0.28);
  }
}

await environment();
await cast();
const bike = bikeStory ? makeBike(actors, plan, spans) : null;
if (!bike) await tabletop();

function camera(beat, span, angle, first) {
  const person = actors.get(beat.nhan_vat);
  const other = actors.get(beat.ban_dien);
  const speaker = angle === 'ban-dien' ? other : person;
  const direction = speaker.position.x > 0 ? 1 : -1;
  const faceTarget = speaker.position.clone().add(v([0, 0, 1.37]));
  const object = props.get(beat.vat);
  const target = object
    ? v(now(object, 'location', span.actionAt)).add(v([0, 0, 0.13]))
    : v(bike.front);
  if (object && beat.dich)
    target.lerp(v(now(props.get(beat.dich), 'location', span.actionAt)), 0.5);
  let focus = target;
  let offset = [0, -2.05, 0.48];
  let lens = 39;
  if (angle === 'rong') {
    focus = v([bike ? 0.36 : 0, 0.1, 0.83]);
    offset = [0.1, -4.95, 1.3];
    lens = 39;
  } else if (angle === 'trung') {
    focus = v([bike ? 0.38 : 0, 0.14, 0.91]);
    offset = [direction * 0.32, -4.05, 1.12];
    lens = 38;
  } else if (angle === 'can-mat' || angle === 'ban-dien') {
    focus = faceTarget;
    focus.x -= direction * 0.105;
    focus.z = beat.dong_tac === 'nhin-banh' ? 1.15 : 1.31;
    if (beat.dong_tac === 'chi-banh') focus.z = 1.06;
    offset = [-direction * 0.62, -1.49, 0.13];
    lens = 36;
  } else if (angle === 'qua-vai') {
    focus = target.clone().add(v([0, 0, 0.18]));
    offset = [direction * 1.5, -1.6, 1.24];
    lens = 42;
  } else if (angle === 'tu-tren') {
    offset = [0.37, -0.52, 2.36];
    lens = 42;
  } else if (angle === 'can-xe') {
    focus = v([0.55, 0, 0.64]);
    offset = [first ? 0.3 : -0.23, -1.68, 0.44];
    if (beat.dong_tac === 'chi-the') {
      focus.z = 0.74;
      offset = [0.21, -1.18, 0.18];
    }
    if (beat.dong_tac === 'quay-cham' || beat.dong_tac === 'quay-lai') focus.z = 0.75;
    lens = 42;
  } else if (angle === 'can-chuong') {
    focus = v([0.3, 0.19, 1.32]);
    offset = [0.54, -0.83, 0.44];
    lens = 49;
  } else if (angle === 'can-the') {
    focus =
      span.start >= bike.release
        ? v(now(bike.tag, 'location', span.actionAt))
        : v([0.51, -0.075, 0.81]);
    offset = [0.21, -0.85, 0.2];
    lens = 51;
    if (span.start >= bike.release) offset = [0.16, -0.82, 0.23];
  }
  const eye = focus.clone().add(v(offset));
  const endEye = eye.clone(),
    endFocus = focus.clone();
  const delta = eye.distanceTo(focus);
  const move = beat.chuyen_may;
  if (move === 'truot-ngang') endEye.x += (first ? 1 : -1) * delta * 0.07;
  if (move === 'tien-gan' || move === 'lui-ra')
    endEye.lerp(focus, move === 'tien-gan' ? 0.08 : -0.08);
  if (angle === 'can-vat' && beat.dong_tac === 'nhac') endFocus.z += 0.12;
  return { eye, focus, endEye, endFocus, lens };
}
for (const [i, span] of spans.entries()) {
  const beat = plan.canh[i];
  for (const [j, cut] of span.shots.entries()) {
    const cam = camera(beat, { ...span, start: cut.start }, cut.angle, j === 0);
    shot(cut.start, cut.end, cam.eye, cam.focus, {
      toEye: cam.endEye,
      toLook: cam.endFocus,
      lens: cam.lens,
    });
  }
}
await finish();
window.drawStage = (index, progress) => {
  const { start, end } = spans[index];
  const time = start + (end - start) * progress;
  if (bike) {
    const cut = spans[index].shots.findLast((s) => s.start <= time);
    const detail =
      cut.angle === 'can-the' ||
      (cut.angle === 'can-xe' &&
        !['quay-cham', 'quay-lai', 'dung-banh'].includes(plan.canh[index].dong_tac));
    for (const member of actors.values())
      member.visible = !detail || (cut.angle === 'can-the' && time >= bike.release);
    bike.frame.visible = !['can-mat', 'ban-dien'].includes(cut.angle);
    bike.tag.visible = bike.hasTag && (bike.frame.visible || time >= bike.release);
    bike.followTag(time);
  }
  render(time);
  return canvas;
};
