import data from './story-data.mjs';

const canvas = document.querySelector('#c');
const ctx = canvas.getContext('2d');
const { plan, cues, spans, duration, width, checkpoints } = data;
const { mode } = data;
const toon = plan.skill === 'what-if-toon-kit';
let paint;
if (mode === 'story3d') {
  const iframe = document.querySelector('#story-stage');
  const until = Date.now() + 30000;
  while (
    (!iframe.contentWindow?.drawStage ||
      (plan.skill === 'zach-3d-films' && !iframe.contentWindow.renderAt)) &&
    Date.now() < until
  )
    await new Promise((resolve) => setTimeout(resolve, 50));
  if (
    !iframe.contentWindow?.drawStage ||
    (plan.skill === 'zach-3d-films' && !iframe.contentWindow.renderAt)
  )
    throw new Error('Bộ dựng 3D không khởi động được: ' + plan.skill);
  paint = (ctx, index, progress) => {
    const frame = iframe.contentWindow.drawStage(index, progress);
    ctx.drawImage(frame, 0, 0, 540, 960);
  };
} else if (mode === 'graphic') {
  const { createEditorialPainter } = await import('./clip-editorial-scenes.mjs');
  paint = createEditorialPainter(plan);
} else {
  const { createStoryPainter } = await import('./clip-story-draw.mjs');
  paint = createStoryPainter(plan);
}
const scale = width / 540;
const fx = plan.phong_cach;

function subtitle(text, at, spokenIndex = -1) {
  const y = { tren: 318, giua: 536, duoi: 809 }[fx?.vi_tri] ?? 809;
  // Preserve the selected preference while keeping captions outside the action.
  const lineY =
    toon && y === 809 ? 749 : y === 536 ? 780 : mode === 'story3d' && y === 809 ? 710 : y;
  const words = text.split(/\s+/);
  const size = Math.max(22, Math.min(36, (fx?.co_chu || 60) / 2));
  const chunk = fx?.cach_doc === 'cau' ? words.length : mode === 'story3d' ? 3 : 4;
  const cursor =
    spokenIndex >= 0
      ? spokenIndex
      : Math.max(0, Math.min(words.length - 1, Math.floor(at * words.length)));
  const first = Math.floor(cursor / chunk) * chunk;
  const part = words.slice(first, first + chunk);
  ctx.font = `${mode === 'story3d' ? 800 : 700} ${size}px ClipPoppins`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const rows = [];
  for (const word of part) {
    const prev = rows.at(-1);
    if (!prev || ctx.measureText(prev + ' ' + word).width > 434) rows.push(word);
    else rows[rows.length - 1] = prev + ' ' + word;
  }
  let rowStart = first;
  rows.forEach((row, i) => {
    const y = lineY + i * size * 1.17;
    ctx.strokeStyle = fx?.mau_nen || '#112b33';
    ctx.lineWidth = mode === 'story3d' ? 7 : 5;
    ctx.strokeText(row, 270, y);
    ctx.fillStyle = fx?.mau_chu || '#fff7df';
    ctx.fillText(row, 270, y);
    const rowWords = row.split(' ');
    const active =
      spokenIndex < 0 ? (i === rows.length - 1 ? rowWords.length - 1 : -1) : cursor - rowStart;
    if (mode === 'story3d' && fx?.cach_doc !== 'cau' && active >= 0 && active < rowWords.length) {
      const before = rowWords.slice(0, active).join(' ');
      const left =
        270 - ctx.measureText(row).width / 2 + ctx.measureText(before ? before + ' ' : '').width;
      ctx.textAlign = 'left';
      ctx.fillStyle = fx?.mau_nhan || '#FFD447';
      ctx.fillText(rowWords[active], left, y);
      ctx.textAlign = 'center';
    }
    rowStart += rowWords.length;
  });
}

function draw(frame, text = true) {
  const t = Math.max(0, Math.min(duration - 0.001, frame / 30));
  const index = spans.findIndex(({ end }) => t < end);
  const { start, end } = spans[index];
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (data.greybox) ctx.filter = 'grayscale(1)';
  paint(ctx, index, (t - start) / (end - start), t);
  if (data.greybox) ctx.filter = 'none';
  const cue = cues[index];
  if (text && t >= cue.s && t < cue.e)
    subtitle(
      cue.text,
      (t - cue.s) / (cue.e - cue.s),
      cue.words?.findLastIndex((w) => w.s <= t),
    );
}

window.CLIP_DIRECT_CANVAS = true;
window.drawClipFrame = (frame, jpeg = true) => {
  draw(frame);
  return jpeg ? canvas.toDataURL('image/jpeg', 0.9) : null;
};
const checkCanvas = document.createElement('canvas');
checkCanvas.width = Math.min(width, 720);
checkCanvas.height = Math.round((checkCanvas.width * 16) / 9);
const checkCtx = checkCanvas.getContext('2d', { willReadFrequently: true });
window.drawStoryCheck = (frame) => {
  draw(frame, false);
  const { width, height } = checkCanvas;
  checkCtx.drawImage(canvas, 0, 0, width, height);
  const pixels = checkCtx.getImageData(0, 0, width, height).data;
  const colors = new Set();
  let luminance = 0,
    saturation = 0,
    ink = 0,
    count = 0;
  for (let y = 5; y < height; y += Math.ceil(height / 30))
    for (let x = 5; x < width; x += Math.ceil(width / 21)) {
      const i = (y * width + x) * 4;
      colors.add(((pixels[i] >> 4) << 8) + ((pixels[i + 1] >> 4) << 4) + (pixels[i + 2] >> 4));
      const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
      const lum = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 255;
      const high = Math.max(r, g, b);
      luminance += lum;
      saturation += high ? (high - Math.min(r, g, b)) / high : 0;
      if (lum < 0.1) ink++;
      count++;
    }
  const metrics = {
    brightness: +(luminance / count).toFixed(3),
    saturation: +(saturation / count).toFixed(3),
    dark: +(ink / count).toFixed(3),
  };
  const image = checkCanvas.toDataURL('image/jpeg', 0.9);
  // Đo biến thiên ngay quanh ảnh, tránh nhầm một cú cắt với nhấp nháy.
  if (plan.skill === 'cartoon-3d-short' || toon) {
    const span = spans.find((s) => frame / 30 >= s.start && frame / 30 < s.end);
    if (span && (frame + 1) / 30 < span.end) {
      draw(frame + 1, false);
      checkCtx.drawImage(canvas, 0, 0, width, height);
      const adjacent = checkCtx.getImageData(0, 0, width, Math.ceil(height * 0.32)).data;
      let changes = 0;
      let count = 0;
      for (let y = 4; y < height * 0.32; y += 4) {
        for (let x = 4; x < width; x += 4) {
          const i = (y * width + x) * 4;
          const delta =
            Math.abs(pixels[i] - adjacent[i]) +
            Math.abs(pixels[i + 1] - adjacent[i + 1]) +
            Math.abs(pixels[i + 2] - adjacent[i + 2]);
          if (delta > 78) changes++;
          count++;
        }
      }
      metrics.upperChange = +(changes / count).toFixed(4);
    }
  }
  return {
    image,
    colors: colors.size,
    ...(plan.skill === 'cartoon-3d-short' || toon ? { metrics } : {}),
  };
};
window.drawClipCover = () => {
  const index = plan.canh.findIndex((scene) => scene.may_quay === 'rong');
  const selected = toon ? 0 : Math.max(index, 0);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  paint(ctx, selected, toon ? 0.09 : 0.68, spans[selected].start + 0.5);
  const gradient = ctx.createLinearGradient(0, 110, 0, 410);
  gradient.addColorStop(0, '#091b2aee');
  gradient.addColorStop(1, '#091b2a00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 110, 540, 300);
  ctx.fillStyle = '#ffdc8a';
  ctx.font = '800 42px ClipPoppins';
  ctx.textAlign = 'center';
  const lines = [''];
  for (const word of plan.anh_bia.chu.split(/\s+/)) {
    const line = (lines.at(-1) + ' ' + word).trim();
    if (ctx.measureText(line).width > 432 && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = line;
  }
  lines.forEach((line, i) => ctx.fillText(line, 270, 216 + i * 51, 438));
};
window.CLIP_CHECKPOINTS = checkpoints;
window.TOTAL_FRAMES = Math.round(duration * 30);
