import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  FXAAEffect,
  BloomEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from './cartoon-3d-short/postprocessing.mjs';
import { InkPass, NOINK, noInkFallback } from './cartoon-3d-short/ink.mjs';
import { LensBlur } from './cartoon-3d-short/lensblur.mjs';
import { GradeEffect, GRADES, gradeFor } from './cartoon-3d-short/grade.mjs';
import { Pen, bodyFront, INK } from './cartoon-3d-short/toon.mjs';
import { buildStoryScene, workshop } from './clip-story-3d-scene.mjs';
import { cartoonDestination } from './clip-cartoon-motion.mjs';
import data from './story-data.mjs';

const canvas = document.querySelector('#c');
const width = data.width;
const height = Math.round((width * 16) / 9);
const renderer = new THREE.WebGLRenderer({
  canvas,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(width, height, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#85b8e4');
scene.fog = new THREE.Fog('#ffe4c1', 12, 26);
const focus = new THREE.Vector3();
class ShotCamera extends THREE.PerspectiveCamera {
  lookAt(x, y, z) {
    if (x.isVector3) focus.copy(x);
    else focus.set(x, y, z);
    super.lookAt(focus);
  }
}
const camera = new ShotCamera(43, width / height, 0.06, 35);
const sky = new THREE.HemisphereLight('#fff3de', '#a1a7c8', 1.9);
const sun = new THREE.DirectionalLight('#fff0d5', 2.1);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.008;
Object.assign(sun.shadow.camera, {
  left: -4.4,
  right: 4.4,
  top: 4.4,
  bottom: -4.4,
  near: 0.1,
  far: 16,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0004;
const fill = new THREE.DirectionalLight('#cde5ff', 0.52);
fill.position.set(3, 3, 5);
scene.add(sky, sun, fill);

const composer = new EffectComposer(renderer, {
  frameBufferType: THREE.HalfFloatType,
  multisampling: Math.min(4, renderer.capabilities.maxSamples),
});
const ink = new InkPass(scene, camera, {
  color: '#201929',
  widthNear: 3.2,
  widthFar: 2.1,
  distNear: 1,
  distFar: 6,
  creaseScale: 0.45,
  farOpacity: 0.52,
  fadeNear: 3.5,
  fadeFar: 6.6,
});
const lens = new LensBlur({ maxCoC: 12 });
const grade = new GradeEffect(GRADES.day);
const bloom = new BloomEffect({
  luminanceThreshold: 1,
  intensity: 0.17,
  mipmapBlur: true,
  radius: 0.6,
});
composer.addPass(new RenderPass(scene, camera));
composer.addPass(ink);
composer.addPass(new EffectPass(camera, lens.pre));
composer.addPass(
  new EffectPass(
    camera,
    lens.main,
    bloom,
    new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade,
  ),
);

// MSAA xử lý hình khối, FXAA làm mượt cả phần viền sinh ra sau khi dựng hình.
composer.addPass(new EffectPass(camera, new FXAAEffect()));

const outfit = {
  jacket: '#278477',
  pants: '#274459',
  boots: '#3b2431',
  skin: '#ffdab1',
  hat: 'hair',
  hair: '#3e2a2a',
  buttons: '#ffdb8c',
};
const up = new THREE.Vector3(0, 1, 0);
const handInk = new THREE.MeshBasicMaterial({ color: INK });
const handColor = new THREE.MeshLambertMaterial({ color: '#ffdab1' });
const sleeve = new THREE.CylinderGeometry(0.022, 0.022, 1, 10);
const palm = new THREE.SphereGeometry(0.042, 16, 12);
const card = new THREE.PlaneGeometry(1.5, 2.5);

// Chiếu nhân vật lên mặt phẳng trong cảnh. Cánh tay nối tới đạo cụ theo tọa độ 3D.
let orientActor;
function actor(parent, origin = new THREE.Vector3(-0.94, 0, 0.28)) {
  const paper = document.createElement('canvas');
  const density = width >= 1440 ? 2 : 1;
  paper.width = 600 * density;
  paper.height = 1000 * density;
  const ctx = paper.getContext('2d');
  ctx.scale(density, density);
  const pen = new Pen(ctx);
  const drawing = new THREE.CanvasTexture(paper);
  drawing.colorSpace = THREE.SRGBColorSpace;
  drawing.generateMipmaps = true;
  drawing.minFilter = THREE.LinearMipmapLinearFilter;
  const face = new THREE.Mesh(
    card,
    new THREE.MeshLambertMaterial({
      map: drawing,
      alphaTest: 0.36,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
    }),
  );
  face.layers.set(NOINK);
  face.castShadow = true;
  face.receiveShadow = true;
  const [upper, lower, hand] = [sleeve, sleeve, palm].map((geometry) => {
    const part = new THREE.Mesh(geometry, handInk);
    part.layers.set(NOINK);
    part.castShadow = true;
    return part;
  });
  parent.add(face, upper, lower, hand);
  const skin = new THREE.Mesh(palm, handColor);
  skin.scale.setScalar(0.81);
  skin.position.z = 0.016;
  skin.layers.set(NOINK);
  hand.add(skin);
  const segment = (mesh, a, b) => {
    mesh.position.lerpVectors(a, b, 0.5);
    mesh.scale.y = a.distanceTo(b);
    mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
  };
  return (t, activity, surprise, aim, happy = 0, expressionOverride, framing = '') => {
    const insert = framing === 'detail';
    const reaction = framing === 'reaction';
    face.visible = !insert;
    upper.visible = lower.visible = hand.visible = !reaction;
    upper.castShadow = lower.castShadow = !insert;
    const blink = Math.max(0, 1 - Math.abs(t - 1.54) / 0.11);
    const lean = Math.min(1, Math.max(0, ((aim?.x ?? origin.x) - origin.x - 0.35) * 1.8));
    const tilt = activity * 3 + lean * 7 + Math.sin(t * 3.4) * 1.1;
    const expr =
      expressionOverride ||
      (happy > 0.5 && t > 1.2
        ? 'grin'
        : surprise > 0.48
          ? 'shock'
          : activity > 0.5
            ? 'stern'
            : 'neutral');
    ctx.clearRect(0, 0, 600, 1000);
    bodyFront(pen, outfit, {
      mode: 'stand',
      externalArm: !reaction,
      seed: 42,
      facing: 1,
      expr,
      blink,
      tilt,
      headTilt: -tilt * 0.6 + surprise * 6,
      look: 0.34 + activity * 0.46,
      outline: 0.76,
    });
    drawing.needsUpdate = true;
    face.position.copy(origin);
    face.position.x += 0.08 * lean;
    face.position.y += 1.1875 + 0.014 * Math.sin(t * 3.4);
    const wrist =
      aim ||
      origin.clone().add(new THREE.Vector3(0.25 + activity * 0.47, 0.84 + activity * 0.24, 0.12));
    // Căn theo máy của chính khung hình này, kể cả khi nhảy thẳng đến ảnh kiểm tra.
    orientActor = () => {
      face.rotation.y = Math.atan2(camera.position.x - origin.x, camera.position.z - origin.z);
      if (reaction) return;
      const shoulder = face.localToWorld(new THREE.Vector3(0.17 + 0.009 * tilt, 0.122, 0.025));
      if (insert) {
        const entry = wrist.clone().project(camera);
        entry.x = -1.32;
        entry.y = Math.max(-1.1, entry.y - 0.5);
        shoulder.copy(entry.unproject(camera));
      }
      const elbow = shoulder.clone().lerp(wrist, 0.53);
      elbow.y -= 0.15;
      elbow.z += 0.06;
      segment(upper, shoulder, elbow);
      segment(lower, elbow, wrist);
      hand.position.copy(wrist);
    };
    return wrist;
  };
}

function makeProp(model) {
  const obj = new THREE.Group();
  const shapes = {
    hop: () => new RoundedBoxGeometry(1, 1, 1, 2, 0.065),
    tru: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 32),
    cau: () => new THREE.SphereGeometry(0.5, 24, 16),
    vong: () => new THREE.TorusGeometry(0.4, 0.1, 16, 64),
    non: () => new THREE.ConeGeometry(0.5, 1, 32),
  };
  for (const part of model.chi_tiet) {
    const block = new THREE.Mesh(
      shapes[part.hinh](),
      new THREE.MeshStandardMaterial({ color: part.mau, roughness: 0.72 }),
    );
    block.position.set(part.x, part.y, part.z);
    block.scale.set(part.rong, part.cao, part.sau);
    block.rotation.z = THREE.MathUtils.degToRad(part.goc);
    block.castShadow = block.receiveShadow = true;
    obj.add(block);
  }
  const bounds = new THREE.Box3().setFromObject(obj);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  for (const part of obj.children) part.position.sub(center);
  return { obj, half: size.multiplyScalar(0.5) };
}

function customStage() {
  const group = new THREE.Group();
  scene.add(group);
  const setting = data.plan.canh[0].boi_canh;
  const outdoor = setting === 'ngoai-troi';
  const box = (w, h, d, x, y, z, color) => {
    const obj = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color }),
    );
    obj.position.set(x, y, z);
    obj.receiveShadow = obj.castShadow = true;
    group.add(obj);
    return obj;
  };
  if (setting === 'cua-hang') {
    workshop(group);
  } else {
    box(16, 0.1, 14, 0, -0.05, 0, '#a7a0a1');
    box(12, 4.6, 0.2, 0, 2.2, -3.2, outdoor ? '#8bbb99' : '#ddb98d');
    box(12, 0.82, 0.1, 0, 0.41, -3.05, '#527471');
  }
  for (let i = -2; setting !== 'cua-hang' && i <= 2; i++) {
    const x = i * 1.56;
    box(1.36, 0.12, 0.6, x, 0.93, -2.84, '#8e644a');
    if (outdoor) {
      box(0.15, 1.95, 0.15, x, 1.02, -2.52, '#90644b');
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.65),
        new THREE.MeshStandardMaterial({ color: '#659969' }),
      );
      bush.position.set(x, 2.14, -2.53);
      group.add(bush);
    } else {
      box(1.26, 1.17, 0.08, x, 1.63, -3.02, '#6d8992');
      box(0.06, 1.17, 0.1, x, 1.63, -2.96, '#c9d7d5');
      box(1.26, 0.06, 0.1, x, 1.66, -2.96, '#c9d7d5');
      if (i % 2) box(1.36, 0.15, 0.25, x, 2.25, -2.94, '#9c714d');
    }
  }
  const tableTop = 0.966;
  const spacing = 0.12;
  const models = data.plan.mo_hinh.map((model) => ({ name: model.ten, ...makeProp(model) }));
  const rowWidth = models.reduce((width, model) => width + 2 * model.half.x + spacing, -spacing);
  const tableWidth = Math.max(2.6, rowWidth + 0.4);
  const tableDepth = Math.max(1.06, ...models.map(({ half }) => 2 * half.z + 0.22));
  const surface = box(tableWidth, 0.11, tableDepth, 0.4, tableTop - 0.055, 0, '#956e59');
  surface.geometry.dispose();
  surface.geometry = new RoundedBoxGeometry(tableWidth, 0.11, tableDepth, 2, 0.032);
  surface.material.roughness = 0.9;
  box(tableWidth - 0.1, 0.07, 0.07, 0.4, 0.84, tableDepth / 2 - 0.06, '#865537');
  for (const x of [0.58 - tableWidth / 2, 0.22 + tableWidth / 2])
    for (const z of [0.13 - tableDepth / 2, tableDepth / 2 - 0.13])
      box(0.09, 0.9, 0.1, x, 0.45, z, '#604a44');
  const members = new Map();
  let left = 0.4 - rowWidth / 2;
  const props = models.map(({ name, obj, half }) => {
    group.add(obj);
    const home = new THREE.Vector3(left + half.x, tableTop + half.y, 0);
    left += 2 * half.x + spacing;
    const state = { obj, home, half };
    members.set(name, state);
    return state;
  });
  const origin = new THREE.Vector3(-0.85, 0, 0.84);
  const an = actor(group, origin);
  const angles = {
    rong: [0.4, 1.05, 6.8],
    trung: [0.1, 0.6, 4.75],
    'can-xe': [0.42, 0.54, 1.95],
    'tu-tren': [0.24, 1.6, 0.78],
    'qua-vai': [-0.72, 1.04, 1.92],
    'can-mat': [0.14, 0.04, 1.34],
  };
  // Tính trước trạng thái đầu/cuối. Việc lấy ảnh kiểm tra theo thứ tự bất kỳ
  // phải cho cùng kết quả với khi xuất tuần tự từ khung đầu đến khung cuối.
  const locations = new Map(props.map((item) => [item, item.home.clone()]));
  const spins = new Map(props.map((item) => [item, 0]));
  const shots = data.plan.canh.map((beat, index) => {
    const main = members.get(beat.vat);
    const other =
      members.get(beat.dich) ||
      (beat.dong_tac === 'so-sanh' && props.find((item) => item !== main));
    const from = locations.get(main).clone();
    const end = cartoonDestination(beat, from, main.half, locations.get(other), other?.half);
    const to = new THREE.Vector3(end.x, end.y, end.z);
    const action = beat.dong_tac;
    const axis = beat.truc || 'y';
    if (index === 0 && (action === 'dat' || action === 'tha')) from.y += 0.24;
    if (index === 0 && other && ['cham', 'lap'].includes(action)) {
      const side = axis === 'y' ? 1 : Math.sign(from[axis] - to[axis]) || 1;
      from.copy(to);
      from[axis] += side * 0.24;
    }
    if (action === 'tha' || (action === 'dat' && !other)) to.y = main.home.y;
    to.y = Math.max(main.home.y, to.y);
    const initial = props.map((item) => ({ position: locations.get(item), spin: spins.get(item) }));
    const roll = action === 'lan' ? -(to.x - from.x) / main.half.y : 0;
    locations.set(main, to);
    spins.set(main, spins.get(main) + roll);
    return { main, other, from, to, initial, roll, spin: spins.get(main) - roll };
  });
  return (beat, t, index) => {
    const { main, other, from, to, initial, roll, spin } = shots[index];
    const insert = ['can-xe', 'tu-tren'].includes(beat.may_quay);
    props.forEach((item, i) => {
      const { obj } = item;
      obj.visible = !insert || item === main || item === other;
      obj.position.copy(initial[i].position);
      obj.rotation.set(0, 0, initial[i].spin);
      obj.scale.y = obj.scale.x;
    });
    const { obj, half } = main;
    const action = beat.dong_tac;
    const p = Math.sin((t * Math.PI) / 3);
    const u = THREE.MathUtils.smoothstep(t, 0.25, 2.15);
    obj.position.lerpVectors(from, to, action === 'tha' ? u * u : u);
    if (action === 'an') obj.scale.y = obj.scale.x * (1 - 0.13 * p);
    if (action === 'xoay') obj.rotation.y = Math.PI * 2 * u;
    if (action === 'lan') obj.rotation.z = spin + roll * u;
    const aim = obj.position.clone().add(new THREE.Vector3(-half.x, 0.04, half.z));
    if (other && ['cham', 'lap', 'tach'].includes(action)) {
      aim.x += half.x * 0.28;
      aim.y += half.y * 0.52;
      aim.z += 0.025;
    }
    if (action === 'tro') aim.y += 0.13 * (1 - p);
    if (action === 'phan-ung') aim.set(-0.49, 1.07, 0.87);
    const target = obj.position.clone();
    if (other) {
      target.lerp(other.obj.position, 0.5);
      if (action === 'cham' || action === 'lap') target.lerp(other.obj.position, 0.23);
    }
    if (beat.may_quay === 'can-mat') {
      origin.set(-0.85, 0, 0.84);
      target.copy(origin).add(new THREE.Vector3(0.04, 1.66, 0));
    }
    if (beat.may_quay === 'rong') target.set(0.16, 1.08, 0);
    if (beat.may_quay === 'trung') target.set(0.04, 1.3, 0);
    const [x, y, z] = angles[beat.may_quay];
    const distance =
      other && insert
        ? 1.08 + Math.max(0, obj.position.distanceTo(other.obj.position) - 0.5) * 0.6
        : 1;
    camera.position.copy(target).add(new THREE.Vector3(x, y, z).multiplyScalar(distance));
    if (beat.may_quay === 'can-xe' && index % 2) camera.position.x -= 0.6;
    if (other && beat.may_quay === 'can-xe' && beat.truc === 'y') {
      camera.position.set(
        target.x - 1.35 * distance,
        target.y + 1.08 * distance,
        target.z + 1.35 * distance,
      );
    }
    if (beat.may_quay !== 'can-mat') {
      origin.x = Math.max(-0.99, Math.min(-0.36, aim.x - 0.68));
      origin.z = 0.76;
    }
    if (insert) origin.x -= 0.3;
    camera.lookAt(target);
    const framing =
      insert || (beat.may_quay === 'qua-vai' && other)
        ? 'detail'
        : beat.may_quay === 'can-mat'
          ? 'reaction'
          : '';
    an(t, p, 0, aim, 0, beat.bieu_cam, framing);
  };
}

const custom = data.plan.mo_hinh && customStage();
const previous = {};
const shots = data.plan.canh.map((beat, index) => {
  const level = new THREE.Group();
  level.visible = false;
  scene.add(level);
  const pose = custom
    ? (t, angle) => custom(angle ? { ...beat, may_quay: angle } : beat, t, index)
    : buildStoryScene(level, camera, beat, undefined, data.plan.skill, { ...previous }, actor);
  if (['mo-khoa', 'khoa-xe'].includes(beat.dong_tac)) previous['o-khoa'] = beat.trang_thai_cuoi;
  noInkFallback(level);
  const close = beat.may_quay.startsWith('can-') || beat.dong_tac === 'tham-khan';
  const golden = beat.boi_canh === 'tiem-sua-xe' || beat.boi_canh === 'cua-hang';
  const span = data.spans[index];
  const frames = (span.end - span.start) * 30;
  const glide = Math.min(40, Math.max(18, Math.round(frames * 0.32)));
  return {
    level,
    pose,
    golden,
    frames,
    glide,
    move: beat.chuyen_may,
    blur: close ? 10 : beat.may_quay === 'rong' ? 0 : 6,
  };
});
let current;
window.drawStage = (index, progress) => {
  const shot = shots[index];
  if (current !== shot) {
    if (current) current.level.visible = false;
    current = shot;
    shot.level.visible = true;
    sun.color.set(shot.golden ? '#ffcc8b' : '#fff0d5');
    sky.groundColor.set(shot.golden ? '#8884dd' : '#9ca5d4');
    gradeFor(grade, shot.golden ? 'golden' : 'day');
    lens.cInf = shot.blur;
  }
  const span = data.spans[index];
  const time = span.start + progress * (span.end - span.start);
  const cut = span.shots?.findLast((s) => s.start <= time);
  const ratio =
    span.actionAt === undefined
      ? 0.65
      : THREE.MathUtils.clamp((span.actionAt - span.start) / (span.end - span.start), 0.12, 0.91);
  const phase =
    progress < ratio ? (0.65 * progress) / ratio : 0.65 + (0.35 * (progress - ratio)) / (1 - ratio);
  const t = phase * phase * (3 - 2 * phase);
  orientActor = null;
  shot.pose(3 * (phase * 0.32 + t * 0.68), cut?.angle);
  if (cut) lens.cInf = cut.angle.startsWith('can-') ? 10 : cut.angle === 'rong' ? 0 : 6;
  // Cú lướt có điểm vào và ra mềm, tính theo thời gian đọc thực tế, độc lập với tốc độ thao tác.
  const frame = progress * shot.frames;
  const shotFrames = cut ? (cut.end - cut.start) * 30 : shot.frames;
  const shotFrame = cut ? (time - cut.start) * 30 : frame;
  const glide = Math.min(shot.glide, shotFrames);
  const start = Math.max(0, (shotFrames - glide) * 0.44);
  const u = THREE.MathUtils.clamp((shotFrame - start) / glide, 0, 1);
  const ease = u * u * u * (u * (u * 6 - 15) + 10);
  const distance = camera.position.distanceTo(focus);
  if (shot.move === 'truot-ngang') {
    camera.translateX((0.5 - ease) * distance * 0.078);
    camera.lookAt(focus);
  }
  camera.position.lerp(focus, 0.016 * progress + (shot.move === 'tien-gan' ? 0.075 * ease : 0));
  camera.rotation.z += (shot.move === 'giu-may' ? 0.006 : 0.024) * Math.sin(u * Math.PI);
  const action = data.plan.canh[index].dong_tac;
  if (action === 'cham' || action === 'lap') {
    const impact = frame - shot.frames * ratio;
    if (impact >= 0 && impact < 7)
      camera.rotation.z += 0.012 * Math.sin(impact * 1.4) * (1 - impact / 7);
  }
  camera.updateMatrixWorld();
  orientActor?.();
  lens.focus = camera.position.distanceTo(focus);
  if (data.greybox) renderer.render(scene, camera);
  else composer.render(1 / 30);
  return canvas;
};
