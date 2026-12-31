import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { canonicalSkill, TOON } from './clip-animation-skills.mjs';
import { kitRoot } from './clip-toon-plan.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const js = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');

export function threeImportMap(runtime) {
  const three = path.join(runtime.kit, 'node_modules', 'three');
  const moduleFile = path.join(three, 'build', 'three.module.js');
  if (!fs.existsSync(moduleFile)) throw new Error('Thiếu Three.js trong Animation Skills.');
  return (
    '<script type="importmap">' +
    js({
      imports: {
        three: pathToFileURL(moduleFile).href,
        'three/addons/': pathToFileURL(path.join(three, 'examples', 'jsm') + path.sep).href,
      },
    }) +
    '</script>'
  );
}

const ROBLOX = `
const stage = makeStage({ sunFrom: [-4,8,5], sun: 1.65, shadow:[-4,4,5,-4], glow:.17 });
const { scene, camera, render: drawStage } = stage;
camera.fov = 43; camera.updateProjectionMatrix();
function rig(scene) {
  const kid = makeKid({ shirt:'#398e85',pants:'#445176',shoes:'#ba845b',skin:'#dfab8a',hair:['swoop','#2a313c'],sleeveBand:'#bad7b5',face:{freckles:true} });
  kid.root.scale.setScalar(.415);
  scene.add(kid.root);
  return (t,p,turn) => {
    pose(kid,{x:-.76+p*.10,z:.35,yaw:12+p*12,lean:p*8,armR:[30+p*39,17+p*38,14+p*7],head:[p*10,12,turn*14],face:turn>.2?'shock':'focus'});
    return kid.elbowR.localToWorld(new THREE.Vector3(.12,-.51,.18));
  };
}`;
const STORY_PROFILES = {
  roblox: { end: '// #  SCENE', setup: ROBLOX },
  sims: {
    end: '// ------------------------------------------------------------ painted textures',
    setup: 'const drawStage = () => renderer.render(scene,camera);',
  },
  minecraft: {
    end: '// ------------------------------------------------------------ 16x16 procedural textures',
    setup: 'camera.clearViewOffset(); const drawStage = () => renderer.render(scene,camera);',
  },
  'low-poly': {
    end: '// ------------------------------------------------------------ pixel textures',
    setup: `
    const hemi = new THREE.HemisphereLight(0xf6e7d2,0x685062,2.0); scene.add(hemi);
    const light = new THREE.DirectionalLight(0xffe3c0,2.2); light.position.set(-2,7,5); scene.add(light);
    const drawStage = () => renderer.render(scene,camera);
    const decorate = (group) => group.traverse(obj => { if (obj.isMesh && !obj.material.userData.clipRetro) {
      obj.material.flatShading = true; obj.material.userData.clipRetro = true; ps1(obj.material);
    } });`,
  },
  ps2: {
    end: '// ██  SCENE:',
    setup: `
    const stage = new Stage(document.getElementById('c'), { w:432, look:{ ghost:.14, glow:.22, exposure:1.16 } });
    const scene = stage.scene, camera = stage.cam;
    scene.background = new THREE.Color('#302e51');
    scene.fog = new THREE.Fog('#302e51', 7, 18);
    const hemi = new THREE.HemisphereLight(0xcfdeff,0x756780,2.4); scene.add(hemi);
    const light = new THREE.DirectionalLight(0xffdfc0,2.2); light.position.set(-3,6,4); scene.add(light);
    camera.fov = 43; camera.updateProjectionMatrix();
    const drawStage = (t, pose) => stage.render(t, pose, {ghost:.07});`,
  },
};

function styleKit(runtime, skill) {
  const source = path.join(runtime.root, 'skills', skill, 'template.html');
  if (!fs.existsSync(source)) throw new Error('Thiếu template cho skill ' + skill + '.');
  const html = fs.readFileSync(source, 'utf8');
  const start = /<script\s+type=["']module["']\s*>/.exec(html);
  const end = html.indexOf(STORY_PROFILES[skill].end, start?.index);
  if (!start || end < 0) throw new Error('Template ' + skill + ' đã đổi cấu trúc Style Kit.');
  const kit = html.slice(start.index + start[0].length, end);
  return (
    kit.includes('preserveDrawingBuffer: true')
      ? kit
      : kit.replace(
          /antialias: (true|false)(?=[ ,}])/g,
          'preserveDrawingBuffer: true, antialias: $1',
        )
  )
    .replaceAll('__SPEC__', '{"lines":["",""]}')
    .replace(/const W = 1080, H = 1920/g, 'const W = 720, H = 1280')
    .replace('3072, 3072', '1280, 1280');
}

function prepareToon(web, plan) {
  const used = new Set([
    'hero',
    ...plan.canh.flatMap((s) => [s.nhan_vat, s.ban_dien, s.boi_canh, s.vat, s.dich]),
  ]);
  const models = JSON.parse(fs.readFileSync(new URL('models/index.json', kitRoot), 'utf8')).filter(
    (m) => used.has(m.id),
  );
  const copy = (file) => {
    const target = path.join(web, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(new URL(file, kitRoot), target);
  };
  for (const file of [
    'LICENSE',
    'kit/web/THREE_LICENSE.txt',
    'kit/web/people.js',
    'kit/web/toon.js',
    'kit/web/three.js',
  ])
    copy(file);
  for (const m of models) copy('models/' + m.kind + '/' + m.id + '.glb.gz');
  fs.writeFileSync(
    path.join(web, 'toon-models.mjs'),
    'export default ' + JSON.stringify(models) + ';\n',
  );
  for (const name of ['clip-toon-stage.mjs', 'clip-toon-bike.mjs'])
    fs.copyFileSync(path.join(here, name), path.join(web, name));
  fs.writeFileSync(
    path.join(web, 'story-stage.html'),
    '<meta charset="utf-8"><canvas id="c"></canvas><script type="module" src="./clip-toon-stage.mjs"></script>',
  );
  return 'What If Toon Kit · Three.js · ' + models.length + ' mô hình · diễn xuất 3D';
}

export function prepareStoryStage(web, runtime, skillName, duration, plan) {
  const skill = canonicalSkill(skillName);
  if (skill === TOON) return prepareToon(web, plan);
  const importMap = threeImportMap(runtime);
  fs.copyFileSync(
    path.join(here, 'clip-story-3d-scene.mjs'),
    path.join(web, 'clip-story-3d-scene.mjs'),
  );
  const license = path.join(runtime.root, 'LICENSE');
  if (fs.existsSync(license))
    fs.copyFileSync(license, path.join(web, 'LICENCE-animation-skills.txt'));
  if (skill === 'cartoon-3d-short') {
    fs.mkdirSync(path.join(web, skill), { recursive: true });
    for (const name of [
      'toon.mjs',
      'ink.mjs',
      'lensblur.mjs',
      'grade.mjs',
      'postprocessing.mjs',
      'LICENSE',
      'LICENSE-postprocessing.md',
    ])
      fs.copyFileSync(path.join(here, '..', 'tools', skill, name), path.join(web, skill, name));
    for (const name of ['clip-cartoon-stage.mjs', 'clip-cartoon-motion.mjs'])
      fs.copyFileSync(path.join(here, name), path.join(web, name));
    fs.writeFileSync(
      path.join(web, 'story-stage.html'),
      '<meta charset="utf-8">' +
        importMap +
        '<canvas id="c"></canvas><script type="module" src="./clip-cartoon-stage.mjs"></script>',
    );
    return 'Cartoon 3D Short · claude-animated-shorts / Three.js · Toon, Ink, Lens, Grade';
  }
  if (skill === 'zach-3d-films') {
    const source = path.join(runtime.root, 'skills', 'zach-d-films', 'engine', 'src');
    fs.mkdirSync(path.join(web, 'zach'), { recursive: true });
    for (const name of ['main.js', 'human.js', 'materials.js', 'textures.js']) {
      const code = fs.readFileSync(path.join(source, name), 'utf8');
      fs.writeFileSync(
        path.join(web, 'zach', name),
        name === 'main.js' ? code.replace('samples: 4', 'samples: 2') : code,
      );
    }
    fs.writeFileSync(
      path.join(web, 'zach', 'shots.js'),
      `
      import * as THREE from 'three';
      import data from '../story-data.mjs';
      import { buildStoryScene } from '../clip-story-3d-scene.mjs';
      import { makeHuman } from './human.js';
      import { materials } from './materials.js';
      export const CAPTIONS = [], FADES = [], DURATION = data.duration;
      const prior = {};
      export const SHOTS = data.spans.map(({start,end}, i) => {
        const beat = data.plan.canh[i], memory = { ...prior };
        if (beat.dong_tac === 'mo-khoa' || beat.dong_tac === 'khoa-xe') prior['o-khoa'] = beat.trang_thai_cuoi;
        return {start,end,build:({makeStage})=>{
          const scene = makeStage({shadowSize:4});
          const camera = new THREE.PerspectiveCamera(43);
          let character;
          if (!beat.chuyen_may && ['nham-thia','mo-khoa','khoa-xe'].includes(beat.dong_tac)) {
            materials().cloth.color.set('#267d70');
            const an = makeHuman('casual');
            scene.add(an.root);
            character = (t,p,turn) => {
              an.root.position.set(-.77+p*.093,.03,.28);an.root.rotation.y=.20+p*.20;
              an.setPose({chest:[.04+p*.09,0,-p*.08],head:[.04+p*.16,p*.27,-turn*.16],lSh:[-.44-p*.93,0,.44+p*.57],lEl:[-.46+p*.10,0,0],rSh:[.08,0,-.2]});
              an.setMouth(turn*.5);
              return an.j.lWr.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(.048,0,.038));
            };
          }
          const pose = buildStoryScene(scene,camera,beat,character,'zach',memory);
          return {scene,camera,update:(t)=>pose(3*t/(end-start))};
        }};
      });
      window.drawStage = (i, progress) => {
        const {start,end} = data.spans[i];
        window.renderAt(Math.min(end-.00001,start+(end-start)*progress));
        return document.querySelector('#stage canvas');
      };
    `,
    );
    fs.writeFileSync(
      path.join(web, 'story-stage.html'),
      '<meta charset="utf-8">' +
        importMap +
        '<div id="stage"><div id="cap"></div><div id="fade"></div></div><div id="hud"></div><script type="module" src="./zach/main.js"></script>',
    );
    return 'Zack D. Films · Three.js compositor / makeHuman';
  }
  const config = STORY_PROFILES[skill];
  if (!config) throw new Error('Skill chưa có bộ dựng 3D: ' + skill);
  const code =
    styleKit(runtime, skill) +
    `
    import data from './story-data.mjs';
    import { buildStoryScene } from './clip-story-3d-scene.mjs';
    ${config.setup}
    const levels = [];
    const poses = [];
    const prior = {};
    for (const beat of data.plan.canh) {
      const level = new THREE.Group();
      level.visible = false;
      scene.add(level); levels.push(level);
      const character = typeof rig === 'function' && ['nham-thia','mo-khoa','khoa-xe'].includes(beat.dong_tac) ? rig(level) : undefined;
      poses.push(buildStoryScene(level,camera,beat,character,${js(skill)}, { ...prior }));
      if (beat.dong_tac === 'mo-khoa' || beat.dong_tac === 'khoa-xe') prior['o-khoa'] = beat.trang_thai_cuoi;
      if (typeof decorate === 'function') decorate(level);
    }
    window.drawStage = (i, progress) => {
      for (const [j, level] of levels.entries()) level.visible = i === j;
      if (${js(skill)} === 'ps2') drawStage(progress*3, poses[i]);
      else { poses[i](progress*3); drawStage(); }
      return document.querySelector('#c');
    };
  `;
  fs.writeFileSync(path.join(web, 'stage-boot.mjs'), code);
  fs.writeFileSync(
    path.join(web, 'story-stage.html'),
    '<meta charset="utf-8">' +
      importMap +
      '<div id="root" data-duration="' +
      duration +
      '"><canvas id="c" width="720" height="1280"></canvas><div id="cap1"></div><div id="cap2"></div>' +
      '<div id="hud"></div><svg id="words"></svg></div><script type="module" src="stage-boot.mjs"></script>',
  );
  return skill + ' · Animation Skills Style Kit / cảnh gốc Nhịp Clip AI';
}
