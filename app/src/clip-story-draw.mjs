const ink = '#182c38';
const skin = '#d99468';
const yellow = '#ffca4c';
const teal = '#27776c';
const metal = '#aebec2';
const cloth = '#ec9870';
const ease = (t) => {
  const p = Math.min(1, Math.max(0, t));
  return p * p * (3 - 2 * p);
};
const mix = (a, b, t) => a + (b - a) * t;

function line(c, pts, color, width = 4) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

function poly(c, pts, color) {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

function oval(c, x, y, w, h, color, stroke = '', width = 2) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  if (color) {
    c.fillStyle = color;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}

function box(c, x, y, w, h, r, color, stroke = '', width = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}

function fade(c, top, bottom) {
  const grad = c.createLinearGradient(0, 0, 0, 960);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  return grad;
}

function wheel(c, x, y, r, time, bead = false) {
  oval(c, x, y, r, r, '#36586a16', ink, 7);
  oval(c, x, y, r - 5, r - 5, '', '#a9c0c5', 2);
  if (bead) {
    const pts = [];
    for (let i = 0; i <= 72; i++) {
      const phase = (i * Math.PI) / 36;
      const a = phase + time;
      const edge = r - 1.5 - 4.1 * Math.max(0, Math.cos(phase)) ** 10;
      pts.push([x + edge * Math.cos(a), y + edge * Math.sin(a)]);
    }
    line(c, pts, '#ffab63', 1.9);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + time;
    line(
      c,
      [
        [x, y],
        [x + (r - 6) * Math.cos(a), y + (r - 6) * Math.sin(a)],
      ],
      '#91a7ac',
      1.2,
    );
  }
  oval(c, x, y, 4, 4, ink);
  oval(
    c,
    x + Math.cos(time - 1.5) * (r - 12),
    y + Math.sin(time - 1.5) * (r - 12),
    3,
    5,
    '#e49f5e',
  );
}

function bike(c, x, y, scale, t, pedal = 0, color = yellow, bead = false) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const rear = [0, 0],
    front = [144, 0],
    crank = [52, 1],
    seat = [40, -78],
    head = [112, -70];
  wheel(c, ...rear, 43, 0);
  wheel(c, ...front, 43, t, bead);
  line(c, [rear, [61, 10], crank, rear], '#3d4e58', 3);
  line(c, [rear, seat, head, crank, rear], ink, 10);
  line(c, [rear, seat, head, crank, rear], color, 6);
  line(c, [seat, crank], color, 6);
  line(c, [front, head, [106, -92], [119, -95], [128, -91]], ink, 6);
  line(c, [front, head], color, 3);
  line(c, [seat, [35, -95]], ink, 5);
  box(c, 22, -100, 38, 9, 4, '#263543', ink);
  oval(c, ...crank, 12, 12, '#c2cdcc', ink, 3);
  const px = crank[0] + Math.cos(pedal - 0.8) * 23;
  const py = crank[1] + Math.sin(pedal - 0.8) * 23;
  line(c, [crank, [px, py]], ink, 4);
  line(
    c,
    [
      [px - 8, py],
      [px + 8, py],
    ],
    '#213746',
    6,
  );
  c.restore();
}

function parking(c, t, wet) {
  c.fillStyle = fade(c, wet ? '#c3d5d4' : '#f1dbb5', '#638181');
  c.fillRect(-300, -250, 1200, 1460);
  poly(
    c,
    [
      [-50, 315],
      [540, 268],
      [640, 500],
      [-50, 510],
    ],
    wet ? '#adc9c5' : '#d4bb95',
  );
  poly(
    c,
    [
      [-50, 491],
      [565, 453],
      [730, 1150],
      [-110, 1160],
    ],
    wet ? '#6f898b' : '#9a9180',
  );
  for (let i = 0; i < 7; i++) {
    const x = i * 94 - 20;
    box(c, x, 350 - i * 4, 60, 73, 2, '#617e82');
    box(c, x + 3, 353 - i * 4, 54, 67, 1, '#8eadaa');
    line(
      c,
      [
        [x + 28, 353 - i * 4],
        [x + 28, 420 - i * 4],
      ],
      '#6e9090',
      2,
    );
    line(
      c,
      [
        [x + 3, 381 - i * 4],
        [x + 57, 381 - i * 4],
      ],
      '#6e9090',
      2,
    );
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 101 - 60;
    line(
      c,
      [
        [244 + x * 0.25, 460],
        [x, 1050],
      ],
      '#3d5c6339',
      2,
    );
  }
  for (const y of [484, 516, 565, 634, 723, 891])
    line(
      c,
      [
        [-100, y + 12],
        [650, y - 22],
      ],
      '#d6e6dc2b',
      2,
    );
  c.save();
  c.globalAlpha = 0.64;
  for (let i = 0; i < 6; i++) {
    const x = 165 + i * 76;
    bike(c, x, 513 - i * 7, 0.35, 0, 0, ['#567783', '#a86757', '#d5ae70'][i % 3]);
  }
  c.restore();
  if (wet) {
    oval(c, 295, 716, 178, 27, '#bbd9cf58');
    oval(c, 445, 814, 92, 10, '#bed7d1a5');
    oval(c, 142, 845, 150, 28, '#899c935b');
    for (let i = 0; i < 6; i++) {
      const f = (t / 2 + i * 0.226) % 1;
      oval(c, 72 + i * 15, 732 + i * 4, 3 + f * 20, 1 + f * 5, '', '#d8edee69', 1 + (1 - f) * 2);
    }
  }
  poly(
    c,
    [
      [-300, -130],
      [840, -130],
      [720, 181],
      [329, 176],
      [-300, 240],
    ],
    '#364d57',
  );
  poly(
    c,
    [
      [-300, 200],
      [720, 152],
      [720, 184],
      [-300, 247],
    ],
    '#223b46',
  );
  line(
    c,
    [
      [-20, 232],
      [600, 181],
    ],
    '#89a39a',
    5,
  );
  line(
    c,
    [
      [503, 195],
      [503, 685],
    ],
    '#4d6969',
    12,
  );
  if (wet) {
    for (let i = 0; i < 4; i++) {
      const f = (((t * 1.8 + i * 0.26) % 1) + 1) % 1;
      oval(c, 48 + (i % 2) * 36, 211 + f * f * 490, 2.7, 3 + f * 6, '#eefcf7d9');
    }
  }
}

function hand(c, x, y, angle = 0, scale = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  oval(c, -8, 0, 15, 10, skin, ink);
  line(
    c,
    [
      [-5, -3],
      [4, -1],
      [0, 5],
    ],
    '#9a5948',
    1.5,
  );
  c.restore();
}

function arm(c, shoulder, elbow, wrist, scale = 1) {
  line(c, [shoulder, elbow, wrist], ink, 22 * scale);
  line(c, [shoulder, elbow, wrist], teal, 17 * scale);
  line(
    c,
    [[mix(elbow[0], wrist[0], 0.74), mix(elbow[1], wrist[1], 0.74)], wrist],
    '#99cbb0',
    14 * scale,
  );
}

function person(c, wrist, expression, crouch = 0, feet = true) {
  const x = 154,
    y = 462 + crouch * 64;
  if (feet) {
    oval(c, 158, 714, 79, 12, '#233b4363');
    line(
      c,
      [
        [149, 603 + crouch * 38],
        [126, 657],
        [112, 706],
      ],
      ink,
      27,
    );
    line(
      c,
      [
        [164, 606 + crouch * 38],
        [166, 665],
        [181, 706],
      ],
      '#304c59',
      22,
    );
    box(c, 96, 702, 37, 14, 6, '#d5bc93', ink, 3);
    box(c, 171, 699, 40, 15, 6, '#d5bc93', ink, 3);
  }
  arm(c, [x - 19, y + 53], [x - 44, y + 114], [x - 20, y + 127]);
  hand(c, x - 20, y + 127, 0.5);
  box(c, x - 29, y + 27, 60, 128 - crouch * 22, 24, teal, ink, 4);
  line(
    c,
    [
      [x - 8, y + 33],
      [x - 3, y + 137],
    ],
    '#a5c9a7',
    3,
  );
  box(c, x + 5, y + 76, 20, 24, 3, '#489583', '#1f544d');
  oval(c, x + 1, y + 29, 12, 19, skin, ink);
  oval(c, x + 7, y - 10, 32, 41, skin, ink, 3);
  poly(
    c,
    [
      [x - 25, y - 13],
      [x - 28, y - 42],
      [x - 10, y - 56],
      [x + 21, y - 52],
      [x + 38, y - 32],
      [x + 12, y - 29],
      [x - 6, y - 17],
    ],
    ink,
  );
  oval(c, x - 18, y - 2, 7, 9, skin, '#a26353');
  oval(c, x + 17, y - 10, 4, 5, '#1b2b34');
  oval(c, x + 30, y - 8, 3, 4, '#1b2b34');
  line(
    c,
    [
      [x + 11, y - 22 - expression * 5],
      [x + 22, y - 24],
    ],
    ink,
    2.5,
  );
  if (expression > 0.4) oval(c, x + 24, y + 12, 4, 6, '#814738');
  else
    line(
      c,
      [
        [x + 16, y + 11],
        [x + 25, y + 16],
        [x + 31, y + 12],
      ],
      '#814738',
      2.5,
    );
  arm(c, [x + 16, y + 58], [mix(x, wrist[0], 0.5), Math.max(y + 82, wrist[1] + 15)], wrist);
}

function lock(c, x, y, open) {
  const armX = x - 11 * open;
  oval(c, x + 2, y + 20, 19, 6, '#2234407a');
  c.beginPath();
  c.arc(armX, y - 4, 13, Math.PI, Math.PI * 2);
  c.strokeStyle = ink;
  c.lineWidth = 8;
  c.stroke();
  c.strokeStyle = metal;
  c.lineWidth = 4;
  c.stroke();
  box(c, x - 16, y - 3, 32, 25, 5, '#d77e5a', ink, 2);
  oval(c, x + 4, y + 8, 3, 5, ink);
}

function spoon(c, x, y, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  line(
    c,
    [
      [-12, 0],
      [29, 0],
    ],
    ink,
    7,
  );
  line(
    c,
    [
      [-12, 0],
      [29, 0],
    ],
    metal,
    4,
  );
  oval(c, 36, 0, 13, 8.5, '#e6eff0', ink, 2);
  oval(c, 38, 1, 8, 5, '#abc0ca');
  c.restore();
}

function key(c, x, y, angle, size = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size);
  oval(c, -8, 0, 11, 11, '', '#eef0dc', 4);
  oval(c, 7, 0, 10, 8, '#d89735', ink, 2);
  oval(c, 6, 0, 3, 3, '#fff3ab');
  poly(
    c,
    [
      [12, -4],
      [39, -4],
      [43, 1],
      [39, 7],
      [35, 3],
      [30, 8],
      [26, 3],
      [12, 4],
    ],
    '#ffcf58',
  );
  line(
    c,
    [
      [17, -2],
      [38, -2],
    ],
    '#fff4b2',
    2,
  );
  c.restore();
}

function bench(c, x, y, w) {
  oval(c, x + w / 2, y + 125, w * 0.57, 13, '#233b4352');
  line(
    c,
    [
      [x + 32, y + 20],
      [x + 19, y + 122],
    ],
    ink,
    13,
  );
  line(
    c,
    [
      [x + w - 29, y + 20],
      [x + w - 11, y + 121],
    ],
    ink,
    13,
  );
  poly(
    c,
    [
      [x, y],
      [x + 28, y - 42],
      [x + w - 29, y - 50],
      [x + w, y + 2],
    ],
    '#b98764',
  );
  box(c, x, y, w, 36, 4, '#87634e', ink, 3);
  for (let i = 0; i < 4; i++) {
    line(
      c,
      [
        [x + 17 + i * 3, y - 7 - i * 8],
        [x + w - 19 - i * 3, y - 10 - i * 8],
      ],
      '#6f544a',
      2,
    );
    line(
      c,
      [
        [x + 10, y + i * 7 + 6],
        [x + w - 10, y + i * 7 + 8],
      ],
      '#ad815d',
      1,
    );
  }
}

function glove(c, x, y, a) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  box(c, -19, -12, 42, 53, 12, '#53678b', ink, 2);
  for (let i = 0; i < 4; i++)
    box(c, -19 + i * 10, -35 + Math.abs(1 - i) * 4, 10, 31, 5, '#53678b', ink);
  box(c, -32, 0, 16, 34, 9, '#506183', ink);
  line(
    c,
    [
      [-16, 35],
      [19, 35],
    ],
    '#899dc0',
    6,
  );
  c.restore();
}

function bag(c, open, zipper) {
  oval(c, 258, 614, 124, 21, '#233b436e');
  box(c, 159, 454, 157, 124, 42, '#194c4b', ink, 4);
  box(c, 147, 488, 211, 128, 30, '#327b6d', ink, 5);
  box(c, 150, 472, 203, 46, 14, '#439683', ink, 4);
  oval(c, 253, 487, 84, 4 + 24 * open, '#162f38', '#8abea2', 3);
  box(c, 191, 540, 138, 63, 12, '#215b57', '#71b39b', 3);
  line(
    c,
    [
      [200, 555],
      [319, 555],
    ],
    ink,
    11,
  );
  line(
    c,
    [
      [200, 554],
      [319, 554],
    ],
    '#d1ca9a',
    4,
  );
  for (let x = 202; x < 319; x += 5)
    line(
      c,
      [
        [x, 552],
        [x, 556],
      ],
      '#7c6a52',
      1,
    );
  const tab = mix(202, 317, zipper);
  box(c, tab - 6, 548, 13, 11, 3, '#d48d52', ink);
  oval(c, tab + 1, 569, 5, 9, '#eda65d', ink);
  return tab;
}

const bagActions = new Set(['roi-chia', 'cat-chia', 'lay-chia', 'cat-khan']);

function bagScene(c, action, t) {
  bench(c, 94, 631, 333);
  const lift = ease(t / 0.47);
  const drop = ease((t - 0.38) / 0.45);
  const tuck = ease((t - 0.18) / 0.4);
  const zip = ease((t - 0.55) / 0.21);
  const pocket = action === 'cat-chia' ? zip : action === 'lay-chia' ? 1 - ease(t / 0.35) : 0.15;
  const tab = bag(c, action === 'roi-chia' ? 1 : action === 'cat-khan' ? 1 - zip : 0.12, pocket);
  let wrist;
  if (action === 'roi-chia') {
    const x = mix(223, 208, lift),
      y = mix(490, 399, lift);
    wrist = [x - 7, y + 28];
    arm(c, [38, 393], [119, 476], wrist, 1.17);
    glove(c, x, y, -0.15 - lift * 0.2);
    key(c, mix(x + 34, 312, drop), mix(y + 16, 613, drop * drop), drop * 4 + 0.35, 1);
  } else if (action === 'cat-chia') {
    const kx = mix(312, 220, tuck),
      ky = mix(613, 554, tuck);
    const release = ease((t - 0.76) / 0.16);
    wrist = tuck < 0.98 ? [kx - 15, ky] : [tab - 8 + release * 66, 566 - zip * 3 + release * 24];
    arm(c, [411, 449], [358, 577], wrist, 1.17);
    if (tuck < 0.98) key(c, kx, ky, -0.4 - tuck * 0.4);
  } else if (action === 'lay-chia') {
    wrist = [tab + lift * 46, 565 - lift * 52];
    arm(c, [424, 449], [356, 580], wrist, 1.17);
    if (t > 0.38) key(c, wrist[0] - 4, wrist[1] + 4, 0.7);
  } else {
    wrist = [mix(364, 254, tuck), mix(550, 482, tuck)];
    arm(c, [427, 459], [352, 555], wrist, 1.17);
    if (tuck < 0.92) box(c, wrist[0] - 28, wrist[1] - 11, 34, 26, 4, cloth, ink);
  }
  hand(c, ...wrist, action === 'roi-chia' ? -0.14 : Math.PI, 1.22);
}

function cycleScene(c, action, t, prior, detail) {
  const bead = detail === 'mep-lop-lech';
  const spin =
    action === 'kiem-banh'
      ? Math.max(0, t - 0.22) * 15
      : action === 'doi-banh-dung'
        ? 11.7 + ease(t / 0.49) * 5.7
        : 0;
  bike(c, 235, 661, 1.38, spin, action === 'quay-ban-dap' ? t * 8 : 0, yellow, bead);
  oval(c, 337, 728, 127, 10, '#19353d43');
  line(
    c,
    [
      [290, 665],
      [290, 535],
      [310, 522],
      [329, 538],
      [329, 665],
    ],
    '#4b686e',
    8,
  );
  const reach = ease(t / 0.64);
  let wrist = [mix(191, 265, reach), mix(596, 543, reach)];
  if (action === 'nham-thia') {
    const retreat = ease((t - 0.76) / 0.24) * 0.35;
    wrist = [mix(191, 268, reach - retreat), mix(595, 548, reach - retreat)];
    lock(c, 317, 548, 0);
    person(c, wrist, ease((t - 0.43) / 0.16));
    spoon(c, wrist[0] + 8, wrist[1] - 1, -0.18 + reach * 0.16);
  } else if (action === 'mo-khoa' || action === 'khoa-xe') {
    const twist = ease((t - 0.5) / 0.33);
    const open = action === 'mo-khoa' ? twist : 1 - twist;
    lock(c, 317, 548, open);
    person(c, wrist, 0);
    key(c, wrist[0] + 11, wrist[1] + 8, 0.12 - twist * 0.5);
  } else if (action === 'kiem-banh' || action === 'doi-banh-dung' || action === 'quay-ban-dap') {
    if (bead) {
      const point = [433.72 + Math.cos(spin) * 56, 661 + Math.sin(spin) * 56];
      const locate = action === 'doi-banh-dung' ? ease((t - 0.39) / 0.34) : 0;
      wrist = [mix(409, point[0] - 10, locate), mix(mix(616, 606, reach), point[1] - 4, locate)];
      arm(c, [289, 505], [340, 574], wrist, 1.2);
      hand(c, ...wrist, -0.22, 1.05);
      if (locate > 0.75) {
        oval(c, point[0], point[1], 13, 13, '', '#fff3ad', 3);
        line(
          c,
          [
            [point[0] + 8, point[1] + 10],
            [point[0] + 30, point[1] + 38],
          ],
          '#fff3ad',
          4,
        );
      }
      return;
    }
    const crank = action === 'quay-ban-dap';
    const a = t * 8 - 0.8;
    wrist = crank
      ? [300 + Math.cos(a) * 21, 650 + Math.sin(a) * 18]
      : [mix(195, 218, reach), mix(618, 651, reach)];
    lock(c, 317, 548, prior['o-khoa'] === 'mo' ? 1 : 0);
    person(c, wrist, 0, 0.85);
  } else {
    const wipe = action === 'lau-yen';
    const sway = wipe ? Math.sin(t * Math.PI * 4) * 17 : 0;
    wrist = [mix(197, 285, reach) + reach * sway, mix(559, 521, reach)];
    for (let i = 0; i < 5; i++) {
      if (!wipe || i / 5 > t) oval(c, 274 + i * 10, 520 + (i % 2) * 2, 2.7, 1.8, '#b4e8ef');
    }
    person(c, wrist, wipe ? 0 : 0.6);
    if (wipe) box(c, wrist[0] - 3, wrist[1] + 2, 31, 13, 4, cloth, ink);
  }
  hand(c, ...wrist, -0.15);
}

export function createStoryPainter(plan) {
  const memories = [];
  const current = {};
  const changed = {
    'nham-thia': 'thia',
    'roi-chia': 'chia',
    'cat-chia': 'chia',
    'lay-chia': 'chia',
    'mo-khoa': 'o-khoa',
    'khoa-xe': 'o-khoa',
    'kiem-banh': 'banh',
    'doi-banh-dung': 'banh',
    'quay-ban-dap': 'ban-dap',
    'lau-yen': 'yen',
    'so-yen': 'yen',
    'cat-khan': 'khan',
  };
  for (const scene of plan.canh) {
    memories.push({ ...current, [changed[scene.dong_tac]]: scene.trang_thai_dau });
    current[changed[scene.dong_tac]] = scene.trang_thai_cuoi;
  }
  return (c, i, progress, seconds) => {
    const scene = plan.canh[i];
    c.save();
    const zoom = { rong: 1, trung: 1.19, 'can-tui': 1.59, 'can-xe': 1.52 }[scene.may_quay];
    const center =
      scene.chi_tiet === 'mep-lop-lech'
        ? [406, 630]
        : {
            rong: [270, 483],
            trung: [270, 536],
            'can-tui': [262, 527],
            'can-xe': [268, 569],
          }[scene.may_quay];
    const camera = zoom + ease(progress) * 0.055;
    c.translate(270, 492);
    c.scale(camera, camera);
    c.translate(-center[0], -center[1]);
    parking(c, seconds, scene.boi_canh === 'bai-xe-sau-mua');
    if (bagActions.has(scene.dong_tac)) bagScene(c, scene.dong_tac, progress);
    else cycleScene(c, scene.dong_tac, progress, memories[i], scene.chi_tiet);
    c.restore();
  };
}
