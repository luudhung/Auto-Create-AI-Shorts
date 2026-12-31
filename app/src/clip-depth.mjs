import * as THREE from './three.module.js';

export function createDepth(icon, palette, width) {
  const light = palette[3],
    accent = palette[2],
    dark = palette[0];
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(Math.round(width * 0.7), Math.round(width * 0.7));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0.5, 5.4);
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-3, 4, 5);
  const rim = new THREE.DirectionalLight(0xbbdfff, 3.0);
  rim.position.set(2, 3, -4);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0xeeeeff, 1.8));
  const rig = new THREE.Group();
  scene.add(rig);
  const material = (color, metalness = 0.2) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness: 0.36 });
  const objects = new Map();

  function object(kind) {
    if (objects.has(kind)) return objects.get(kind);
    const group = new THREE.Group();
    const add = (geometry, color, x, y, z = 0) => {
      const mesh = new THREE.Mesh(geometry, material(color));
      mesh.position.set(x, y, z);
      group.add(mesh);
      return mesh;
    };
    const rod = (from, to, radius, color) => {
      const a = new THREE.Vector3(...from),
        b = new THREE.Vector3(...to);
      const part = add(
        new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 20),
        color,
        0,
        0,
      );
      part.position.copy(a).lerp(b, 0.5);
      part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    };
    if (kind === 'tire') {
      const tire = add(new THREE.TorusGeometry(0.84, 0.135, 24, 96), dark, 0, 0);
      add(new THREE.TorusGeometry(0.685, 0.03, 16, 96), accent, 0, 0);
      for (let i = 0; i < 44; i++) {
        const a = (i * Math.PI) / 22;
        const tread = new THREE.Mesh(
          new THREE.BoxGeometry(0.064, 0.026, 0.14),
          material('#273a46'),
        );
        tread.position.set(0.97 * Math.cos(a), 0.97 * Math.sin(a), 0);
        tread.rotation.z = a + Math.PI / 2;
        tread.rotation.x = i % 2 ? 0.3 : -0.3;
        tire.add(tread);
      }
      group.userData.wheels = [tire];
    } else if (kind === 'bike') {
      const wheels = [];
      for (const x of [-0.76, 0.76]) {
        const wheel = add(new THREE.TorusGeometry(0.47, 0.048, 18, 80), dark, x, -0.27);
        add(new THREE.TorusGeometry(0.415, 0.018, 12, 64), light, x, -0.27);
        for (let k = 0; k < 6; k++) {
          const spoke = new THREE.Mesh(
            new THREE.CylinderGeometry(0.008, 0.008, 0.85, 8),
            material(light),
          );
          spoke.rotation.z = (k * Math.PI) / 6;
          wheel.add(spoke);
        }
        wheels.push(wheel);
      }
      group.userData.wheels = wheels;
      const back = [-0.76, -0.27, 0],
        seat = [-0.38, 0.44, 0],
        pedal = [0.07, -0.27, 0],
        fork = [0.54, 0.42, 0],
        front = [0.76, -0.27, 0];
      for (const [a, b] of [
        [back, seat],
        [seat, pedal],
        [pedal, back],
        [seat, fork],
        [fork, pedal],
        [fork, front],
      ])
        rod(a, b, 0.045, accent);
      rod(seat, [-0.45, 0.69, 0], 0.035, light);
      rod([-0.62, 0.69, 0], [-0.25, 0.69, 0], 0.06, dark);
      rod(fork, [0.45, 0.77, 0], 0.035, light);
      rod([0.45, 0.77, 0], [0.73, 0.77, 0], 0.035, dark);
      rod([0.73, 0.77, -0.2], [0.73, 0.77, 0.2], 0.035, dark);
      add(new THREE.TorusGeometry(0.14, 0.03, 12, 48), light, 0.07, -0.27, 0.05);
    } else if (kind === 'phone' || kind === 'watch') {
      const watch = kind === 'watch';
      const h = watch ? 1.15 : 2.1;
      if (watch) add(new THREE.BoxGeometry(0.6, 2.3, 0.13), accent, 0, 0);
      add(new THREE.BoxGeometry(1.12, h, 0.21), dark, 0, 0);
      add(new THREE.BoxGeometry(1.02, h - 0.12, 0.04), accent, 0, 0, 0.12);
      if (watch) {
        const dial = add(new THREE.TorusGeometry(0.4, 0.026, 12, 64), light, 0, 0, 0.16);
        rod([0, 0, 0.17], [0, 0.27, 0.17], 0.025, dark);
        rod([0, 0, 0.17], [0.23, -0.08, 0.17], 0.025, dark);
        dial.rotation.z = 0.5;
      } else {
        rod([-0.33, -0.33, 0.16], [-0.1, 0.05, 0.16], 0.03, dark);
        rod([-0.1, 0.05, 0.16], [0.1, -0.1, 0.16], 0.03, dark);
        rod([0.1, -0.1, 0.16], [0.34, 0.31, 0.16], 0.03, dark);
        add(new THREE.SphereGeometry(0.06, 20, 20), light, 0, -0.84, 0.16);
      }
    } else {
      const face = document.createElement('canvas');
      face.width = face.height = 640;
      const ctx = face.getContext('2d');
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 640, 640);
      icon(ctx, kind, 320, 320, 385, dark, 0);
      const texture = new THREE.CanvasTexture(face);
      texture.colorSpace = THREE.SRGBColorSpace;
      const base = add(new THREE.CylinderGeometry(1, 1, 0.24, 72), accent, 0, 0);
      base.rotation.x = Math.PI / 2;
      const disk = new THREE.Mesh(
        new THREE.CircleGeometry(0.97, 72),
        new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 }),
      );
      disk.position.z = 0.124;
      group.add(disk);
      add(new THREE.TorusGeometry(0.982, 0.035, 16, 72), light, 0, 0, 0.12);
    }
    objects.set(kind, group);
    return group;
  }
  return (ctx, kind, x, y, size, t) => {
    const shape = object(kind);
    if (rig.children[0] !== shape) {
      rig.clear();
      rig.add(shape);
    }
    for (const wheel of shape.userData.wheels || []) wheel.rotation.z = -t * 3;
    rig.rotation.y = 0.55 * Math.sin(t * 1.4 - 0.65);
    rig.rotation.x = 0.13 * Math.sin(t * 1.1);
    camera.position.z = 5.4 - 0.22 * Math.sin(t * 0.85);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, x - size / 2, y - size / 2, size, size);
  };
}
