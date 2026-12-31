import { icon } from './clip-scenes.mjs';

function text(ctx, value, x, y, size, color, width = 470) {
  ctx.font = '800 ' + size + 'px ClipPoppins';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, width);
}
function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function line(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}
function paper(ctx, x, y, w, h, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = '#31241a60';
  ctx.shadowBlur = 19;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2 - 13, -h / 2 + 5);
  ctx.lineTo(w / 2, h / 2 - 3);
  ctx.lineTo(-w / 2 + 7, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function collage(ctx, scene, p, index) {
  ctx.fillStyle = '#e0d8c8';
  ctx.fillRect(0, 0, 540, 960);
  for (let x = 0; x < 540; x += 14)
    for (let y = 0; y < 960; y += 18) dot(ctx, x + (y % 5), y, 0.55, '#ac9a7a55');
  const cut = Math.floor(p * 12) / 12;
  paper(ctx, 212, 441, 306, 444, -0.19 + cut * 0.08, '#f8f3e2');
  paper(ctx, 392, 548, 188, 290, 0.16 - cut * 0.055, '#fdfaf3');
  for (let i = 0; i < 28; i++)
    line(
      ctx,
      [
        [85, 258 + i * 13],
        [390, 258 + i * 13],
      ],
      '#a7b5a045',
      0.9,
    );
  ctx.save();
  ctx.translate(210, 432);
  ctx.rotate(-0.1 + cut * 0.09);
  icon(ctx, scene.vat_the, 0, 0, 220 + 21 * cut, '#24201d', cut);
  ctx.restore();
  const second = scene.vat_the_phu !== scene.vat_the;
  icon(ctx, second ? scene.vat_the_phu : 'check', 388, 570, 105, '#625848', cut);
  line(
    ctx,
    [
      [102, 652],
      [188, 615],
      [242, 640],
      [308, 583],
      [390, 581],
    ].slice(0, Math.min(5, 2 + Math.ceil(cut * 4))),
    '#ba3230',
    7,
  );
  dot(ctx, 102, 652, 9, '#9b2d28');
  ctx.fillStyle = index % 2 ? '#efca62' : '#f4d652';
  ctx.fillRect(67, 138, 406, 49);
  text(ctx, scene.nhan, 270, 162, 32, '#22201b', 390);
}

function vector(ctx, scene, p, i) {
  const sky = ctx.createLinearGradient(0, 0, 0, 960);
  sky.addColorStop(0, '#101033');
  sky.addColorStop(1, '#302759');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 540, 960);
  for (let j = 0; j < 63; j++) {
    const x = (97 * j + 38 * i) % 540,
      y = (149 * j + 193) % 960;
    dot(
      ctx,
      x,
      y,
      1.1 + (j % 3) * 0.34,
      `rgba(189,203,255,${0.25 + 0.16 * Math.sin(p * 5 + j) ** 2})`,
    );
  }
  const hues = [
    ['#ffca72', '#f78060'],
    ['#a9b9ff', '#7674ed'],
    ['#9af1c0', '#48beae'],
  ][i % 3];
  const mid = 196 + Math.sin(p * 2.4) * 22;
  line(
    ctx,
    [
      [73, 606],
      [177, 634],
      [331, 609],
      [474, 506],
    ],
    '#6b6bad',
    2,
  );
  dot(ctx, mid, 477, 158, '#665b954a');
  dot(ctx, mid, 477, 129, hues[0]);
  dot(ctx, mid + 26, 484, 99, hues[1]);
  icon(ctx, scene.vat_the, mid, 477, 143, '#231c4c', p);
  dot(ctx, 399, 600 - p * 30, 65, '#b1d1ff');
  icon(ctx, scene.vat_the_phu, 399, 600 - p * 30, 69, '#272956', p);
  text(ctx, scene.nhan, 270, 177, 38, '#fff5df');
  if (scene.so_lieu) text(ctx, scene.so_lieu, 270, 742, 31, '#c2deff');
}

function assemblyPart(ctx, kind, i) {
  const tint = ['#65b49e', '#f3be7f', '#c3d9e3'][i];
  ctx.strokeStyle = tint;
  ctx.fillStyle = tint;
  if (['bike', 'tire'].includes(kind)) {
    const radius = [72, 60, 24][i];
    ctx.lineWidth = i === 0 ? 17 : 8;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    if (i === 0) {
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8;
        line(
          ctx,
          [
            [63 * Math.cos(a), 63 * Math.sin(a)],
            [78 * Math.cos(a + 0.055), 78 * Math.sin(a + 0.055)],
          ],
          '#32786f',
          3,
        );
      }
    } else if (i === 1) {
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5;
        line(
          ctx,
          [
            [0, 0],
            [radius * Math.cos(a), radius * Math.sin(a)],
          ],
          tint,
          4,
        );
      }
    } else {
      ctx.fillRect(-56, -6, 112, 12);
      dot(ctx, 0, 0, 14, '#bce7c9');
    }
    return;
  }
  if (kind === 'phone' || kind === 'watch') {
    ctx.beginPath();
    ctx.roundRect(-56, -79, 112, 158, i === 1 ? 12 : 20);
    ctx.lineWidth = i === 1 ? 5 : 9;
    ctx.stroke();
    if (i === 1) {
      ctx.fillRect(-28, -31, 55, 61);
      for (let j = 0; j < 7; j++)
        line(
          ctx,
          [
            [-40, -38 + j * 12],
            [24, -38 + j * 12],
            [40, -50 + j * 12],
          ],
          '#679d89',
          2,
        );
    } else if (i === 2) {
      dot(ctx, -31, -54, 9, tint);
      dot(ctx, -7, -54, 9, tint);
    } else
      line(
        ctx,
        [
          [-35, 61],
          [27, -61],
        ],
        '#a6dccc',
        3,
      );
    return;
  }
  if (i === 0) icon(ctx, kind, 0, 0, 155, tint, 0.2);
  else if (i === 1) {
    ctx.beginPath();
    ctx.roundRect(-63, -38, 126, 76, 18);
    ctx.lineWidth = 6;
    ctx.stroke();
    for (const x of [-42, 42]) dot(ctx, x, 0, 8, tint);
  } else
    for (const x of [-38, 38]) {
      ctx.fillRect(x - 17, -7, 34, 14);
      dot(ctx, x, 0, 11, '#76bbba');
    }
}

function teardown(ctx, scene, p) {
  const dark = ctx.createLinearGradient(0, 0, 540, 960);
  dark.addColorStop(0, '#1d3d4d');
  dark.addColorStop(0.48, '#172a39');
  dark.addColorStop(1, '#080f19');
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, 540, 960);
  for (let x = 20; x < 540; x += 24)
    for (let y = 260; y < 734; y += 24) dot(ctx, x, y, 0.8, '#98c1c750');
  const part = scene.vat_the;
  const labels = ['bike', 'tire'].includes(part)
    ? ['Lốp', 'Vành và nan', 'Moay-ơ']
    : ['phone', 'watch'].includes(part)
      ? ['Mặt trước', 'Mạch', 'Vỏ sau']
      : ['Vật thể', 'Thân', 'Chi tiết'];
  const open = Math.min(1, p * 1.65);
  for (let i = 0; i < 3; i++) {
    const x = 222 + (i - 1) * open * 39,
      y = 482 + (i - 1) * open * 155;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.6 + i * 0.16);
    ctx.rotate(-0.13 + i * 0.13);
    ctx.shadowColor = '#000b';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 13;
    assemblyPart(ctx, part, i);
    ctx.restore();
    if (open > 0.45) {
      line(
        ctx,
        [
          [x + 76, y - 7],
          [x + 126, y - 29],
          [474, y - 29],
        ],
        '#89abbd',
        2,
      );
      text(ctx, labels[i], 416, y - 46, 18, '#eef3eb', 124);
    }
  }
  text(ctx, scene.nhan, 270, 178, 37, '#fff5e1');
  if (scene.so_lieu) text(ctx, scene.so_lieu, 270, 729, 31, '#f8cd91');
}

const painters = { vox: collage, kurzgesagt: vector, breakdown: teardown };
export function createEditorialPainter(plan) {
  const paint = painters[plan.skill];
  if (!paint) throw new Error('Skill không có bộ dựng đồ họa: ' + plan.skill);
  return (ctx, index, p) => paint(ctx, plan.canh[index], p, index);
}
