import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { docJson, ghiJson } from './config.mjs';
import { congCu, thongTin } from './media.mjs';
import { KICH_CO, runtimeClip } from './clip-settings.mjs';
import { prepareStudio } from './clip-studio.mjs';
import { CARTOON, animationFor, isStorySkill, hasWordTiming } from './clip-animation-skills.mjs';
import { threeImportMap } from './clip-animation-stage.mjs';
import { timeWords } from './clip-words.mjs';
import { prepareStory, storyFoley, storyTimeline } from './clip-story-render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const exists = (file) => fs.existsSync(file) && fs.statSync(file).size > 0;

function runTool(file, args, cwd, env, log, timeout, onOutput) {
  return new Promise((resolve, reject) => {
    const cp = spawn(file, args, {
      cwd,
      env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let timedOut = false;
    let tail = '';
    const timer = setTimeout(() => {
      timedOut = true;
      cp.kill();
    }, timeout);
    const message = (data) => {
      fs.appendFileSync(log, data);
      tail = (tail + data.toString()).slice(-2000);
      onOutput?.(data.toString());
    };
    cp.stdout.on('data', message);
    cp.stderr.on('data', message);
    cp.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    cp.once('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else if (timedOut)
        reject(new Error('Bộ dựng chạy quá thời gian. Xem nhật ký trong chi tiết clip.'));
      else {
        const last = tail.trim().split(/\r?\n/).pop()?.slice(0, 240);
        reject(new Error('Bộ dựng dừng ở ' + path.basename(file) + (last ? ' · ' + last : '')));
      }
    });
  });
}

const CORE = ['lib.js', 'chars.js', 'main.js'];
const CAPTURE = path.join(here, 'clip-capture.cjs');
const VOICE = path.join(here, '..', 'tools', 'tts-vieneu.py');

async function renderVoice(voices, voiceName, project, env, log, progress) {
  for (const [index, voice] of voices.entries()) {
    const gpu = voice.device === 'cuda';
    progress(
      'doc-giong',
      gpu ? 'VieNeu đang tổng hợp lời thoại trên GPU.' : 'VieNeu đang tổng hợp lời thoại trên CPU.',
    );
    try {
      await runTool(
        voice.python,
        [VOICE, project, '--voice', voiceName, '--device', voice.device],
        project,
        { ...env, HF_HOME: voice.cache, HF_HUB_OFFLINE: '1' },
        log,
        20 * 60000,
      );
      return;
    } catch (error) {
      if (index + 1 === voices.length) throw error;
      fs.appendFileSync(
        log,
        '\nVieNeu CUDA không hoàn thành. Chuyển sang VieNeu ONNX/CPU. ' + error.message + '\n',
      );
    }
  }
}

function scaleCompositor(source) {
  if (
    !source.includes('canvas.width = W; canvas.height = H;') ||
    !source.includes('buf.width = W; buf.height = H;')
  )
    throw new Error('Phiên bản compositor của Stick Figure không tương thích.');
  return source
    .replace(
      'canvas.width = W; canvas.height = H;',
      'canvas.width = W * CLIP_SCALE; canvas.height = Math.round(H * CLIP_SCALE);',
    )
    .replace(
      'buf.width = W; buf.height = H;',
      'buf.width = canvas.width; buf.height = canvas.height;',
    )
    .replace('out.globalAlpha = .07;', 'out.globalAlpha = .018;')
    .replaceAll('Poppins', 'ClipPoppins')
    .replaceAll(
      'setTransform(1, 0, 0, 1, 0, 0)',
      'setTransform(CLIP_SCALE, 0, 0, CLIP_SCALE, 0, 0)',
    )
    .replace(/out\.drawImage\(src, (x(?: [+-] W)?), 0\)/g, 'out.drawImage(src, $1, 0, W, H)');
}

function prepareInsert(plan, dir, runtime, cues, duration) {
  const animation = animationFor(plan.skill);
  if (animation.mode !== 'insert') return null;
  const target = path.join(dir, 'insert');
  fs.mkdirSync(path.join(target, 'vendor'), { recursive: true });
  fs.copyFileSync(
    path.join(runtime.kit, 'vendor', 'gsap.min.js'),
    path.join(target, 'vendor', 'gsap.min.js'),
  );
  const mid = Math.floor(plan.canh.length / 2);
  const lines = [plan.canh[mid].nhan, plan.canh[mid + 1].nhan].map((line) => line.slice(0, 32));
  const specs = {
    'minimalistic-graphics': { lines, steps: 5, light: false },
    'dan-koe': { lines, depth: 8, seed: 7, light: false },
    graph: {
      label: plan.bieu_do.ten,
      values: plan.bieu_do.gia_tri,
      labels: plan.bieu_do.nhan,
      final: null,
      prefix: '',
      suffix: plan.bieu_do.don_vi ? ' ' + plan.bieu_do.don_vi : '',
      decimals: 1,
      dark: true,
    },
    anthropic: {
      title: String(plan.canh[mid].nhan).slice(0, 18),
      worlds: ['savanna', 'steppe', 'dune', 'sea'],
      grain: 0.52,
    },
    'map-route': {
      destination: plan.canh.at(-1).nhan.slice(0, 25),
      minutes: 0,
      distance: 0,
      unit: 'km',
      places: [plan.canh[0].nhan.slice(0, 20), ...lines, '', ''],
      accent: '#2f7cf6',
      seed: 7,
    },
  };
  let template = fs.readFileSync(
    path.join(runtime.root, 'skills', plan.skill, 'template.html'),
    'utf8',
  );
  const data = JSON.stringify(specs[plan.skill]).replaceAll('<', '\\u003c');
  const event = ['anthropic', 'map-route'].includes(plan.skill);
  if (plan.skill === 'map-route') {
    template = template
      .replace(/<script type="importmap">[\s\S]*?<\/script>/, threeImportMap(runtime))
      .replace(
        /document\.getElementById\('cardd'\)\.textContent = [^;]+;/,
        "document.getElementById('cardd').textContent = 'Sơ đồ minh họa';",
      )
      .replace(
        /etan\.textContent = [^;]+;/,
        "etan.textContent = pr >= 1 ? 'Điểm đến' : 'Lộ trình';",
      )
      .replace(/etad\.textContent = [^;]+;/, "etad.textContent = 'Sơ đồ minh họa';");
  }
  if (event) {
    const tag = template.lastIndexOf('</script>');
    if (tag < 0) throw new Error('Template ' + plan.skill + ' thiếu module chuyển cảnh.');
    template = template.slice(0, tag) + 'window.CLIP_INSERT_READY = true;\n' + template.slice(tag);
  }
  fs.writeFileSync(
    path.join(target, 'index.html'),
    template
      .replaceAll('__SPEC__', () => data)
      .replaceAll('__DURATION__', String(animation.duration))
      .replace(/@font-face\s*\{[^}]*\}/g, '')
      .replace(
        '</head>',
        '<link rel="stylesheet" href="../poppins.css"><style>*{font-family:ClipPoppins,sans-serif!important}</style></head>',
      ),
  );
  const length = Math.min(animation.duration, duration);
  return { start: Math.max(0, Math.min(cues[mid].s, duration - length)), length, event };
}

function webFiles(project, runtime, width, plan, cues, duration, preview) {
  const web = path.join(project, 'web');
  fs.mkdirSync(web, { recursive: true });
  const source = path.join(runtime.engine, 'template', 'web');
  const fontCss = Object.entries(runtime.fonts).map(([weight, sourcePath]) => {
    const name = 'poppins-' + weight + '.ttf';
    fs.copyFileSync(sourcePath, path.join(web, name));
    return (
      '@font-face{font-family:ClipPoppins;src:url(' +
      name +
      ');font-weight:' +
      weight +
      ';font-display:block}'
    );
  });
  fs.writeFileSync(path.join(web, 'poppins.css'), fontCss.join('\n'));
  const animation = animationFor(plan.skill);
  if (!animation) throw new Error('Skill chưa có bộ dựng: ' + plan.skill);
  if (animation.mode === 'graphic' || isStorySkill(plan.skill))
    return prepareStory(web, plan, cues, duration, width, preview, runtime);
  for (const name of CORE) fs.copyFileSync(path.join(source, name), path.join(web, name));
  fs.copyFileSync(path.join(here, 'clip-scenes.mjs'), path.join(web, 'clip-scenes.mjs'));
  const main = path.join(web, 'main.js');
  fs.writeFileSync(main, scaleCompositor(fs.readFileSync(main, 'utf8')));
  const insert = prepareInsert(plan, web, runtime, cues, duration);
  if (plan.phong_cach) {
    prepareStudio(web, plan, cues, duration, runtime, width, insert);
    return { engine: animation.label + ' · Studio compositor', insert };
  }
  fs.writeFileSync(
    path.join(web, 'clip-data.mjs'),
    'export default ' +
      JSON.stringify({
        plan,
        cues,
        duration,
        insert,
      }) +
      ';\n',
  );
  fs.writeFileSync(
    path.join(web, 'clip.html'),
    [
      '<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Clip AI</title>',
      '<link rel="stylesheet" href="poppins.css">',
      '<style>body{margin:0;overflow:hidden;background:#101927}canvas{display:block;width:1080px;height:1920px}',
      '#insert-stage{position:absolute;z-index:1;inset:0 0 auto;height:1340px;overflow:hidden;background:#080909}',
      '#insert{position:absolute;left:162px;top:0;border:0;width:1080px;height:1920px;',
      'transform:scale(.70);transform-origin:top left}</style>',
      '</head><body><canvas id="c"></canvas>',
      insert
        ? '<div id="insert-stage" hidden><iframe title="Minh họa" id="insert" src="insert/index.html"></iframe></div>'
        : '',
      '<script src="lib.js"></script><script src="chars.js"></script>',
      '<script>const CLIP_SCALE=' +
        width / 1080 +
        ';const SHOTS=[];const WORDS=[];window.CLIP_SHOTS=SHOTS;</script>',
      '<script type="module" src="clip-boot.mjs"></script></body></html>',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(web, 'clip-boot.mjs'),
    [
      "import data from './clip-data.mjs';",
      "import { installScenes } from './clip-scenes.mjs';",
      'installScenes(data.plan, data.cues, data.duration);',
      'window.VOICE_CUES = data.cues;',
      'window.CLIP_INSERT = data.insert;',
      "const iframe = document.querySelector('#insert');",
      "const insertStage = document.querySelector('#insert-stage');",
      'window.CLIP_DIRECT_CANVAS = !iframe;',
      'window.drawClipFrame = (frame, jpeg = true) => {',
      '  window.renderFrame(frame);',
      '  if (iframe) {',
      '    const time = frame / 30 - data.insert.start;',
      '    insertStage.hidden = time < 0 || time >= data.insert.length;',
      '    if (!insertStage.hidden) {',
      '      const child = iframe.contentWindow;',
      '      const timeline = child.__timelines?.main;',
      '      if (data.insert.event && child.CLIP_INSERT_READY) child.dispatchEvent(new child.CustomEvent("hf-seek", { detail: { time } }));',
      '      else if (timeline) timeline.pause().seek(time, false);',
      '      else throw new Error("Không khởi động được timeline của skill " + data.plan.skill);',
      '      return null;',
      '    }',
      '  }',
      '  return jpeg ? window.grab(.90) : null;',
      '};',
      "const main = document.createElement('script'); main.src = 'main.js'; document.body.append(main);",
    ].join('\n'),
  );
  return {
    engine: animation.label + ' · Stick Figure compositor',
    insert,
    scene_assets: plan.canh.map(({ vat_the, vat_the_phu }) => [vat_the, vat_the_phu]),
  };
}

function srtTime(value) {
  return new Date(Math.round(value * 1000)).toISOString().slice(11, 23).replace('.', ',');
}

export async function dungClip(plan, settings, project, progress, preview = {}) {
  const [width, height] = KICH_CO[settings.do_phan_giai];
  const runtime = runtimeClip(settings);
  if (runtime.missing.length)
    throw new Error('Thiếu ' + runtime.missing.join(', ') + '. Xem Thiết lập clip AI.');
  const ffmpeg = congCu('ffmpeg');
  const ffprobe = congCu('ffprobe');
  if (!ffmpeg || !ffprobe) throw new Error('Thiếu FFmpeg hoặc FFprobe.');
  const log = path.join(project, 'render.log');
  const audio = path.join(project, 'audio');
  fs.mkdirSync(audio, { recursive: true });
  const rawVoice = path.join(audio, 'vo.wav');
  const retimed = path.join(audio, 'voice-timed.wav');
  const cuesFile = path.join(audio, 'vo.vi.json');
  const env = {
    ...process.env,
    PYTHONUTF8: '1',
  };
  const result = path.join(project, 'clip.mp4');
  const thumbnail = path.join(project, 'thumbnail.jpg');
  const subtitles = path.join(project, 'phu-de.srt');
  const qualityFile = path.join(project, 'kiem-tra-ky-thuat.json');
  const story = isStorySkill(plan.skill);
  const full = story || animationFor(plan.skill)?.mode === 'graphic';
  if (exists(result) && exists(thumbnail) && exists(subtitles)) {
    const info = await thongTin(result);
    if (full && !docJson(qualityFile, null)?.passed)
      throw new Error('Thiếu kết quả kiểm tra kỹ thuật của clip. Giữ clip ở dạng nháp.');
    return { file: result, thumbnail, info };
  }

  progress('doc-giong', 'Đang tổng hợp lời thoại tiếng Việt');
  ghiJson(
    path.join(project, 'script.json'),
    plan.canh.map((s) => s.loi_doc),
  );
  if (!exists(rawVoice) || !exists(cuesFile))
    await renderVoice(runtime.voices, settings.voice, project, env, log, progress);
  const rawCues = docJson(cuesFile, []);
  const raw = await thongTin(rawVoice);
  if (!raw.giay || rawCues.length !== plan.canh.length)
    throw new Error('Giọng đọc chưa trả đủ mốc phụ đề.');

  const requestedSpeed = preview.fixed ? 1 : (plan.toc_do_doc ?? 1);
  const frames = Math.min(
    settings.giay_den * 30,
    Math.max(settings.giay_tu * 30, Math.ceil((raw.giay / requestedSpeed) * 30)),
  );
  const duration = frames / 30;
  if (plan.co_dao_dien_hinh && !preview.fixed && raw.giay < duration * 0.84)
    throw new LoiDoDaiLoiDoc(raw.giay, duration);
  if (story && !preview.fixed && raw.giay < duration * 0.64)
    throw new Error(
      'Lời đọc Hanoibike Story quá ngắn so với độ dài cài đặt. Cần kịch bản có đủ lời kể.',
    );
  const rate =
    raw.giay > duration
      ? raw.giay / duration
      : Math.max(plan.co_dao_dien_hinh ? 0.88 : 0.78, raw.giay / duration);
  if (rate > 1.65)
    throw new Error('Lời thoại dài hơn đáng kể so với thời lượng cài đặt. Hãy tạo lại kịch bản.');
  fs.appendFileSync(log, '\nTốc độ đọc thực tế ' + rate.toFixed(3) + '×.\n');
  let cues = rawCues.map((cue) => ({
    ...cue,
    s: cue.s / rate,
    e: Math.min(duration, cue.e / rate),
  }));
  let voiceArgs = [
    '-af',
    'atempo=' + rate.toFixed(6) + ',apad,atrim=duration=' + duration.toFixed(6),
  ];
  if (preview.fixed) {
    const span = duration / rawCues.length;
    const filters = [];
    cues = rawCues.map((cue, i) => {
      const speed = Math.max(0.85, (cue.e - cue.s) / (span - 0.36));
      if (speed > 1.65) throw new Error('Câu mẫu không vừa thời lượng được chỉ định.');
      filters.push(
        `[0:a]atrim=start=${cue.s}:end=${cue.e},asetpts=PTS-STARTPTS,atempo=${speed},adelay=180,apad,atrim=duration=${span}[v${i}]`,
      );
      return { ...cue, s: i * span + 0.18, e: i * span + 0.18 + (cue.e - cue.s) / speed };
    });
    filters.push(
      rawCues.map((_, i) => `[v${i}]`).join('') + `concat=n=${rawCues.length}:v=0:a=1[voice]`,
    );
    voiceArgs = ['-filter_complex', filters.join(';'), '-map', '[voice]'];
  }
  fs.writeFileSync(
    subtitles,
    cues
      .map(
        (cue, i) =>
          i + 1 + '\n' + srtTime(cue.s) + ' --> ' + srtTime(cue.e) + '\n' + cue.text + '\n',
      )
      .join('\n'),
  );
  await runTool(
    ffmpeg,
    ['-nostdin', '-v', 'error', '-y', '-i', rawVoice, ...voiceArgs, '-ar', '48000', retimed],
    project,
    env,
    log,
    5 * 60000,
  );

  if (
    (hasWordTiming(plan.skill) && plan.canh.some((s) => s.moc)) ||
    plan.phong_cach?.cach_doc === 'karaoke'
  ) {
    progress('doc-giong', 'Đang căn từng từ của VieNeu với hành động và góc máy.');
    cues = await timeWords(project, cues, ffmpeg, log);
  }
  const storyTimes = full ? storyTimeline(plan, cues, duration, preview) : null;
  if (story && (preview.fixed || cues[0]?.words))
    ghiJson(path.join(project, 'moc-loi-doc.json'), { cues, spans: storyTimes.spans });

  if (animationFor(plan.skill)?.mode === 'story3d') {
    const draftProject = path.join(project, 'greybox');
    const draftFile = path.join(draftProject, 'greybox.mp4');
    const receipt = path.join(draftProject, 'version.json');
    const signature = createHash('sha256')
      .update(JSON.stringify({ plan, cues, duration, fixed: Boolean(preview.fixed) }))
      .digest('hex');
    if (!exists(draftFile) || docJson(receipt, null)?.signature !== signature) {
      progress('render', 'Đang dựng greybox và ghép giọng đọc để kiểm tra chuyển động.');
      fs.rmSync(draftFile, { force: true });
      const draftWidth = 360;
      const draftHeight = 640;
      const draftAssets = webFiles(draftProject, runtime, draftWidth, plan, cues, duration, {
        ...preview,
        greybox: true,
      });
      await runTool(
        process.execPath,
        [
          CAPTURE,
          draftProject,
          runtime.kit,
          ffmpeg,
          String(draftWidth),
          String(draftHeight),
          'preview',
        ],
        draftProject,
        env,
        log,
        12 * 60000,
      );
      const draftVideo = path.join(draftProject, 'silent.mp4');
      const tempDraft = path.join(draftProject, 'greybox.part.mp4');
      await runTool(
        ffmpeg,
        [
          '-nostdin',
          '-v',
          'error',
          '-y',
          '-i',
          draftVideo,
          '-i',
          retimed,
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          '-c:v',
          'copy',
          '-c:a',
          'aac',
          '-t',
          duration.toFixed(6),
          '-movflags',
          '+faststart',
          tempDraft,
        ],
        draftProject,
        env,
        log,
        2 * 60000,
      );
      const draftInfo = await thongTin(tempDraft);
      if (!draftInfo.co_tieng || Math.abs(draftInfo.giay - duration) > 0.11)
        throw new Error('Greybox chưa đủ lời đọc hoặc thời lượng.');
      fs.renameSync(tempDraft, draftFile);
      ghiJson(receipt, { signature, scenes: draftAssets.scene_assets });
      fs.rmSync(draftVideo, { force: true });
    }
    if ((await preview.confirmGreybox?.({ file: draftFile, signature })) === false)
      return { greybox: true };
  }

  progress('render', 'Đang dựng cảnh và ảnh bìa ở ' + width + '×' + height);
  const silent = path.join(project, 'silent.mp4');
  const captureFile = path.join(project, 'kiem-khung-hinh.json');
  if (!exists(silent) || !exists(thumbnail) || (full && !exists(captureFile))) {
    const assets = webFiles(project, runtime, width, plan, cues, duration, preview);
    if (assets) {
      ghiJson(path.join(project, 'bo-dung.json'), assets);
      fs.appendFileSync(log, '\nBộ dựng: ' + assets.engine + '\n');
      if (assets.scene_assets) fs.appendFileSync(log, JSON.stringify(assets.scene_assets) + '\n');
    }
    const args = [CAPTURE, project, runtime.kit, ffmpeg, String(width), String(height)];
    if (preview.review && hasWordTiming(plan.skill)) {
      progress('kiem-tra-hinh', 'Đang dựng ảnh kiểm tra từng cảnh trước khi xuất video.');
      await runTool(process.execPath, [...args, 'stills'], project, env, log, 10 * 60000);
      const stills = docJson(captureFile, null);
      if (!stills?.samples?.length || stills.samples.some((s) => s.colors < 12))
        throw new Error('Ảnh kiểm tra thiếu chi tiết hoặc chưa đủ cảnh.');
      const review = await preview.review({ ...stills, passed: true });
      if (!review.passed && preview.allowRevision && review.revisable) return { review };
      args.push('video');
    }
    await runTool(process.execPath, args, project, env, log, 60 * 60000, (out) => {
      const match = /frames (\d+)\/(\d+)/.exec(out);
      if (match)
        progress(
          'render',
          'Đã dựng ' + Math.round((Number(match[1]) / Number(match[2])) * 100) + '% khung hình',
        );
    });
  }
  const foley = path.join(audio, 'foley.wav');
  if (story) storyFoley(foley, plan, storyTimes.spans, duration);
  const musicFile = path.join(here, '..', 'tools', CARTOON, 'bed.opus');
  const music =
    hasWordTiming(plan.skill) && plan.phong_cach?.nhac_nen !== 'tat' && exists(musicFile);
  const mix = music
    ? '[1:a]asplit=2[v][key];[3:a]volume=0.55,afade=t=in:d=0.25,afade=t=out:st=' +
      (duration - 0.7).toFixed(3) +
      ':d=0.7[bed];[bed][key]sidechaincompress=threshold=0.04:ratio=4:attack=12:release=300[duck];' +
      '[v][2:a][duck]amix=inputs=3:duration=first:normalize=0'
    : '[1:a][2:a]amix=inputs=2:duration=first:normalize=0';
  const temp = path.join(project, 'clip.part.mp4');
  await runTool(
    ffmpeg,
    [
      '-nostdin',
      '-v',
      'error',
      '-y',
      '-i',
      silent,
      '-i',
      retimed,
      ...(story
        ? [
            '-i',
            foley,
            ...(music ? ['-stream_loop', '-1', '-i', musicFile] : []),
            '-filter_complex',
            mix + ',loudnorm=I=-14:TP=-1.5:LRA=9[storyaudio]',
          ]
        : []),
      '-map',
      '0:v',
      '-map',
      story ? '[storyaudio]' : '1:a',
      '-c:v',
      'copy',
      ...(story ? [] : ['-af', 'loudnorm=I=-14:TP=-1.5:LRA=9']),
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-t',
      duration.toFixed(6),
      '-movflags',
      '+faststart',
      temp,
    ],
    project,
    env,
    log,
    8 * 60000,
  );
  const info = await thongTin(temp);
  if (
    info.rong !== width ||
    info.cao !== height ||
    !info.co_tieng ||
    Math.abs(info.giay - duration) > 0.11
  )
    throw new Error('Tệp xuất chưa đạt độ phân giải, thời lượng hoặc chưa có tiếng.');
  if (full) {
    const capture = docJson(captureFile, null);
    let probeOutput = '';
    await runTool(
      ffprobe,
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=nb_frames',
        '-of',
        'json',
        temp,
      ],
      project,
      env,
      log,
      20000,
      (out) => {
        probeOutput += out;
      },
    );
    const encodedFrames = Number(JSON.parse(probeOutput).streams?.[0]?.nb_frames);
    const enough =
      encodedFrames === frames &&
      capture?.frames === frames &&
      Array.isArray(capture.samples) &&
      capture.samples.length === storyTimes.checkpoints.length &&
      capture.samples.every(
        (sample, i) =>
          sample.frame === storyTimes.checkpoints[i].frame &&
          sample.colors >= 12 &&
          typeof sample.file === 'string' &&
          exists(path.join(project, 'kiem-tra', path.basename(sample.file))),
      );
    if (!enough)
      throw new Error('Số khung hình bản xuất không khớp hoặc ảnh kiểm tra bị thiếu, quá đơn sắc.');
    ghiJson(qualityFile, {
      passed: true,
      ...info,
      frames,
      subtitles: cues.length,
      ...(cues[0]?.words
        ? {
            shots: storyTimes.spans.reduce((sum, s) => sum + (s.shots?.length || 1), 0),
            words: cues.flatMap((c) => c.words).length,
          }
        : {}),
      samples: capture.samples,
    });
  }
  fs.renameSync(temp, result);
  fs.unlinkSync(silent);
  return { file: result, thumbnail, info };
}

export class LoiDoDaiLoiDoc extends Error {
  constructor(actual, expected) {
    super(
      'Lời đọc thực dài ' +
        actual.toFixed(1) +
        ' giây cho đích ' +
        expected.toFixed(1) +
        ' giây. Cần viết thêm diễn biến hoặc lời phản ứng gắn với hình, không kéo dài đoạn đứng yên.',
    );
  }
}
