import * as THREE from 'three';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const blend = (a, b, t) => a.clone().lerp(b, t);
const smooth = (a, b, t) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const material = (color, roughness = 0.6, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const colors = {
  frame: material('#edae3d', 0.35, 0.28),
  ink: material('#293b49'),
  roof: material('#374f61'),
  steel: material('#a9bcc5', 0.32, 0.65),
  skin: material('#db986b'),
  sleeve: material('#278477'),
  cuff: material('#bad7b5'),
  bag: material('#28786e'),
  border: material('#4ba38e'),
  dark: material('#19393c'),
  wood: material('#b77f5e'),
  brass: material('#f4bf59', 0.38, 0.39),
  glove: material('#4f608b'),
  lock: material('#d27e54'),
  darkHair: material('#302523'),
  skinLight: material('#ffcd9f'),
  canvas: material('#dd7834'),
  trim: material('#22434b'),
  shoe: material('#f3e6cd'),
};

function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const obj = new THREE.Mesh(geo, mat);
  obj.position.set(x, y, z);
  obj.castShadow = obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
const box = (p, x, y, z, w, h, d, m) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
const ball = (p, x, y, z, r, m) => mesh(p, new THREE.SphereGeometry(r, 24, 14), m, x, y, z);
function tube(p, a, b, r, mat) {
  const mid = blend(a, b, 0.5);
  const obj = mesh(p, new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14), mat, ...mid);
  obj.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
  return obj;
}
function ring(p, x, y, z, r, t, m, arc = Math.PI * 2) {
  return mesh(p, new THREE.TorusGeometry(r, t, 12, 48, arc), m, x, y, z);
}
const group = (p, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
};

function softSeat(saddle) {
  const geometry = new THREE.SphereGeometry(0.18, 52, 36);
  saddle.geometry = geometry;
  const points = geometry.attributes.position;
  const top = [];
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    if (y <= 0) continue;
    const distance = Math.hypot(points.getX(i) + 0.044, points.getZ(i) - 0.091);
    if (distance < 0.13) top.push([i, y, Math.exp(-(distance ** 2) / 0.0045)]);
  }
  return (pressure) => {
    for (const [i, y, weight] of top) points.setY(i, y - pressure * weight * 0.09);
    points.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

function foldedCloth(parent, w, d) {
  const fabric = material('#fff7d6', 0.92);
  fabric.map = surfaces().tile.map;
  fabric.emissive.set('#362c1a');
  const cloth = group(parent);
  for (const layer of [-1, 0, 1]) {
    const geo = new THREE.PlaneGeometry(w, d, 18, 10);
    const pts = geo.attributes.position;
    for (let i = 0; i < pts.count; i++) {
      const x = pts.getX(i) / w;
      const y = pts.getY(i) / d;
      pts.setZ(
        i,
        0.006 * Math.cos(10 * x + 2 * y) + 0.012 * Math.sin(4 * y + 0.6 * x) - 0.034 * x * x,
      );
      pts.setX(i, pts.getX(i) + 0.007 * Math.sin(5 * y + layer));
    }
    geo.computeVertexNormals();
    const sheet = mesh(cloth, geo, fabric, 0, layer * 0.009, 0);
    sheet.rotation.x = -Math.PI / 2;
  }
  fabric.side = THREE.DoubleSide;
  for (const sign of [-1, 1]) {
    const fold = tube(
      cloth,
      v(-w * 0.45, 0.012, sign * d * 0.4),
      v(w * 0.45, 0.012, sign * d * 0.4),
      0.004,
      colors.border,
    );
    fold.rotation.z += sign * 0.023;
  }
  return cloth;
}

function bicycle(parent, x, y, z, scale = 1, frame = colors.frame, bead = false) {
  const p = group(parent, x, y, z);
  p.scale.setScalar(scale);
  const wheels = [-0.83, 0.83].map((x) => {
    const wheel = group(p, x, 0.47, 0);
    ring(wheel, 0, 0, 0, 0.42, 0.045, colors.ink);
    ring(wheel, 0, 0, 0, 0.39, 0.016, colors.steel);
    ball(wheel, 0, 0, 0, 0.05, colors.steel);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      tube(wheel, v(0, 0, 0), v(0.389 * Math.cos(a), 0.389 * Math.sin(a), 0), 0.006, colors.steel);
    }
    if (bead && x > 0) {
      const points = Array.from({ length: 97 }, (_, i) => {
        const angle = (i * Math.PI) / 48;
        const radius = 0.426 - 0.035 * Math.max(0, Math.cos(angle - 1.2)) ** 9;
        return v(radius * Math.cos(angle), radius * Math.sin(angle), 0.035);
      });
      mesh(
        wheel,
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 96, 0.008, 8),
        colors.brass,
      );
    }
    return wheel;
  });
  const a = v(-0.83, 0.47, 0),
    b = v(-0.35, 1.26, 0),
    c = v(0.57, 1.14, 0),
    d = v(-0.19, 0.49, 0);
  for (const [s, e] of [
    [a, b],
    [b, c],
    [c, d],
    [d, a],
    [b, d],
    [c, v(0.83, 0.47, 0)],
  ])
    tube(p, s, e, 0.039, frame);
  tube(p, b, v(-0.4, 1.43, 0), 0.031, colors.ink);
  const saddle = ball(p, -0.42, 1.45, 0, 0.18, colors.ink);
  saddle.scale.set(0.99, 0.24, 0.68);
  const nose = ball(p, -0.267, 1.448, 0, 0.12, colors.ink);
  nose.scale.set(0.92, 0.29, 0.46);
  tube(p, c, v(0.55, 1.48, 0), 0.028, colors.steel);
  tube(p, v(0.55, 1.48, -0.22), v(0.55, 1.48, 0.24), 0.022, colors.ink);
  ring(p, -0.17, 0.49, 0.035, 0.13, 0.022, colors.steel);
  const pedal = group(p, -0.17, 0.49, 0.04);
  tube(pedal, v(0, 0, 0), v(0.12, -0.09, 0.09), 0.023, colors.ink);
  box(pedal, 0.12, -0.09, 0.14, 0.14, 0.037, 0.17, colors.ink);
  return { root: p, front: wheels[1], pedal, saddle, nose };
}

function road(scene, tints, wet) {
  const floor = material(tints.floor, wet ? 0.36 : 0.66, wet ? 0.18 : 0);
  floor.map = surfaces().tile.map;
  box(scene, 0, -0.09, -1, 45, 0.14, 36, floor);
  box(scene, 0, 1.22, -4.3, 18, 2.4, 0.2, material(tints.wall));
  const base = material('#48616a');
  box(scene, 0, 0.32, -4.15, 18, 0.62, 0.13, base);
  for (let i = -4; i <= 4; i++) {
    box(scene, i * 1.78, 1.17, -4.11, 0.055, 2.31, 0.08, base);
    box(scene, i * 1.35, -0.014, -1.1, 0.032, 0.012, 6.75, base);
  }
  for (let i = -3; i <= 2; i++) {
    const length = i % 2 ? 12 : 10.5;
    box(scene, 0, -0.014, i * 1.2, length, 0.012, 0.017, base);
  }
  const window = material('#6d9da5', 0.39, 0.12);
  const glass = material('#9abac3', 0.38);
  for (let i = -3; i <= 3; i++) {
    box(scene, i * 2, 1.48, -4.17, 1.12, 1, 0.08, colors.roof);
    box(scene, i * 2, 1.48, -4.08, 1, 0.9, 0.04, window);
    box(scene, i * 2, 1.48, -4.04, 0.027, 0.902, 0.023, colors.steel);
    box(scene, i * 2, 1.56, -4.036, 1, 0.047, 0.03, colors.steel);
    for (let j = 0; j < 3; j++) {
      const reflection = box(
        scene,
        i * 2 - 0.24 + j * 0.27,
        1.78,
        -4.048,
        0.065,
        0.33,
        0.01,
        glass,
      );
      reflection.rotation.z = -0.54;
    }
  }
  // Giãn các xe phía sau để nan hoa không đè lên nhau khi máy dịch ngang.
  const spacing = tints === palette['cartoon-3d-short'] ? 2.1 : 0.81;
  for (let i = -3; i < 5; i++) {
    bicycle(
      scene,
      i * spacing,
      0.01,
      -2.4 - i * 0.12,
      0.68,
      material(['#988460', '#748c96', '#ac735b'][(i + 6) % 3]),
    );
  }
  box(scene, 0, 2.84, -1.5, 12, 0.14, 4.5, colors.roof);
  box(scene, 0, 2.72, 0.74, 12, 0.14, 0.12, colors.roof);
  for (let i = -5; i <= 5; i++) {
    box(scene, i * 0.91, 2.73, -1.45, 0.095, 0.13, 4.38, colors.roof);
  }
  for (const x of [-1.1, 1.1]) {
    const light = new THREE.MeshBasicMaterial({ color: '#ffe8bc' });
    box(scene, x, 2.64, -1.04, 1.45, 0.08, 0.18, colors.ink);
    box(scene, x, 2.585, -1.04, 1.39, 0.05, 0.14, light);
  }
  const fill = new THREE.DirectionalLight('#ffe0b7', 1.02);
  fill.position.set(-3, 3.8, 4);
  scene.add(fill);
  box(scene, -1.95, 1.31, 0.68, 0.12, 2.65, 0.12, colors.roof);
  box(scene, 2.25, 1.31, 0.68, 0.12, 2.65, 0.12, colors.roof);
  for (let i = 0; wet && i < 7; i++) {
    const ob = mesh(
      scene,
      new THREE.CircleGeometry(0.42, 32),
      material('#567778', 0.15, 0.27),
      i * 0.78 - 2.4,
      0.001,
      0.52 + (i % 3) * 0.43,
    );
    ob.rotation.x = -Math.PI / 2;
    ob.scale.set(1.02 + 0.27 * (i % 3), 0.32 + i * 0.034, 1);
    ob.castShadow = false;
  }
  const drops = Array.from({ length: wet ? 10 : 0 }, (_, i) =>
    ball(scene, -1.68 + (i % 4) * 0.12, 2, 0.92, 0.026, material('#d3f4ec', 0.15)),
  );
  const ripples = wet
    ? [0, 1, 2].map((i) => {
        const ripple = ring(
          scene,
          -1.62 + i * 0.14,
          0.009,
          0.96,
          0.116,
          0.004,
          material('#8aaead', 0.27),
        );
        ripple.rotation.x = -Math.PI / 2;
        ripple.castShadow = false;
        return ripple;
      })
    : [];
  const green = material('#50735e');
  const planter = material('#a26b55');
  const branches = [-2.25, 2.6].map((x) => {
    mesh(scene, new THREE.CylinderGeometry(0.32, 0.24, 0.48, 10), planter, x, 0.24, -0.37);
    const leaves = group(scene, x, 0.45, -0.37);
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.39;
      const tip = v(Math.cos(angle) * 0.31, 0.27 + (i % 3) * 0.17, Math.sin(angle) * 0.3);
      tube(leaves, v(0, 0, 0), tip, 0.017, green);
      const leaf = ball(leaves, ...tip, 0.12, green);
      leaf.scale.set(1.25, 0.34, 0.72);
      leaf.rotation.set(i * 0.56, angle, i * 0.39);
    }
    return leaves;
  });
  return (t) => {
    drops.forEach((d, i) => {
      const f = (t * 1.51 + i * 0.21) % 1;
      d.position.y = 2.66 - 2.57 * f * f;
      d.scale.set(0.45, 0.65 + f * 0.85, 0.45);
    });
    for (const [i, branch] of branches.entries()) branch.rotation.z = 0.085 * Math.sin(t * 1.6 + i);
    for (const [i, ripple] of ripples.entries()) {
      const age = (t * 1.51 + 0.21 * i) % 1;
      ripple.scale.setScalar(0.15 + 1.26 * age);
    }
  };
}

let workshopMaterials;
function surfaces() {
  if (workshopMaterials) return workshopMaterials;
  const texture = (base, grain, boards) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    let seed = 11;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 1700; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      ctx.globalAlpha = 0.05 + rand() * 0.19;
      ctx.fillStyle = grain;
      ctx.fillRect(x, y, 1 + rand() * (boards ? 53 : 5), 1 + rand() * 1.4);
    }
    if (boards) {
      ctx.globalAlpha = 0.8;
      for (let y = 0; y < 256; y += 64) ctx.fillRect(0, y, 256, 2);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  };
  const worktop = material('#fff3d8', 0.58);
  worktop.map = texture('#b77b46', '#572c1b', true);
  const tile = material('#f2e6d7', 0.56);
  tile.map = texture('#8b8e83', '#5e5147', false);
  workshopMaterials = {
    worktop,
    tile,
    wall: material('#baa27b'),
    base: material('#516964'),
    board: material('#936346'),
    drawer: material('#815b45'),
    red: material('#963f2d'),
    blue: material('#536b80'),
    wax: material('#d9c49b'),
    window: new THREE.MeshBasicMaterial({ color: '#b8cfcb' }),
    bulb: new THREE.MeshBasicMaterial({ color: '#ffdeb0' }),
  };
  return workshopMaterials;
}

export function workshop(scene) {
  const m = surfaces();
  box(scene, 0, -0.11, -1, 16, 0.16, 14, m.base);
  for (let row = -3; row <= 4; row++) {
    for (let col = -4; col <= 4; col++)
      box(scene, col * 0.84, -0.029, row * 0.83, 0.821, 0.058, 0.81, m.tile);
  }
  box(scene, 0, 2.3, -2.9, 10, 4.6, 0.18, m.wall);
  box(scene, 0, 0.58, -2.788, 8.5, 1.16, 0.08, m.base);
  box(scene, 0, 1.17, -2.72, 8.5, 0.065, 0.12, m.drawer);
  box(scene, 3.55, 2.3, -1.38, 0.14, 4.6, 3.1, m.wall);
  box(scene, 3.47, 0.57, -1.38, 0.065, 1.14, 3.1, m.base);
  box(scene, 0, 3.63, -2.66, 7, 0.16, 0.22, m.drawer);
  for (const x of [-2.75, -0.15, 2.45]) box(scene, x, 3.63, -0.94, 0.15, 0.17, 3.63, m.drawer);
  box(scene, -2.66, 2.26, -2.74, 1.7, 1.36, 0.14, colors.ink);
  box(scene, -2.66, 2.26, -2.655, 1.52, 1.19, 0.06, m.window);
  for (const x of [-2.93, -2.39]) box(scene, x, 2.26, -2.605, 0.064, 1.22, 0.045, m.drawer);
  box(scene, -2.66, 2.09, -2.6, 1.55, 0.053, 0.05, m.drawer);
  box(scene, -2.66, 1.6, -2.54, 1.8, 0.09, 0.28, m.worktop);

  const bench = group(scene, 0.28, 0, -2.27);
  box(bench, 0, 0.96, 0, 2.78, 0.13, 0.77, m.worktop);
  box(bench, 0, 0.49, -0.035, 2.64, 0.89, 0.64, m.drawer);
  for (const x of [-0.89, 0, 0.89]) {
    for (const y of [0.26, 0.52, 0.78]) {
      box(bench, x, y, 0.315, 0.83, 0.225, 0.052, x ? m.board : m.red);
      box(bench, x, y + 0.021, 0.361, 0.16, 0.024, 0.055, colors.steel);
    }
  }
  const rack = group(scene, 0.22, 1.93, -2.74);
  box(rack, 0, 0, 0, 2.73, 1.34, 0.11, m.drawer);
  box(rack, 0, 0, 0.068, 2.61, 1.21, 0.05, m.board);
  for (const y of [-0.36, 0, 0.36]) box(rack, 0, y, 0.11, 2.55, 0.028, 0.042, m.drawer);
  for (let i = 0; i < 4; i++) {
    const tool = group(rack, -1.1 + i * 0.31, 0.25 - (i % 2) * 0.11, 0.15);
    box(tool, 0, -0.13, 0, 0.043, 0.3 + i * 0.022, 0.038, colors.steel);
    ring(tool, 0, 0.035, 0, 0.055 + i * 0.004, 0.016, colors.steel, Math.PI * 1.69).rotation.z =
      0.5;
  }
  const hammer = group(rack, 0.22, 0.25, 0.15);
  box(hammer, 0.012, -0.18, 0.015, 0.062, 0.48, 0.063, m.worktop);
  box(hammer, 0, 0.036, 0, 0.28, 0.096, 0.102, colors.steel);
  const pliers = group(rack, 0.64, 0.21, 0.15);
  for (const side of [-1, 1]) {
    const handle = box(pliers, side * 0.048, -0.18, 0, 0.059, 0.33, 0.06, m.red);
    handle.rotation.z = side * 0.25;
    tube(pliers, v(0, 0, 0), v(side * 0.045, 0.115, 0), 0.028, colors.steel);
  }
  const driver = group(rack, 1.07, 0.05, 0.15);
  tube(driver, v(0, 0.23, 0), v(0, -0.09, 0), 0.018, colors.steel);
  tube(driver, v(0, -0.085, 0), v(0, -0.33, 0), 0.051, m.blue);
  for (let i = 0; i < 4; i++) {
    const bottle = group(bench, -1.1 + i * 0.24, 1.026, -0.01 - (i % 2) * 0.17);
    mesh(
      bottle,
      new THREE.CylinderGeometry(0.064, 0.075, 0.22, 12),
      i % 2 ? m.blue : m.wax,
      0,
      0.11,
    );
    mesh(bottle, new THREE.CylinderGeometry(0.035, 0.04, 0.069, 10), colors.ink, 0, 0.25);
  }
  for (const [x, y, radius] of [
    [2.16, 2.22, 0.43],
    [2.78, 1.69, 0.4],
    [2.98, 2.59, 0.34],
  ]) {
    ring(scene, x, y, -2.59, radius, 0.047, colors.ink);
    ring(scene, x, y, -2.552, radius - 0.043, 0.016, colors.steel);
  }
  const shelf = group(scene, 2.83, 0, -1.21);
  for (const y of [0.23, 0.73, 1.22]) box(shelf, 0, y, 0, 1, 0.075, 0.66, m.worktop);
  for (const x of [-0.45, 0.45])
    for (const z of [-0.29, 0.29]) box(shelf, x, 0.65, z, 0.069, 1.32, 0.069, colors.ink);
  for (const y of [0.36, 0.87])
    for (let i = 0; i < 3; i++)
      box(shelf, (i - 1) * 0.29, y, 0.027, 0.25, 0.18, 0.41, i % 2 ? m.blue : m.red);

  const lamp = group(scene, 0.41, 2.66, -2.39);
  tube(lamp, v(0, 0, -0.29), v(0, 0.17, 0.25), 0.03, colors.ink);
  mesh(lamp, new THREE.CylinderGeometry(0.14, 0.23, 0.16, 18), m.red, 0, 0.09, 0.25);
  ball(lamp, 0, 0.016, 0.25, 0.13, m.bulb).scale.y = 0.24;
  const light = new THREE.PointLight('#ffd4a0', 12, 6, 2);
  light.position.set(0, -0.1, 0.34);
  lamp.add(light);
  const cool = new THREE.DirectionalLight('#b9dfe2', 0.62);
  cool.position.set(-3.7, 2.15, -1.4);
  scene.add(cool);
}

function makeKey(p) {
  const g = group(p);
  ring(g, -0.065, 0, 0, 0.074, 0.013, colors.steel);
  ball(g, 0.023, 0, 0, 0.06, colors.brass).scale.set(1, 0.91, 0.26);
  box(g, 0.127, 0, 0, 0.22, 0.045, 0.024, colors.brass);
  box(g, 0.15, -0.036, 0, 0.029, 0.036, 0.025, colors.brass);
  box(g, 0.208, -0.03, 0, 0.028, 0.036, 0.025, colors.brass);
  return g;
}
function makeSpoon(p) {
  const g = group(p);
  box(g, 0.135, 0, 0, 0.29, 0.027, 0.03, colors.steel);
  ball(g, 0.332, 0, 0, 0.08, colors.steel).scale.set(1.34, 0.74, 0.27);
  ball(g, 0.344, 0, 0.016, 0.054, material('#b8cfd6', 0.25, 0.48)).scale.set(1.35, 0.72, 0.1);
  return g;
}
function glove(p) {
  const g = group(p);
  box(g, 0, 0, 0, 0.25, 0.31, 0.11, colors.glove);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.064;
    const h = 0.26 - Math.abs(1 - i) * 0.028;
    const finger = ball(g, x, 0.19, 0, 0.05, colors.glove);
    finger.scale.set(0.63, h / 0.1, 0.8);
  }
  ball(g, -0.155, 0.04, 0, 0.052, colors.glove).scale.set(0.91, 1.85, 1);
  box(g, 0, -0.158, 0, 0.24, 0.055, 0.12, colors.steel);
  return g;
}

function benchAndBag(scene) {
  for (const x of [-0.93, 0.93])
    for (const z of [-0.24, 0.24]) box(scene, x, 0.3, z, 0.11, 0.62, 0.12, colors.ink);
  for (let i = 0; i < 5; i++) box(scene, 0, 0.664, i * 0.13 - 0.26, 2.2, 0.08, 0.115, colors.wood);
  const bag = group(scene, -0.14, 0.714, -0.09);
  box(bag, 0, 0.24, 0, 1.14, 0.47, 0.51, colors.bag);
  box(bag, 0, 0.48, -0.2, 1.14, 0.22, 0.105, colors.border);
  box(bag, 0, 0.48, 0.22, 1.14, 0.22, 0.1, colors.border);
  for (const x of [-0.51, 0.51]) box(bag, x, 0.49, 0, 0.12, 0.24, 0.47, colors.bag);
  box(bag, 0.05, 0.25, 0.292, 0.8, 0.29, 0.079, colors.dark);
  box(bag, 0.05, 0.31, 0.344, 0.74, 0.041, 0.025, colors.brass);
  for (let i = 0; i < 19; i++)
    box(bag, -0.315 + i * 0.04, 0.31, 0.36, 0.008, 0.034, 0.005, colors.ink);
  const tab = group(bag, -0.3, 0.32, 0.36);
  box(tab, 0, 0, 0, 0.065, 0.051, 0.04, colors.lock);
  ring(tab, 0, -0.072, 0.007, 0.04, 0.011, colors.brass);
  return { tab, bag };
}

function reach(p, x, model) {
  const start = x < 0 ? v(-1.22, 1.78, 0.78) : v(1.19, 1.75, 0.9);
  const arm = group(p);
  const skin =
    model === 'blocks'
      ? box(arm, 0, 0, 0, 0.16, 0.14, 0.15, colors.skin)
      : ball(arm, 0, 0, 0, 0.093, colors.skin);
  const armA = tube(arm, start, start.clone().addScalar(0.15), 0.101, colors.sleeve);
  const armB = tube(arm, start, start.clone().addScalar(0.15), 0.089, colors.sleeve);
  const cuff = box(arm, 0, 0, 0, 0.146, 0.099, 0.143, colors.cuff);
  const set = (part, a, b) => {
    part.position.copy(blend(a, b, 0.5));
    part.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
    part.scale.set(1, a.distanceTo(b) / 0.2598, 1);
  };
  return (p) => {
    const bend = blend(start, p, 0.58);
    bend.y -= 0.23;
    bend.z += 0.19;
    set(armA, start, bend);
    set(armB, bend, p);
    skin.position.copy(p);
    cuff.position.copy(blend(bend, p, 0.82));
    cuff.quaternion.copy(armB.quaternion);
  };
}

const palette = {
  'cartoon-3d-short': { floor: '#b8a993', wall: '#d5b887' },
  roblox: { floor: '#8db2ab', wall: '#d6c6a6' },
  minecraft: { floor: '#6f915b', wall: '#bdb39b' },
  ps2: { floor: '#444e69', wall: '#746e8d' },
  sims: { floor: '#c8ab83', wall: '#b5cfbf' },
  'low-poly': { floor: '#83745e', wall: '#b2a48b' },
};
const bagActions = new Set(['roi-chia', 'cat-chia', 'lay-chia', 'cat-khan', 'lay-khan']);
const saddleActions = new Set([
  'so-yen',
  'lau-yen',
  'kiem-yen-sau-lau',
  'giot-nuoc-tren-tay',
  'an-yen',
  'tham-khan',
]);

// Vẽ nét mặt trên một lớp riêng để mắt, lông mày và miệng diễn độc lập với đầu.
function cartoonFace(head) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const drawing = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.56),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
  );
  drawing.position.z = 0.182;
  head.add(drawing);
  const ink = '#312623';
  const ellipse = (x, y, w, h, fill) => {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const line = (x, y, cx, cy, ex, ey, width) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.lineCap = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.stroke();
  };
  return (t, look, surprise, happy) => {
    ctx.clearRect(0, 0, 384, 384);
    const squint = 1 - (smooth(1.25, 1.34, t) - smooth(1.34, 1.43, t));
    for (const side of [-1, 1]) {
      const x = 192 + side * 63;
      ellipse(x + side * 29, 249, 23, 10, '#ec987c');
      const lift = 25 * surprise + (side > 0 ? 8 * look : 0);
      line(x - 28, 155 - lift + side * 4, x, 133 - lift, x + 28, 152 - lift - side * 4, 12);
      if (squint < 0.22) {
        line(x - 20, 200, x, 213, x + 20, 200, 8);
        continue;
      }
      const height = (20 + 10 * surprise) * squint;
      ellipse(x, 199, 20, height, ink);
      ellipse(x, 199, 16, height * 0.84, '#fffaf0');
      const pupil = x + 5 * look;
      ellipse(pupil, 198 + look * 5, 10, height * 0.63, ink);
      ellipse(pupil - 3, 194 + look * 5, 3, 3, '#fff');
    }
    if (surprise > 0.35) ellipse(192, 271, 12, 6 + 16 * surprise, ink);
    else line(170, 264, 192, 268 + 31 * happy, 214, 264, 7);
    map.needsUpdate = true;
  };
}

export function genericAn(scene, blocks, origin = v(-0.94, 0, 0.28)) {
  const p = group(scene, ...origin);
  if (blocks) box(p, 0, 1.15, 0, 0.42, 0.58, 0.26, colors.sleeve);
  else
    mesh(p, new THREE.CapsuleGeometry(0.208, 0.31, 6, 20), colors.sleeve, 0, 1.13).scale.z = 0.68;
  for (const x of [-0.113, 0.113]) {
    if (blocks) {
      box(p, x, 0.38, 0, 0.17, 0.74, 0.19, colors.ink);
      box(p, x, 0.06, 0.045, 0.19, 0.12, 0.31, colors.wood);
    } else {
      tube(p, v(x, 0.14, 0), v(x, 0.8, 0), 0.087, colors.ink);
      ball(p, x, 0.069, 0.06, 0.11, colors.wood).scale.set(0.92, 0.61, 1.48);
    }
  }
  tube(p, v(0, 1.36, 0), v(0, 1.55, 0), 0.075, blocks ? colors.skin : colors.skinLight);
  const head = group(p, 0, 1.66, 0);
  let expression;
  if (blocks) {
    box(head, 0, 0.02, 0, 0.38, 0.38, 0.34, colors.skin);
    box(head, -0.035, 0.189, -0.015, 0.39, 0.09, 0.34, colors.ink);
  } else {
    ball(head, 0, 0, 0, 0.265, colors.skinLight).scale.set(1, 1.04, 0.66);
    ball(head, 0, 0.112, -0.034, 0.269, colors.darkHair).scale.set(1.05, 0.72, 0.8);
    for (const side of [-1, 1]) {
      ball(head, 0.239 * side, 0.047, 0, 0.063, colors.darkHair).scale.set(1, 1.55, 1.14);
      ball(head, 0.249 * side, -0.048, 0.012, 0.051, colors.skinLight);
      ball(p, side * 0.114, 0.06, 0.135, 0.103, colors.shoe).scale.set(1.04, 0.42, 1.18);
    }
    for (let i = 0; i < 4; i++) {
      const hair = ball(
        head,
        -0.169 + 0.09 * i,
        0.198 + 0.018 * (i % 2),
        0.118,
        0.102,
        colors.darkHair,
      );
      hair.scale.set(1.16, 0.63, 0.74);
      hair.rotation.z = 0.42 - i * 0.26;
    }
    ball(head, -0.125, 0.288, 0.032, 0.094, colors.darkHair).scale.set(0.88, 0.65, 0.72);
    expression = cartoonFace(head);
    const strap = box(p, 0, 1.16, 0.151, 0.057, 0.545, 0.036, colors.trim);
    strap.rotation.z = -0.56;
    const pouch = group(p, 0.09, 0.989, 0.16);
    box(pouch, 0, 0, 0, 0.29, 0.174, 0.13, colors.canvas);
    box(pouch, 0, 0.035, 0.068, 0.25, 0.014, 0.015, colors.trim);
    ring(pouch, 0.09, 0.005, 0.085, 0.024, 0.005, colors.brass);
  }
  const eyes = (blocks ? [-0.068, 0.068] : []).map((x) => {
    const eye = group(head, x, 0.053, 0.164);
    ball(eye, 0, 0, 0, 0.034, colors.cuff).scale.set(1.14, 0.72, 0.44);
    ball(eye, 0.01, -0.001, 0.015, 0.017, colors.ink);
    const brow = box(head, x, 0.102, 0.165, 0.057, 0.013, 0.023, colors.ink);
    brow.rotation.z = x * 2.3;
    return eye;
  });
  const mouth = blocks ? ball(head, 0, -0.042, 0.176, 0.029, colors.ink) : null;
  const shoulder = origin.clone().add(v(0.19, 1.33, 0.08));
  const rest = origin.clone().add(v(0.31, 0.81, 0.16));
  const reachDefault = origin.clone().add(v(0.79, 1.07, 0.11));
  tube(p, v(-0.19, 1.32, 0.025), v(-0.28, 0.83, 0.08), 0.077, colors.sleeve);
  ball(p, -0.28, 0.8, 0.08, 0.075, colors.skin);
  const upper = group(scene);
  const elbow = group(scene);
  const arm = new THREE.CylinderGeometry(0.074, 0.066, 1, 16);
  const a = mesh(upper, arm, colors.sleeve);
  const b = mesh(elbow, arm, colors.sleeve);
  const hand = ball(scene, 0, 0, 0, 0.072, blocks ? colors.skin : colors.skinLight);
  const finger = ball(hand, 0.074, 0.01, 0, 0.034, colors.skinLight);
  finger.scale.x = 1.66;
  const link = (item, from, to) => {
    item.position.copy(blend(from, to, 0.5));
    item.scale.y = from.distanceTo(to);
    item.quaternion.setFromUnitVectors(v(0, 1, 0), to.clone().sub(from).normalize());
  };
  return (t, activity, surprise, aim, happy = 0) => {
    head.rotation.y = 0.16 + activity * 0.43;
    head.rotation.x = activity * 0.31;
    head.rotation.z = surprise * 0.095;
    head.position.y = 1.66 + 0.024 * Math.sin(t * 2.6) - activity * 0.055;
    expression?.(t, activity, surprise, happy);
    const blink = 1 - 0.95 * (smooth(1.47, 1.56, t) - smooth(1.56, 1.66, t));
    for (const eye of eyes) eye.scale.y = blink;
    if (mouth) mouth.scale.set(1, 0.26 + surprise * 0.75, 0.2);
    const wrist = aim || blend(rest, reachDefault, activity);
    if (aim && !blocks) {
      // Thân nghiêng về vật trước khi đưa tay, tránh kéo dài cánh tay khi cúi xuống.
      const lean = Math.min(1, Math.max(0, (wrist.x - origin.x - 0.38) * 1.8));
      p.rotation.z = -lean * 0.19;
      p.position.x = origin.x + 0.06 * lean;
      shoulder.copy(p.localToWorld(v(0.19, 1.33, 0.08)));
      head.rotation.z += lean * 0.14;
    }
    const bent = blend(shoulder, wrist, 0.54).add(v(-0.02, -0.14, 0.06));
    link(a, shoulder, bent);
    link(b, bent, wrist);
    hand.position.copy(wrist);
    finger.visible = Boolean(aim) && !blocks;
    return wrist;
  };
}

export function buildStoryScene(scene, camera, beat, character, model, prior = {}, createActor) {
  const action = beat.dong_tac;
  const boxHand = model === 'roblox' || model === 'minecraft' ? 'blocks' : model;
  const inShop = beat.boi_canh === 'tiem-sua-xe';
  if (inShop) workshop(scene);
  const animateSet = inShop
    ? () => {}
    : road(
        scene,
        palette[model] || { floor: '#708f91', wall: '#acbec2' },
        beat.boi_canh === 'bai-xe-sau-mua',
      );
  const motion = (t) => (beat.chuyen_may === 'giu-may' ? 0 : t);
  const slide = beat.chuyen_may === 'truot-ngang';
  const forward = beat.chuyen_may === 'tien-gan';
  const cam = (time, focus) => {
    const t = motion(time);
    if (beat.may_quay === 'can-mat') {
      const face = focus || v(0.08, 1.65, 0.38);
      const distance = createActor ? 1.72 : 1.34;
      camera.position
        .copy(face)
        .add(v(0.38 + (slide ? t * 0.15 : 0), 0.055, distance - (forward ? 0.08 * t : 0)));
      camera.lookAt(face.clone().add(v(0, -0.1, 0)));
      return;
    }
    if (beat.may_quay === 'tu-tren' || beat.may_quay === 'qua-vai') {
      const center = focus || v(0.44, 0.88, 0.05);
      const top = beat.may_quay === 'tu-tren';
      camera.position
        .copy(center)
        .add(
          v(
            (top ? 0.18 : -1.8) + (slide ? t * 0.24 : 0),
            (top ? Math.min(2.66 - center.y, 1.65) : 1.33) - (forward ? t * 0.12 : 0),
            (top ? 0.65 : 2.6) - (forward ? t * 0.11 : 0),
          ),
        );
      camera.lookAt(center);
      return;
    }
    if (focus) {
      camera.position.set(
        focus.x + 0.43 - t * (slide ? 0.21 : 0.055),
        focus.y + 0.8,
        2.45 - t * (slide ? 0 : 0.12),
      );
      camera.lookAt(focus);
    } else {
      const wide = beat.may_quay === 'rong';
      const elevated = model === 'sims' ? 1.28 : 0;
      camera.position.set(
        (inShop ? 1.2 : 0.62) - t * (slide ? 0.27 : inShop ? 0.16 : 0.033),
        (inShop ? 2.02 : 2.26) + elevated,
        (wide ? 7.48 : 5.58) - t * (slide ? 0 : 0.24),
      );
      camera.lookAt(0.32, inShop ? 1.19 : 1.05, 0);
    }
  };
  if (!bagActions.has(action)) {
    const lockTransfer = [
      'xem-khoa-banh',
      'minh-hoa-tach-banh',
      'mo-khoa-banh',
      'doi-khoa-sang-khung',
      'kiem-khoa-khung',
    ].includes(action);
    const wheelCheck = ['kiem-banh', 'doi-banh-dung', 'soi-vach-lop', 'do-khe-vanh'].includes(
      action,
    );
    const lifted = inShop && (wheelCheck || action === 'quay-ban-dap');
    const lift = lifted ? 0.29 : 0;
    const bike = bicycle(
      scene,
      0.59,
      0.01 + lift,
      -0.01,
      1,
      colors.frame,
      beat.chi_tiet === 'mep-lop-lech',
    );
    const origin = lockTransfer
      ? v(0.08, 0, 0.38)
      : inShop && wheelCheck
        ? v(0.31, 0, 0.56)
        : saddleActions.has(action)
          ? v(-0.39, 0, 0.41)
          : undefined;
    const indent = createActor && action === 'an-yen' ? softSeat(bike.saddle) : null;
    if (createActor && saddleActions.has(action)) {
      const leather = material('#a5673f', 0.83);
      leather.map = surfaces().tile.map;
      bike.saddle.material = bike.nose.material = leather;
      bike.saddle.scale.y = 0.35;
      bike.nose.scale.y = 0.37;
      const stitch = ring(bike.root, -0.42, 1.445, 0, 0.17, 0.004, colors.trim);
      stitch.rotation.x = Math.PI / 2;
      stitch.scale.y = 0.68;
    }
    const actor = group(scene);
    const an =
      character || createActor?.(actor, origin) || genericAn(actor, boxHand === 'blocks', origin);
    if (lockTransfer) {
      const wheel = v(1.105, 0.755, -0.105);
      const frame = v(0.706, 0.755, -0.105);
      const rack = material('#49758b', 0.42, 0.42);
      for (const x of [0.34, 1.76]) {
        tube(scene, v(x, 0.02, -0.2), v(x, 0.76, -0.2), 0.037, rack);
        box(scene, x, 0.02, -0.2, 0.2, 0.04, 0.23, colors.ink);
      }
      tube(scene, v(0.34, 0.76, -0.2), v(1.76, 0.76, -0.2), 0.037, rack);
      const lock = group(scene);
      const arc = group(lock);
      ring(arc, 0, 0.035, 0, 0.185, 0.023, colors.steel, Math.PI);
      for (const x of [-0.185, 0.185]) {
        tube(arc, v(x, 0.035, 0), v(x, -0.132, 0), 0.023, colors.steel);
        tube(lock, v(x, -0.15, 0), v(x, -0.085, 0), 0.035, colors.ink);
      }
      box(lock, 0, -0.149, 0, 0.456, 0.086, 0.106, colors.canvas);
      box(lock, 0, -0.149, 0.055, 0.095, 0.074, 0.01, colors.dark);
      ball(lock, 0, -0.149, 0.065, 0.03, colors.steel).scale.z = 0.26;
      box(lock, 0, -0.149, 0.074, 0.032, 0.008, 0.009, colors.ink);
      const key = action === 'mo-khoa-banh' ? makeKey(scene) : null;
      const hypothetical = action === 'minh-hoa-tach-banh';
      if (hypothetical) {
        scene.attach(bike.front);
        actor.visible = false;
      }
      return (t) => {
        animateSet(t);
        const ready = smooth(0.32, 2.05, t);
        const moves = action === 'doi-khoa-sang-khung';
        const attached = action === 'kiem-khoa-khung';
        const open = moves ? 1 - smooth(2.03, 2.55, t) : key ? smooth(1.25, 2.03, t) : 0;
        lock.position.copy(moves ? blend(wheel, frame, ready) : attached ? frame : wheel);
        const lift = moves ? Math.sin(Math.PI * ready) : 0;
        lock.position.y += lift * 0.25;
        lock.position.z += lift * 0.32;
        lock.rotation.y = 0.8 + lift * 0.36;
        arc.position.y = open * 0.16;
        arc.rotation.z = open * -0.16;
        if (hypothetical) {
          const separation = smooth(0.15, 1.25, t) - smooth(2.27, 2.95, t);
          bike.root.position.x = 0.59 - separation * 0.78;
          bike.root.position.y = 0.01 + separation * 0.13;
          camera.position.set(0.29, 1.34, 6.2 + separation * 1.36 - motion(t) * 0.11);
          camera.lookAt(0.56 - 0.36 * separation, 0.94, 0);
          return { bloom: 0.075 };
        }
        const release = attached || action === 'xem-khoa-banh' ? smooth(1.14, 2.1, t) : 0;
        if (attached && beat.may_quay === 'qua-vai') {
          lock.position.y += 0.015 * Math.sin(10 * t) * (1 - release);
        }
        const hand = lock.localToWorld(v(-0.29 - 0.25 * release, -0.14 + 0.18 * release, 0.08));
        const inspect = action === 'xem-khoa-banh' && beat.may_quay === 'qua-vai';
        if (inspect) {
          const travel = Math.PI * (1 - smooth(0.22, 1.76, t));
          hand.copy(
            lock.localToWorld(
              v(Math.cos(travel) * 0.19 - 0.085, 0.04 + Math.sin(travel) * 0.19, 0.09),
            ),
          );
          hand.x -= 0.43 * smooth(1.77, 2.6, t);
        }
        if (key) {
          const insert = smooth(0.15, 0.94, t);
          const turn = smooth(0.94, 1.49, t);
          key.position.copy(lock.localToWorld(v(0, -0.149, 0.405 - 0.163 * insert)));
          key.rotation.set(turn * 1.33, Math.PI / 2 + lock.rotation.y, 0, 'YXZ');
          key.scale.setScalar(0.76);
          hand.copy(key.position).add(v(-0.064, -0.072, 0.108));
        }
        if (beat.may_quay === 'can-mat') {
          an(
            t,
            0.32 + 0.48 * smooth(0.1, 1.04, t) - 0.63 * smooth(1.85, 2.8, t),
            smooth(0.18, 0.87, t) * (1 - smooth(1.78, 2.5, t)),
            null,
            attached ? 1 : 0,
          );
          cam(t, origin.clone().add(v(0, 1.64, 0)));
          return { bloom: 0.06 };
        }
        const reacts = action === 'xem-khoa-banh' ? 0.7 * smooth(0.76, 1.65, t) : 0;
        an(t, 0.36 + 0.55 * ready, reacts, hand, attached ? 0.85 : 0);
        const center = blend(wheel, frame, 0.5).add(v(0, 0.035, 0));
        if (beat.may_quay === 'qua-vai') {
          camera.position
            .copy(center)
            .add(v(-0.63 + (slide ? t * 0.18 : 0), 0.85, 1.86 - (forward ? t * 0.12 : 0)));
          camera.lookAt(center);
        } else if (beat.may_quay === 'can-xe') {
          camera.position
            .copy(center)
            .add(v(0.46 + (slide ? t * 0.14 : 0), 0.52, 1.82 - (forward ? t * 0.12 : 0)));
          camera.lookAt(center);
        } else if (beat.may_quay === 'tu-tren') {
          camera.position
            .copy(center)
            .add(v(-0.44 + (slide ? t * 0.15 : 0), 1.22 - (forward ? 0.1 * t : 0), 1.48));
          camera.lookAt(center);
        } else {
          cam(t);
          if (beat.may_quay === 'rong') {
            camera.position.set(
              0.32 - (slide ? t * 0.2 : 0),
              1.61,
              6.18 - (forward ? t * 0.29 : 0),
            );
            camera.lookAt(0.53, 1.09, 0);
          }
        }
        return { bloom: 0.08 };
      };
    }
    let shackle;
    if (lifted) {
      box(scene, 0.25, 0.047, -0.32, 0.66, 0.09, 0.85, colors.ink);
      tube(scene, v(0.25, 0.06, -0.42), v(0.25, 1.62, -0.42), 0.047, colors.roof);
      tube(scene, v(0.25, 1.58, -0.42), v(0.25, 1.58, -0.028), 0.04, colors.steel);
      box(scene, 0.25, 1.55, -0.016, 0.19, 0.092, 0.145, colors.lock);
    } else if (
      (!inShop && !saddleActions.has(action)) ||
      ['nham-thia', 'mo-khoa', 'khoa-xe'].includes(action)
    ) {
      tube(scene, v(0.1, 0.02, 0.15), v(0.1, 1.05, 0.15), 0.038, colors.roof);
      shackle = ring(scene, 0.14, 1.11, 0.23, 0.092, 0.018, colors.steel, Math.PI);
      box(scene, 0.14, 1.065, 0.23, 0.19, 0.14, 0.085, colors.lock);
      ball(scene, 0.17, 1.075, 0.281, 0.023, colors.ink).scale.set(0.65, 1, 0.13);
    }
    const prop =
      action === 'nham-thia'
        ? makeSpoon(scene)
        : ['mo-khoa', 'khoa-xe'].includes(action)
          ? makeKey(scene)
          : ['lau-yen', 'tham-khan'].includes(action)
            ? createActor
              ? foldedCloth(scene, 0.28, 0.22)
              : box(scene, 0, 0, 0, 0.2, 0.047, 0.16, colors.cuff)
            : null;
    const wheelCenter = v(1.42, 0.48 + lift, -0.01);
    const stopAngle = Math.PI * 0.45;
    const inspection = action === 'soi-vach-lop' ? group(scene) : null;
    const gauge = action === 'do-khe-vanh' ? group(scene, 1.18, 0.83, 0.12) : null;
    if (gauge) {
      box(gauge, 0, 0.095, 0, 0.035, 0.32, 0.04, colors.lock);
      for (let i = 0; i < 5; i++)
        box(gauge, 0.013, i * 0.046, 0.025, 0.04, 0.009, 0.013, colors.brass);
      const tip = mesh(
        gauge,
        new THREE.ConeGeometry(0.033, 0.08, 12),
        colors.brass,
        -0.049,
        0.197,
        0,
      );
      tip.rotation.z = Math.PI / 2;
    }
    let beam;
    let beamTarget;
    if (inspection) {
      tube(inspection, v(0, 0, 0), v(0, 0.3, 0), 0.053, colors.ink);
      tube(inspection, v(0, 0.22, 0), v(0, 0.32, 0), 0.077, colors.steel);
      ball(inspection, 0, 0.32, 0, 0.06, surfaces().bulb).scale.y = 0.19;
      beamTarget = group(scene);
      beam = new THREE.SpotLight('#fff1c7', 3.2, 1.75, 0.24, 0.56, 1.65);
      beam.target = beamTarget;
      scene.add(beam);
    }
    const animatedHand = wheelCheck || action === 'quay-ban-dap' || saddleActions.has(action);
    const damp = action === 'tham-khan' ? ball(prop, 0.058, 0.026, 0.033, 0.045, colors.bag) : null;
    if (damp && !createActor) {
      prop.material = material('#ffefbf', 0.86);
      prop.material.emissive.set('#362c1a');
      prop.material.map = surfaces().tile.map;
      for (const x of [-0.074, -0.06]) box(prop, x, 0.025, 0, 0.007, 0.002, 0.16, colors.border);
      box(prop, 0, 0.027, -0.034, 0.19, 0.006, 0.03, colors.cuff);
    }
    const droplets =
      saddleActions.has(action) && action !== 'kiem-yen-sau-lau'
        ? Array.from({ length: 6 }, (_, i) =>
            ball(
              scene,
              0.045 + i * 0.049,
              1.497,
              0.044 + (i % 3) * 0.014,
              0.012 + (i % 2) * 0.005,
              createActor ? material('#b3ebff', 0.13, 0.16) : colors.steel,
            ),
          )
        : [];
    const drop =
      action === 'giot-nuoc-tren-tay'
        ? ball(scene, 0, 0, 0, 0.03, material('#8bdfff', 0.1, 0.14))
        : null;
    return (t) => {
      animateSet(t);
      const p = smooth(0, 1.96, t),
        turn = smooth(1.87, 2.64, t);
      const wrist = animatedHand ? null : an(t, p, turn);
      let open = prior['o-khoa'] === 'mo' ? 1 : 0;
      if (action === 'mo-khoa' || action === 'khoa-xe')
        open = action === 'mo-khoa' ? turn : 1 - turn;
      if (shackle) {
        shackle.position.set(0.14 - 0.072 * open, 1.11 + 0.09 * open, 0.23);
        shackle.rotation.z = 0.48 * open;
      }
      if (prop && wrist) {
        prop.position.copy(wrist);
        prop.rotation.z = 0.22 - 0.22 * p + turn * 0.05;
      }
      if (wheelCheck) {
        const defect = wheelCenter.clone().add(v(-0.37, 0.21, 0.045));
        const coast = (1 - (1 - Math.min(1, t / 1.12)) ** 2) * 3.6;
        bike.front.rotation.z =
          action === 'kiem-banh'
            ? stopAngle - 4.95 * Math.max(0, t - 0.1)
            : action === 'do-khe-vanh'
              ? stopAngle - 5.9 - t * 2.65
              : action === 'doi-banh-dung'
                ? stopAngle + 3.6 - coast
                : stopAngle;
        if (inspection) {
          const aim = defect.clone().add(v(-0.13 * (1 - p), 0.14 * (1 - p), 0));
          const grip = defect.clone().add(v(-0.24, 0.36 - 0.12 * p, 0.4));
          const toward = aim.clone().sub(grip).normalize();
          an(t, p, turn, grip.clone().add(v(-0.049, -0.046, 0.047)));
          inspection.position.copy(grip);
          inspection.quaternion.setFromUnitVectors(v(0, 1, 0), toward);
          beamTarget.position.copy(aim);
          beam.position.copy(grip).addScaledVector(toward, 0.33);
        } else if (gauge) {
          an(t, p, turn, gauge.position.clone().add(v(-0.051, -0.012, 0.055)));
        } else {
          const contact = defect.clone().add(v(-0.17 + 0.15 * p, 0.14 - p * 0.1, 0.12));
          an(t, p, turn, contact);
        }
      } else if (action === 'quay-ban-dap') {
        bike.pedal.rotation.z = -t * 4;
        const grip = bike.pedal.localToWorld(v(0.12, -0.09, 0.14));
        an(t, p, turn, grip.add(v(-0.032, 0.052, 0.048)));
      } else if (animatedHand) {
        const wipe = action === 'lau-yen';
        const press = action === 'an-yen';
        const touch = smooth(0.05, 0.73, t);
        const liftHand = smooth(1.22, 2.21, t);
        const sweep = smooth(0.67, 2.37, t);
        const reacting = beat.may_quay === 'can-mat';
        const hand = v(
          wipe ? 0.07 + 0.25 * sweep : 0.105 - liftHand * 0.08,
          1.55 + 0.22 * (1 - touch) + (wipe ? 0.08 * smooth(2.42, 2.9, t) : 0.22 * liftHand),
          0.12 + (wipe ? 0 : 0.17 * liftHand),
        );
        if (press || damp) {
          const compression = smooth(0.12, 0.79, t) * (1 - smooth(1.84, 2.55, t));
          bike.saddle.position.y = 1.45 - 0.036 * compression;
          bike.saddle.scale.y = 0.35 - 0.09 * compression;
          bike.nose.position.y = 1.448 - 0.026 * compression;
          indent?.(compression);
          hand.set(0.14, 1.567 - 0.054 * compression + 0.115 * (1 - compression), 0.057);
          if (indent)
            hand.set(0.114, 1.571 - 0.071 * compression + 0.123 * (1 - compression), 0.077);
          if (damp) {
            damp.scale.set(smooth(0.84, 1.65, t) * 0.91, 0.11, smooth(0.84, 1.65, t) * 0.82);
            hand.z += 0.068;
          }
        }
        if (createActor && !press && !damp) {
          hand.x += 0.065;
          hand.y -= 0.05 * touch;
          hand.z -= 0.052;
        }
        if (reacting) {
          hand.copy(origin).add(v(0.42, 1.07 + 0.18 * Math.sin(t * 1.8), 0.11));
        }
        an(
          t,
          touch,
          action === 'kiem-yen-sau-lau' ? 0 : liftHand,
          hand,
          action === 'kiem-yen-sau-lau' ? 1 : 0,
        );
        if (damp && createActor) {
          prop.rotation.z = 0.17 * (1 - smooth(0.45, 1.1, t)) - 0.24 * smooth(1.88, 2.66, t);
          prop.rotation.x = 0.62 * smooth(1.84, 2.62, t);
        }
        if (prop)
          prop.position.copy(hand).add(damp ? v(0.07, -0.036, -0.105) : v(0.04, -0.04, -0.04));
        if (drop) {
          drop.visible = t > 0.75;
          drop.position.copy(hand).add(createActor ? v(0.045, 0.014, 0) : v(0.106, 0.032, 0));
          drop.scale.y = 1 + 0.24 * Math.sin(4 * t);
        }
        droplets.forEach((drop, i) => {
          drop.visible = !wipe || sweep < (i + 1) / 6;
          if (press) {
            const wet = smooth(0.75 + i * 0.09, 1.12 + i * 0.09, t);
            drop.visible = wet > 0;
            drop.scale.setScalar(wet);
            drop.position.z = 0.076 + (i % 3) * 0.012;
          }
          if (damp) drop.visible = t < 0.67 + i * 0.075;
        });
      }
      const focus = wheelCheck
        ? wheelCenter.clone().add(v(inspection ? -0.29 : -0.17, inspection ? 0.22 : 0.08, 0))
        : action === 'quay-ban-dap'
          ? v(0.36, 0.53 + lift, 0.08)
          : saddleActions.has(action)
            ? v(0.22, 1.58, 0.05)
            : v(0.23, 1.09, 0.15);
      if (action === 'tham-khan' && beat.may_quay === 'qua-vai') {
        camera.position.set(-0.41 + t * 0.09, 2.1, 1.46 - 0.08 * t);
        camera.lookAt(0.16, 1.58, 0.08);
      } else if (createActor && saddleActions.has(action) && beat.may_quay === 'trung') {
        camera.position.set(
          0.83 - t * (slide ? 0.24 : 0.05),
          1.91,
          3.25 - (forward ? 0.25 * t : 0.08 * t),
        );
        camera.lookAt(-0.06, 1.38, 0.12);
      } else if (saddleActions.has(action) && beat.may_quay === 'can-xe') {
        camera.position.set(0.8 - (slide ? 0.12 * t : 0), 1.91, 1.28 - (forward ? t * 0.09 : 0));
        camera.lookAt(drop ? 0.15 : 0.22, drop ? 1.61 + 0.14 * smooth(1.15, 2.12, t) : 1.56, 0.095);
        if (createActor && !drop) camera.lookAt(0.16, 1.56, 0.09);
        if (drop && createActor) {
          const liftHand = smooth(1.22, 2.21, t);
          camera.position.x -= 0.23 + 0.29 * liftHand;
          camera.position.z -= 0.32 * liftHand;
          camera.lookAt(0.15 - 0.07 * liftHand, 1.56 + 0.21 * liftHand, 0.095 + 0.16 * liftHand);
        }
      } else
        cam(
          t,
          beat.may_quay === 'can-mat'
            ? (origin || v(-0.94, 0, 0.28)).clone().add(v(0, 1.64, 0))
            : ['can-xe', 'tu-tren', 'qua-vai'].includes(beat.may_quay)
              ? focus
              : null,
        );
      return { bloom: 0.1, exposure: 1 };
    };
  }
  const { tab } = benchAndBag(scene);
  const key = makeKey(scene);
  if (action === 'roi-chia') {
    const hold = reach(scene, -1, boxHand),
      g = glove(scene);
    return (t) => {
      animateSet(t + 3);
      const lift = smooth(0.04, 1.36, t),
        fall = smooth(1.19, 2.45, t);
      g.position.set(-0.31 - lift * 0.13, 1.2 + lift * 0.53, 0.12 + lift * 0.2);
      g.rotation.z = 0.17 + lift * 0.19;
      hold(g.position.clone().add(v(-0.13, -0.1, 0.08)));
      key.position.copy(
        blend(g.position.clone().add(v(0.2, -0.02, 0.085)), v(0.43, 0.735, 0.24), fall),
      );
      key.rotation.set((fall * Math.PI) / 2, fall * 0.51, -0.18 - fall * 0.65);
      if (beat.may_quay === 'can-tui') {
        camera.position.set(
          0.19 - (beat.chuyen_may === 'truot-ngang' ? motion(t) * 0.22 : 0),
          2.04,
          3.6 - motion(t) * 0.14,
        );
        camera.lookAt(0.03, 1.22, 0.06);
      } else cam(t, v(0.03, 1.22, 0.06));
      return { bloom: 0.1 };
    };
  }
  const hold = createActor ? createActor(group(scene), v(0.8, 0, 0.66)) : reach(scene, 1, boxHand);
  const cloth = ['cat-khan', 'lay-khan'].includes(action)
    ? createActor
      ? foldedCloth(scene, 0.31, 0.21)
      : box(scene, 0, 0, 0, 0.28, 0.08, 0.21, colors.cuff)
    : null;
  if (cloth && createActor) {
    ball(cloth, -0.083, 0.016, 0.06, 0.038, colors.bag).scale.set(1.3, 0.16, 0.95);
  }
  return (t) => {
    animateSet(t + 6);
    const put = smooth(0.2, 1.4, t),
      zip = smooth(1.44, 2.28, t),
      away = smooth(2.28, 2.65, t);
    const start = v(0.43, 0.735, 0.24);
    const pocket = v(-0.46, 1.04, 0.285);
    const inverse = action === 'lay-chia';
    const point = inverse ? blend(pocket, v(0.08, 1.43, 0.58), zip) : blend(start, pocket, put);
    if (cloth) {
      const take = action === 'lay-khan' ? 1 - (createActor ? smooth(0.46, 2.13, t) : put) : put;
      const startCloth = v(0.23, 1.46, 0.32);
      cloth.position.copy(blend(startCloth, v(-0.14, 1.26, -0.09), take));
      cloth.position.y += 0.16 * Math.sin(take * Math.PI);
      cloth.rotation.z = -0.27 * (1 - take);
      if (createActor) cloth.rotation.x = 0.66 * (1 - take);
      cloth.visible = take < 0.98;
    }
    key.position.copy(point);
    key.rotation.set(
      ((1 - put) * Math.PI) / 2,
      0.51 * (1 - put),
      inverse ? -0.58 : -0.83 + 0.6 * put,
    );
    key.visible = !cloth && (inverse ? zip > 0.08 : put < 0.98);
    tab.position.x = -0.3 + (inverse ? 1 - put : zip) * 0.69;
    const hand = cloth
      ? cloth.position.clone().add(createActor ? v(0.11, 0.066, 0.14) : v(0.08, 0.05, 0.11))
      : inverse && t < 1.44
        ? tab.getWorldPosition(v(0, 0, 0)).add(v(0.04, -0.034, 0.12))
        : inverse || t < 1.44
          ? point.clone().add(inverse ? v(0.025, 0.039, 0.065) : v(0.07, 0.035, 0.105))
          : tab.getWorldPosition(v(0, 0, 0)).add(v(0.04 + away * 0.46, -0.034, 0.12 + away * 0.17));
    if (createActor) hold(t, put, 0, hand);
    else hold(hand);
    if (inverse) {
      key.rotation.z = 1.08 + 0.26 * zip;
      key.rotation.y = -0.3;
    }
    if (beat.may_quay === 'can-tui') {
      camera.position.set(
        0.35 - motion(t) * (beat.chuyen_may === 'truot-ngang' ? 0.21 : 0.025),
        1.84,
        2.78 - motion(t) * 0.19,
      );
      camera.lookAt(-0.035, 1.13 + (inverse ? zip * 0.18 : cloth ? 0.18 : 0), 0.12);
    } else cam(t, v(-0.035, 1.13, 0.12));
    return { bloom: 0.11 };
  };
}
