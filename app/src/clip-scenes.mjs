// Canvas scene layout for the original Stick Figure rig and compositor.
// Copied into each local render project and loaded as a browser module.
const colors = {
  ocean: ['#10263a', '#226d87', '#8ef1de', '#e5fbff'],
  lime: ['#172e25', '#446b37', '#d9f28f', '#f7ffed'],
  coral: ['#392132', '#9e4d53', '#ffba97', '#fff2e9'],
  plum: ['#242040', '#5e4b8c', '#e8bbe9', '#faf0ff'],
  sand: ['#362a23', '#8d6245', '#ffd498', '#fff7e7'],
};

const stroke = (ctx, points) => {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
};
const ring = (ctx, x, y, radius) => {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
};
export function icon(ctx, kind, x, y, size, color, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 220, size / 220);
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const line = (...points) => stroke(ctx, points);
  const circle = (a, b, radius) => ring(ctx, a, b, radius);
  const box = (a, b, width, height, radius) => {
    ctx.beginPath();
    ctx.roundRect(a, b, width, height, radius);
    ctx.stroke();
  };
  switch (kind) {
    case 'tire':
      circle(0, 0, 91);
      circle(0, 0, 70);
      circle(0, 0, 13);
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5 + phase * 1.4;
        line(
          [Math.cos(angle) * 14, Math.sin(angle) * 14],
          [Math.cos(angle) * 67, Math.sin(angle) * 67],
        );
      }
      break;
    case 'gauge':
      circle(0, 0, 88);
      for (let i = 0; i < 11; i++) {
        const angle = ((i / 10) * 1.5 + 0.75) * Math.PI;
        line(
          [Math.cos(angle) * 62, Math.sin(angle) * 62],
          [Math.cos(angle) * 74, Math.sin(angle) * 74],
        );
      }
      line([0, 0], [44, -34]);
      circle(0, 0, 6);
      break;
    case 'bike':
      circle(-71, 45, 48);
      circle(72, 45, 48);
      line([-71, 45], [-41, -24], [19, 45], [-71, 45]);
      line([-41, -24], [42, -24], [19, 45], [72, 45], [42, -24], [29, -62], [72, -62]);
      line([-41, -24], [-53, -55], [-75, -55], [-24, -55]);
      for (const pos of [-71, 72]) {
        ctx.save();
        ctx.translate(pos, 45);
        ctx.rotate(phase * 3);
        line([0, -45], [0, 45]);
        line([-45, 0], [45, 0]);
        ctx.restore();
      }
      break;
    case 'run':
      circle(33, -77, 20);
      line([26, -46], [-16, 7], [37, 34], [26, 85]);
      line([-16, 7], [-58, 49], [-102, 63]);
      line([20, -36], [61, -16], [92, -51]);
      line([11, -28], [-30, -39], [-62, -12]);
      break;
    case 'phone':
      box(-55, -96, 110, 192, 17);
      line([-17, 72], [17, 72]);
      line([-32, 35], [-8, 12], [14, 26], [34, -24]);
      break;
    case 'watch':
      box(-35, -106, 70, 212, 19);
      box(-63, -62, 126, 124, 28);
      line([0, -37], [0, 0], [29, 18]);
      circle(0, 0, 4);
      break;
    case 'sun':
      circle(0, 0, 47);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + phase * 0.12;
        line([Math.cos(a) * 70, Math.sin(a) * 70], [Math.cos(a) * 99, Math.sin(a) * 99]);
      }
      break;
    case 'water':
      ctx.beginPath();
      ctx.moveTo(0, -100);
      ctx.bezierCurveTo(-13, -65, -72, -17, -72, 29);
      ctx.bezierCurveTo(-72, 121, 72, 121, 72, 29);
      ctx.bezierCurveTo(72, -17, 13, -65, 0, -100);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 31, 40, 0.48, 1.47);
      ctx.stroke();
      break;
    case 'route':
      line([-86, 82], [-34, 53], [-61, 9], [24, 4], [15, -36], [65, -65]);
      circle(-86, 82, 13);
      circle(65, -65, 19);
      break;
    case 'clock':
      circle(0, 0, 87);
      line([0, -52], [0, 0], [43, 20]);
      break;
    case 'check':
      circle(0, 0, 88);
      line([-44, 4], [-9, 40], [51, -34]);
      break;
    case 'warning':
      line([0, -96], [92, 67], [-92, 67], [0, -96]);
      line([0, -40], [0, 13]);
      circle(0, 40, 4);
      break;
    case 'comparison':
      line([-86, -43], [81, -43], [59, -66]);
      line([81, 43], [-86, 43], [-62, 67]);
      break;
    case 'number':
      line([-26, -87], [-49, 87]);
      line([49, -87], [26, 87]);
      line([-84, -27], [85, -27]);
      line([-84, 27], [85, 27]);
      break;
    case 'tool':
      line(
        [-69, 76],
        [28, -20],
        [14, -55],
        [47, -88],
        [69, -66],
        [44, -42],
        [63, -22],
        [90, -49],
        [83, -13],
        [52, 15],
        [22, 10],
        [-51, 91],
        [-69, 76],
      );
      break;
    case 'group':
      circle(0, -46, 34);
      circle(-75, -30, 22);
      circle(75, -30, 22);
      ctx.beginPath();
      ctx.arc(0, 69, 65, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-75, 48, 38, Math.PI, 4.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(75, 48, 38, 4.7, 0);
      ctx.stroke();
      break;
    case 'person':
      circle(0, -55, 33);
      line([0, -21], [0, 25], [-34, 76]);
      line([0, 25], [33, 76]);
      line([-51, 2], [0, -11], [51, 2]);
      break;
    default:
      circle(0, 0, 88);
      circle(0, 0, 55);
      circle(0, 0, 20);
  }
  ctx.restore();
}

function wrap(ctx, value, width, size, gap, centerY, color) {
  ctx.font = '800 ' + size + 'px ClipPoppins, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rows = [];
  let row = '';
  for (const word of value.split(/\s+/)) {
    const next = (row + ' ' + word).trim();
    if (row && ctx.measureText(next).width > width) {
      rows.push(row);
      row = word;
    } else {
      row = next;
    }
  }
  if (row) rows.push(row);
  rows.forEach((line, i) =>
    ctx.fillText(line, 540, centerY + (i - (rows.length - 1) / 2) * gap, width),
  );
}

function background(ctx, palette, phase, index) {
  const [dark, middle, accent] = palette;
  const g = ctx.createLinearGradient(0, 0, 1080, 1920);
  g.addColorStop(0, dark);
  g.addColorStop(0.55, middle);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  for (let y = 80; y < 1920; y += 76) {
    stroke(ctx, [
      [0, y],
      [1080, y + (index % 2 ? 100 : -100)],
    ]);
  }
  ctx.translate(index % 2 ? 920 : 160, 770 + Math.sin(phase * 1.5) * 30);
  for (let radius = 200; radius <= 390; radius += 65) ring(ctx, 0, 0, radius);
  ctx.restore();
}

function billboard(ctx, x, y, radius, phase, kind, fill, ink) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  icon(ctx, kind, x, y, radius * 1.22, ink, phase);
}

function paintScene(ctx, scene, palette, index, time, style, depth) {
  const [dark, , accent, light] = palette;
  const bob = Math.sin(time * 2.6) * 14;
  background(ctx, palette, time, index);
  const intro = Math.min(1, time * 4);
  ctx.save();
  ctx.globalAlpha = 0.5 + intro * 0.5;
  if (!style) wrap(ctx, scene.nhan, 830, 78, 87, 390 + (1 - intro) * 36, light);
  ctx.restore();
  if (style?.vi_tri === 'giua') ctx.translate(0, 320);
  if (style?.vi_tri === 'tren') ctx.translate(0, 140);
  if (depth) {
    const size = style.vi_tri === 'giua' ? 520 : 690;
    const center = index % 2 ? 435 : 645;
    depth(ctx, scene.vat_the, center, 835 + bob, size, time);
    if (scene.vat_the_phu !== scene.vat_the)
      billboard(
        ctx,
        1080 - center + (index % 2 ? 135 : -135),
        1060,
        84,
        time,
        scene.vat_the_phu,
        light,
        dark,
      );
    if (scene.so_lieu) wrap(ctx, scene.so_lieu, 760, 58, 65, 1210, light);
    return;
  }
  if (scene.vat_the === 'comparison') {
    billboard(ctx, 300, 850, 168, time, scene.vat_the_phu, light, dark);
    billboard(ctx, 780, 850, 168, time, scene.so_lieu ? 'number' : 'check', accent, dark);
    icon(ctx, 'comparison', 540, 850, 106, light, time);
  } else {
    const x = index % 2 ? 410 : 660;
    billboard(ctx, x, 835 + bob, 238, time, scene.vat_the, accent, dark);
    if (scene.vat_the_phu !== scene.vat_the)
      billboard(ctx, 1080 - x, 1070 - bob, 78, time, scene.vat_the_phu, light, dark);
    const running = scene.vat_the === 'run';
    const pace = Math.sin(time * (running ? 10 : 2));
    drawStick(ctx, {
      x: index % 2 ? 815 : 265,
      y: 1250,
      s: 315,
      flip: index % 2 ? -1 : 1,
      hat: 'none',
      belt: false,
      cols: [light, light],
      bob: pace * 0.035,
      lean: running ? 0.23 : -0.06,
      legs: running ? { L: [pace * 0.8, -0.4], R: [-pace * 0.8, -0.4] } : undefined,
      arms: { L: [0.42 + pace * 0.2, -0.22], R: [1.32 - pace * 0.22, 0.64] },
      face: { smile: true },
    });
  }
  if (scene.so_lieu) wrap(ctx, scene.so_lieu, 760, 62, 67, 1210, light);
}

export function installScenes(plan, cues, duration, depth) {
  const palette = paletteFor(plan);
  const shots = window.CLIP_SHOTS;
  for (const [i, scene] of plan.canh.entries()) {
    const start = i === 0 ? 0 : (cues[i - 1].e + cues[i].s) / 2;
    const end = i === cues.length - 1 ? duration : (cues[i].e + cues[i + 1].s) / 2;
    shots.push({
      start,
      end,
      tr: 'cut',
      draw: (ctx, time) => paintScene(ctx, scene, palette, i, time, plan.phong_cach, depth),
    });
  }
  window.drawClipCover = () => {
    const canvas = document.querySelector('#c');
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / 1080, 0, 0, canvas.height / 1920, 0, 0);
    const [dark, , accent, light] = palette;
    background(ctx, palette, 0, 0);
    if (depth) depth(ctx, plan.anh_bia.vat_the, 540, 1120, 780, 0.2);
    else billboard(ctx, 540, 1120, 270, 1, plan.anh_bia.vat_the, accent, dark);
    wrap(ctx, plan.anh_bia.chu, 860, 109, 134, 560, plan.phong_cach?.mau_chu || light);
  };
}

export function installStudioScenes(plan, spans, depth) {
  window.CLIP_SHOTS = [];
  const cues = spans.map(({ start, end }) => ({ s: start, e: end }));
  installScenes(plan, cues, spans.at(-1).end, depth);
  return window.CLIP_SHOTS;
}

export function paletteFor(plan) {
  const palette = colors[plan.bang_mau];
  const style = plan.phong_cach;
  return style ? [style.mau_nen, palette[1], style.mau_nhan, style.mau_chu] : palette;
}
