const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const { pathToFileURL } = require('node:url');
const { finished } = require('node:stream/promises');

const [project, kit, ffmpeg, widthText, heightText, pass] = process.argv.slice(2);
const width = Number(widthText);
const height = Number(heightText);
const frameRate = 30;
const maxRate = width >= 2000 ? 38_000_000 : width >= 1000 ? 14_000_000 : 6_000_000;
const preferHardware = process.env.LDH_CLIP_NVENC !== '0';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(kit, 'browsers');
const { chromium } = require(path.join(kit, 'node_modules', 'playwright'));

function encoderArgs() {
  const encoders = {
    h264_nvenc: ['-preset', 'p4', '-cq', '19'],
    h264_qsv: ['-preset', 'fast', '-global_quality', '21'],
    h264_amf: ['-usage', 'transcoding', '-qp_i', '20', '-qp_p', '22', '-rc', 'cqp'],
  };
  if (preferHardware) {
    for (const [name, options] of Object.entries(encoders)) {
      const probe = spawnSync(
        ffmpeg,
        [
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          'color=size=' + width + 'x' + height + ':duration=0.07',
          '-frames:v',
          '1',
          '-c:v',
          name,
          ...options,
          '-f',
          'null',
          '-',
        ],
        { timeout: 8000, stdio: 'ignore', windowsHide: true },
      );
      if (probe.status === 0) return ['-c:v', name, ...options];
    }
  }
  return ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19'];
}

async function graphicsInfo(browser) {
  const session = await browser.newBrowserCDPSession();
  try {
    const { gpu } = await session.send('SystemInfo.getInfo');
    const renderer = gpu.auxAttributes?.glRenderer || gpu.devices[0]?.deviceString || '';
    if (renderer) console.log('GPU dựng hình: ' + renderer);
    return (
      gpu.featureStatus?.video_encode === 'enabled' &&
      Boolean(renderer) &&
      !/swiftshader|software|microsoft basic/i.test(renderer)
    );
  } finally {
    await session.detach().catch(() => {});
  }
}

async function openCanvasEncoder(page) {
  return page.evaluate(
    async ({ width, height, frameRate, maxRate }) => {
      if (!window.VideoEncoder || !window.CLIP_DIRECT_CANVAS) return false;
      const config = {
        codec: width >= 2000 ? 'avc1.640034' : 'avc1.640033',
        width,
        height,
        bitrate: maxRate,
        framerate: frameRate,
        hardwareAcceleration: 'prefer-hardware',
        latencyMode: 'quality',
        avc: { format: 'annexb' },
      };
      const { supported } = await VideoEncoder.isConfigSupported(config);
      if (!supported) return false;
      const pending = [];
      let failure;
      const encoder = new VideoEncoder({
        output(chunk) {
          const bytes = new Uint8Array(chunk.byteLength);
          chunk.copyTo(bytes);
          pending.push({ bytes: bytes.toBase64(), timestamp: chunk.timestamp });
        },
        error(error) {
          failure = error;
        },
      });
      encoder.configure(config);
      const canvas = document.querySelector('#c');
      window.encodeClipFrames = async (first, end) => {
        for (let frame = first; frame < end && !failure; frame++) {
          window.drawClipFrame(frame, false);
          const image = new VideoFrame(canvas, {
            timestamp: Math.round((frame * 1e6) / frameRate),
            duration:
              Math.round(((frame + 1) * 1e6) / frameRate) - Math.round((frame * 1e6) / frameRate),
          });
          try {
            encoder.encode(image, { keyFrame: frame % (2 * frameRate) === 0 });
          } finally {
            image.close();
          }
          // Keep the number of pending canvas snapshots bounded at 4K.
          if (encoder.encodeQueueSize >= 5) await encoder.flush();
        }
        if (failure) throw failure;
        await encoder.flush();
        return pending.splice(0);
      };
      window.closeClipEncoder = () => {
        if (encoder.state !== 'closed') encoder.close();
      };
      return true;
    },
    { width, height, frameRate, maxRate },
  );
}

async function streamVideo(input, codec, produce) {
  const video = path.join(project, 'silent.part.mp4');
  const ff = spawn(
    ffmpeg,
    ['-nostdin', '-y', '-v', 'error', ...input, '-i', '-', ...codec, video],
    { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true },
  );
  const closed = once(ff, 'close').then(([code]) => {
    if (code !== 0) throw new Error('FFmpeg exited with code ' + code);
  });
  const written = finished(ff.stdin);
  const write = (data) =>
    new Promise((resolve, reject) => {
      ff.stdin.write(data, (error) => (error ? reject(error) : resolve()));
    });
  const render = async () => {
    await produce(write);
    ff.stdin.end();
  };
  const rendering = render();
  try {
    await Promise.all([rendering, closed, written]);
    fs.renameSync(video, path.join(project, 'silent.mp4'));
  } catch (error) {
    ff.stdin.destroy();
    ff.kill();
    await Promise.allSettled([rendering, closed, written]);
    throw error;
  }
}

async function encodeCanvas(page, frames) {
  if (!(await openCanvasEncoder(page))) return false;
  try {
    await streamVideo(
      ['-fflags', '+genpts', '-r', String(frameRate), '-f', 'h264'],
      ['-c:v', 'copy'],
      async (write) => {
        for (let first = 0; first < frames; first += 15) {
          const end = Math.min(frames, first + 15);
          const batch = await page.evaluate(
            ([first, end]) => window.encodeClipFrames(first, end),
            [first, end],
          );
          if (batch.length !== end - first) throw new Error('Bộ mã hóa GPU làm thiếu khung hình.');
          for (const [offset, chunk] of batch.entries()) {
            if (chunk.timestamp !== Math.round(((first + offset) * 1e6) / frameRate))
              throw new Error('Thứ tự khung hình GPU không khớp.');
            await write(Buffer.from(chunk.bytes, 'base64'));
          }
          if (end % 150 === 0 || end === frames) console.log('frames ' + end + '/' + frames);
        }
      },
    );
    console.log('Mã hóa MP4: H.264 WebCodecs (ưu tiên bộ mã hóa GPU, truyền trực tiếp từ canvas).');
    return true;
  } finally {
    await page.evaluate(() => window.closeClipEncoder?.()).catch(() => {});
  }
}

async function capture() {
  const args = [
    '--allow-file-access-from-files',
    '--enable-gpu',
    '--enable-unsafe-swiftshader',
    ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
  ];
  const browser = await chromium
    .launch({ channel: 'chrome', args })
    .catch(() => chromium.launch({ channel: 'msedge', args }))
    .catch(() => chromium.launch({ args }));
  try {
    const hardware = await graphicsInfo(browser).catch(() => false);
    const page = await browser.newPage({
      viewport: { width: 1080, height: 1920 },
      deviceScaleFactor: width / 1080,
    });
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await page.goto(pathToFileURL(path.join(project, 'web', 'clip.html')).href);
    await page
      .waitForFunction(() => window.TOTAL_FRAMES > 0, null, { timeout: 45000 })
      .catch((error) => {
        throw errors.length ? new Error(errors[0]) : error;
      });
    if (await page.evaluate(() => window.CLIP_INSERT?.event === true))
      await page.waitForFunction(
        () => document.querySelector('#insert')?.contentWindow?.CLIP_INSERT_READY,
        null,
        { timeout: 45000 },
      );
    await page.evaluate(() => {
      const sample = 'Đạp xe ở đường dốc';
      const insertFonts = document.querySelector('#insert')?.contentDocument.fonts;
      return Promise.all([
        document.fonts.load('800 42px ClipPoppins', sample),
        document.fonts.load('700 42px ClipPoppins', sample),
        ...[400, 500, 700].map((weight) => insertFonts?.load(weight + ' 42px ClipPoppins', sample)),
      ]);
    });
    const details = await page.evaluate(() => ({
      frames: window.TOTAL_FRAMES,
      canvas: [document.querySelector('#c').width, document.querySelector('#c').height],
      insert: window.CLIP_INSERT,
      checkpoints: window.CLIP_CHECKPOINTS,
    }));
    if (details.canvas[0] !== width || details.canvas[1] !== height)
      throw new Error('Canvas size does not match the requested resolution.');
    if (pass !== 'preview') {
      await page.evaluate(() => window.drawClipCover());
      await page.locator('#c').screenshot({
        path: path.join(project, 'thumbnail.jpg'),
        type: 'jpeg',
        quality: 91,
        scale: 'css',
      });
      if (errors.length) throw new Error(errors[0]);
      await page.evaluate(() => window.finishClipCover?.());
    }
    if (details.checkpoints && pass !== 'video' && pass !== 'preview') {
      const dir = path.join(project, 'kiem-tra');
      fs.mkdirSync(dir, { recursive: true });
      const samples = [];
      for (const { frame, scene } of details.checkpoints) {
        const check = await page.evaluate((i) => window.drawStoryCheck(i), frame);
        if (errors.length) throw new Error(errors[0]);
        const file = 'frame-' + String(frame).padStart(5, '0') + '.jpg';
        fs.writeFileSync(path.join(dir, file), Buffer.from(check.image.split(',')[1], 'base64'));
        samples.push({
          file,
          frame,
          scene,
          seconds: frame / 30,
          colors: check.colors,
          metrics: check.metrics,
        });
      }
      fs.writeFileSync(
        path.join(project, 'kiem-khung-hinh.json'),
        JSON.stringify({ frames: details.frames, samples }, null, 2),
      );
    }

    if (pass === 'stills') return;
    if (hardware && preferHardware) {
      try {
        if (await encodeCanvas(page, details.frames)) return;
      } catch (error) {
        if (errors.length) throw new Error(errors[0]);
        console.log('Mã hóa trực tiếp từ canvas chưa dùng được: ' + error.message);
      }
    }
    const encoder = encoderArgs();
    console.log(
      'Mã hóa MP4: ' +
        {
          h264_nvenc: 'NVIDIA NVENC',
          h264_qsv: 'Intel Quick Sync',
          h264_amf: 'AMD AMF',
          libx264: 'CPU (libx264)',
        }[encoder[1]] +
        ' · khung ghép JPEG.',
    );
    await streamVideo(
      ['-f', 'image2pipe', '-framerate', String(frameRate), '-c:v', 'mjpeg'],
      [
        ...encoder,
        '-maxrate',
        String(maxRate),
        '-bufsize',
        String(maxRate),
        '-pix_fmt',
        'yuv420p',
        '-threads',
        '6',
      ],
      async (write) => {
        for (let i = 0; i < details.frames; i++) {
          const draw = await page.evaluate((frame) => window.drawClipFrame(frame), i);
          if (errors.length) throw new Error(errors[0]);
          const jpg = draw
            ? Buffer.from(draw.split(',')[1], 'base64')
            : await page.screenshot({ type: 'jpeg', quality: 89, scale: 'device' });
          await write(jpg);
          if (i % 150 === 0 || i === details.frames - 1)
            console.log('frames ' + (i + 1) + '/' + details.frames);
        }
      },
    );
  } finally {
    await browser.close();
  }
}

capture().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
