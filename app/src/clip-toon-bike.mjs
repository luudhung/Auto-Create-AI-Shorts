import {
  THREE,
  ball,
  block,
  tube,
  ring,
  group,
  move,
  turn,
  key,
  now,
  reach,
  pose,
  look,
  face,
  shake,
} from './kit/web/toon.js';

const V = (p) => new THREE.Vector3(...p);
const steel = '#536275';
const black = '#222C3B';
const orange = '#FF6B2C';
const front = [0.55, 0, 0.59];
const rear = [-0.55, 0, 0.59];
const bell = [0.34, 0.21, 1.34];
const tagSpot = [0.535, -0.092, 0.81];

function pipe(a, b, r, color, line = 0.002) {
  const delta = V(b).sub(V(a));
  const mesh = tube(r, delta.length(), {
    at: V(a).lerp(V(b), 0.5),
    color,
    line,
    bevel: 0.002,
    seg: 16,
  });
  mesh.quaternion.setFromUnitVectors(V([0, 0, 1]), delta.normalize());
  return mesh;
}

function wheel(center) {
  const spokes = [];
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    spokes.push(
      pipe([0, 0, 0], [0.318 * Math.sin(angle), 0, 0.318 * Math.cos(angle)], 0.004, '#A8B8C9', 0),
    );
  }
  const wheel = group(
    'wheel',
    ...spokes,
    ring(0.348, 0.031, { rot: [90, 0, 0], color: black, line: 0.003, seg: 128 }),
    ring(0.311, 0.014, { rot: [90, 0, 0], color: '#E8EAF2', line: 0.002, seg: 128 }),
    tube(0.035, 0.17, { rot: [90, 0, 0], color: steel, line: 0.002 }),
    tube(0.026, 0.18, { rot: [90, 0, 0], color: '#E6E7F0' }),
    block([0.042, 0.018, 0.055], { at: [0, 0, 0.28], color: '#FFB234', line: 0.001 }),
  );
  wheel.position.copy(V(center));
  return wheel;
}

function frame() {
  const seat = [-0.29, 0, 1.12],
    crank = [-0.05, 0, 0.55],
    stem = [0.32, 0, 1.13],
    head = [0.385, 0, 0.94];
  const blue = '#16A9AB',
    gold = '#FFBE35';
  for (const [a, b] of [
    [seat, stem],
    [head, crank],
    [seat, crank],
    [seat, rear],
    [rear, crank],
    [stem, head],
  ])
    pipe(a, b, 0.033, blue);
  for (const side of [-1, 1]) {
    pipe([head[0], 0.07 * side, head[2]], [front[0], 0.07 * side, front[2]], 0.025, gold);
    pipe([rear[0], 0.062 * side, rear[2]], [seat[0], 0.02 * side, seat[2]], 0.014, blue);
    pipe([rear[0], 0.062 * side, rear[2]], [crank[0], 0.032 * side, crank[2]], 0.013, blue);
  }
  pipe(seat, [-0.345, 0, 1.26], 0.024, steel);
  block([0.29, 0.148, 0.073], { at: [-0.345, 0, 1.27], color: black, line: 0.004, bevel: 0.031 });
  pipe(stem, [0.29, 0, 1.29], 0.022, steel);
  pipe([0.29, -0.31, 1.29], [0.29, 0.31, 1.29], 0.018, steel);
  for (const y of [-0.26, 0.26])
    tube(0.031, 0.15, { at: [0.29, y, 1.29], rot: [90, 0, 0], color: black, line: 0.002 });
  tube(0.091, 0.026, { at: [-0.05, -0.053, 0.55], rot: [90, 0, 0], color: steel, line: 0.003 });
  tube(0.035, 0.032, { at: [-0.55, -0.056, 0.59], rot: [90, 0, 0], color: steel });
  for (const offset of [-0.068, 0.068])
    pipe([-0.55, -0.07, 0.59 + offset / 2], [-0.05, -0.07, 0.55 + offset], 0.009, black, 0);
  pipe([-0.05, -0.081, 0.55], [0.08, -0.12, 0.48], 0.015, '#A5B5C1');
  block([0.084, 0.11, 0.032], { at: [0.08, -0.14, 0.48], color: black, line: 0.002 });
  pipe([-0.05, 0.08, 0.55], [-0.18, 0.12, 0.62], 0.016, '#A5B5C1');
  block([0.085, 0.11, 0.032], { at: [-0.18, 0.14, 0.62], color: black, line: 0.002 });
  // The stand supports the bottom bracket, leaving the rotating wheel clear.
  block([0.5, 0.44, 0.055], { at: [-0.05, 0, 0.03], color: steel, line: 0.003 });
  pipe([-0.05, 0.16, 0.05], [-0.05, 0.16, 0.55], 0.035, steel);
  pipe([-0.05, 0.16, 0.55], [-0.05, 0, 0.55], 0.035, steel);
  tube(0.042, 0.03, { at: [0.29, 0.21, 1.32], color: black });
  const cap = ball(0.061, {
    at: [0.29, 0.21, 1.35],
    scale: [1, 1, 0.65],
    color: '#FFBE35',
    line: 0.003,
  });
  const lever = block([0.066, 0.028, 0.025], { at: bell, color: '#FF7855', line: 0.002 });
  return { cap, lever };
}

function label() {
  return group(
    'paper-tag',
    block([0.12, 0.012, 0.13], { at: [0, 0, 0], color: orange, line: 0.002, bevel: 0.005 }),
    block([0.083, 0.006, 0.04], { at: [0, -0.007, 0], color: '#FFEDCB', bevel: 0.002 }),
    block([0.057, 0.006, 0.011], { at: [-0.008, -0.012, 0], color: '#773523', bevel: 0.001 }),
    ring(0.014, 0.003, { at: [0, 0, 0.045], rot: [90, 0, 0], color: '#FFF4DE' }),
    pipe([0, 0.035, 0.057], [0, 0, 0.045], 0.004, black, 0),
  );
}

export function makeBike(cast, plan, spans) {
  const vehicle = group('bicycle');
  const fixed = new Set(vehicle.parent.children);
  const { lever, cap } = frame();
  wheel(rear);
  const rim = wheel(front);
  for (const obj of [...vehicle.parent.children]) if (!fixed.has(obj)) vehicle.add(obj);
  const tag = label();
  const hasTag = plan.canh.some(
    (s) => s.dong_tac.includes('the') || s.may_quay === 'can-the' || s.may_phu === 'can-the',
  );
  tag.visible = hasTag;
  const actor = cast.get(plan.canh[0].nhan_vat);
  const friend = cast.get(plan.canh[0].ban_dien) || actor;
  const left = [-0.18, 0.54, 0],
    right = [1.15, 0.29, 0];
  actor.position.copy(V(left));
  friend.position.copy(V(friend === actor ? left : right));
  actor.rotation.z = 0.37;
  if (friend !== actor) friend.rotation.z = -0.42;
  let angle = 0;
  let detached = false;
  const orbit = (t) => {
    const rad = (now(rim, 'rotation', t)[1] * Math.PI) / 180;
    const p = V(tagSpot)
      .sub(V(front))
      .applyAxisAngle(V([0, 1, 0]), rad)
      .add(V(front));
    return p.toArray();
  };
  const spin = (start, end, delta) => {
    angle += delta;
    turn(rim, start, end, angle, 1);
  };
  for (const [i, beat] of plan.canh.entries()) {
    const { start, end, actionAt: at } = spans[i];
    const person = cast.get(beat.nhan_vat);
    const other = cast.get(beat.ban_dien);
    const act = beat.dong_tac;
    const hand = person === actor ? 'hand.L' : 'hand.R';
    const focus = person === actor ? 27 : -19;
    const duration = end - start;
    const before = Math.max(start, at - 0.34);
    const after = Math.min(end - 0.08, at + 0.42);
    if (act === 'quay-banh') {
      spin(start, Math.min(end, start + 0.41), 360);
      spin(start + 0.41, Math.min(end, start + 1.2), 360);
      look(person, at, focus, -18);
      if (other) face(other, at, 'surprised');
    }
    if (act === 'quay-cham') {
      spin(Math.max(start, at - 0.24), Math.min(end, at + 1.7), 360);
      reach(person, hand, at, at + 0.32, [0.42, 0.02, 0.97], { blend: 0.28 });
      reach(person, hand, at, at + 0.32, [0.42, 0.02, 0.97], { blend: 0.28 });
      look(person, at, focus, -24);
    }
    if (act === 'dung-banh') {
      spin(start, at, 360);
      reach(person, hand, at, after, [0.42, 0.02, 0.97], { blend: 0.3 });
      reach(person, hand, at, after, [0.42, 0.02, 0.97], { blend: 0.3 });
      look(person, at, focus, -30);
      if (other) look(other, at, -23, -26);
    }
    if (act === 'bam-chuong') {
      pose(person, before, 'point');
      reach(person, hand, at, after, bell, { blend: 0.24 });
      move(lever, before, at, [0.323, 0.21, 1.34]);
      move(lever, at, after, bell);
      turn(cap, at, at + 0.09, 8);
      turn(cap, at + 0.09, at + 0.23, 0);
      look(person, at, 12, -8);
      if (other) face(other, at + 0.24, 'happy');
    }
    if (act === 'nhin-banh' || act === 'chi-banh' || act === 'chi-the') {
      pose(person, at, 'crouch', 0.35);
      look(person, at + 0.12, focus, -20);
      if (act === 'chi-banh')
        reach(person, hand, at, Math.min(end - 0.25, at + 1.45), [0.61, -0.05, 0.88]);
      if (act === 'chi-the') {
        spin(start + duration * 0.25, at, 360);
        if (other) look(other, at, other === actor ? 30 : -20, -24);
      }
    }
    if (act === 'go-the') {
      detached = true;
      const origin = orbit(at);
      const handoff = [0.49, -0.015, 1.13];
      const received = [0.78, -0.02, 1.02];
      const pass = Math.max(at + 0.55, Math.min(end - 0.22, spans[i].shots[1]?.start || at + 1.1));
      key(tag, 'location', at, origin);
      move(tag, at, pass, handoff);
      move(tag, pass, Math.min(end, pass + 0.5), received);
      reach(person, hand, at, pass, (t) => now(tag, 'location', t), {
        at: [-0.043, 0.045, -0.072],
        blend: 0.23,
      });
      if (other)
        reach(
          other,
          person === actor ? 'hand.R' : 'hand.L',
          pass,
          end,
          (t) => now(tag, 'location', t),
          { at: [0.07, 0.05, -0.1] },
        );
      pose(person, before, 'grab');
      look(person, at, 25, -24);
    }
    if (act === 'quay-lai') {
      spin(at, Math.min(end, at + 1.5), 360);
      reach(person, hand, at, at + 0.3, [0.42, 0.02, 0.97], { blend: 0.25 });
      reach(person, hand, at, at + 0.3, [0.42, 0.02, 0.97], { blend: 0.25 });
      if (other) look(other, at, -20, -20);
    }
    if (act === 'gio-the') {
      move(tag, before, at, [0.84, -0.1, 1.32]);
      look(person, at, -17, 4);
    }
    if (detached && act !== 'go-the') {
      reach(
        friend,
        friend === actor ? 'hand.L' : 'hand.R',
        start,
        end,
        (t) => now(tag, 'location', t),
        { at: [0.07, 0.055, -0.105], blend: 0.15 },
      );
    }
    if (act === 'cuoi' && detached) {
      move(tag, before, at, [0.48, 0.16, 1.35]);
      if (other) face(other, at, 'happy');
    }
    if (act === 'chi-the' || act === 'bam-chuong') shake(at, 0.005, 0.16);
  }
  // Keep the tag attached to the spoke until its scripted removal. Sampling is
  // independent of the order in which the preview and final frames are rendered.
  const release = spans[plan.canh.findIndex((s) => s.dong_tac === 'go-the')]?.actionAt ?? Infinity;
  const followTag = (t) => {
    if (t >= release) {
      tag.rotation.y = 0;
      return;
    }
    tag.position.set(...orbit(t));
    tag.rotation.y = (now(rim, 'rotation', t)[1] * Math.PI) / 180;
  };
  return { followTag, front, bell, tag, release, actor, friend, frame: vehicle, hasTag };
}
