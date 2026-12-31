import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Studio from './studio/dung-video.cjs';
import { validateFx } from './clip-effects.mjs';

function subtitles(cue, fx) {
  const words = cue.text.replaceAll('*', '').split(/\s+/);
  const size = fx.cach_doc === 'cau' ? words.length : 4;
  const blocks = [];
  for (let i = 0; i < words.length; i += size) {
    const part = words.slice(i, i + size);
    const start = cue.words?.[i]?.s ?? cue.s + ((cue.e - cue.s) * i) / words.length;
    const end =
      cue.words?.[i + part.length - 1]?.e ?? start + ((cue.e - cue.s) * part.length) / words.length;
    const duration = end - start;
    const count = fx.cach_doc === 'karaoke' ? part.length : 1;
    for (let k = 0; k < count; k++) {
      const text = part
        .map((word, j) => (count > 1 && k === j ? '*' + word + '*' : word))
        .join(' ');
      const time = count > 1 ? (cue.words?.[i + k]?.s ?? start + (k * duration) / count) : start;
      const until = count > 1 ? (cue.words?.[i + k]?.e ?? time + duration / count) : end;
      blocks.push({
        text,
        start: time,
        dur: until - time,
        x: 50,
        y: { tren: 20, giua: 50, duoi: 73 }[fx.vi_tri],
        w: 80,
        size: fx.co_chu,
        color: fx.mau_chu,
        accent: fx.mau_nhan,
        bg: fx.nen_chu === 'hop' ? fx.mau_nen : '',
        stroke: fx.nen_chu === 'vien' ? 8 : 0,
        strokeColor: fx.mau_nen,
        shadow: fx.nen_chu === 'trong',
        font: 'ClipPoppins',
        weight: 700,
        anim: k === 0 ? fx.phu_de : 'none',
      });
    }
  }
  return blocks;
}

export function studioTimeline(plan, cues, duration) {
  const fx = validateFx(plan.phong_cach);
  const clips = [];
  const texts = [];
  const spans = [];
  for (const [i, scene] of plan.canh.entries()) {
    const start = i === 0 ? 0 : (cues[i - 1].e + cues[i].s) / 2;
    const end = i === cues.length - 1 ? duration : (cues[i].e + cues[i + 1].s) / 2;
    const dur = end - start;
    clips.push({
      type: 'color',
      dur,
      transition: fx.chuyen_canh,
      filter: fx.mau_hinh,
      fx: fx.hieu_ung === 'none' ? [] : [fx.hieu_ung],
    });
    spans.push({ start, end });
    texts.push({
      start,
      dur,
      text: scene.nhan.replaceAll('*', ''),
      x: 50,
      y: fx.vi_tri === 'tren' ? 38 : 20,
      w: 80,
      size: fx.co_tieu_de,
      font: 'ClipPoppins',
      weight: 800,
      color: fx.mau_chu,
      accent: fx.mau_nhan,
      shadow: true,
      anim: fx.chu_vao,
      animOut: fx.chu_ra,
      loop: fx.chu_lap,
    });
    texts.push(...subtitles(cues[i], fx));
  }
  return { clips, texts, spans, transitionSfx: false, khung: '9:16' };
}

export function prepareStudio(web, plan, cues, duration, runtime, width, insert) {
  const model = studioTimeline(plan, cues, duration);
  const here = path.dirname(fileURLToPath(import.meta.url));
  fs.copyFileSync(path.join(here, 'clip-studio-boot.mjs'), path.join(web, 'studio-boot.mjs'));
  if (plan.phong_cach.khong_gian === '3d') {
    fs.copyFileSync(path.join(here, 'clip-depth.mjs'), path.join(web, 'clip-depth.mjs'));
    fs.copyFileSync(
      path.join(runtime.kit, 'node_modules', 'three', 'build', 'three.module.js'),
      path.join(web, 'three.module.js'),
    );
  }
  fs.copyFileSync(path.join(runtime.kit, 'vendor', 'gsap.min.js'), path.join(web, 'gsap.min.js'));
  const html = Studio.build(model, {
    gsapSrc: 'gsap.min.js',
    headExtra: '<link rel="stylesheet" href="poppins.css"><script>window.__timelines={};</script>',
  }).html;
  const styled = html
    .replace(
      '</head>',
      '<style>*{font-family:ClipPoppins,sans-serif!important}#c{position:absolute;inset:0;width:1080px;height:1920px;z-index:9999}#root .clip canvas{width:1080px;height:1920px;display:block}#insert-stage{position:absolute;inset:0 0 auto;height:1340px;background:#080909;overflow:hidden;z-index:495}#insert{position:absolute;left:162px;top:0;width:1080px;height:1920px;border:none;transform:scale(.70);transform-origin:0 0}</style></head>',
    )
    .replace(
      '</body>',
      [
        '<canvas id="c" width="' +
          width +
          '" height="' +
          Math.round((width * 16) / 9) +
          '"></canvas>',
        '<script src="lib.js"></script><script src="chars.js"></script>',
        '<script type="module" src="studio-boot.mjs"></script></body>',
      ].join('\n'),
    );
  fs.writeFileSync(path.join(web, 'clip.html'), styled);
  fs.writeFileSync(
    path.join(web, 'studio-data.mjs'),
    'export default ' +
      JSON.stringify({
        plan,
        spans: model.spans,
        duration,
        width,
        insert,
      }) +
      ';',
  );
}
