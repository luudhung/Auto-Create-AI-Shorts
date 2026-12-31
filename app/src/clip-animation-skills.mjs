import { STORY } from './clip-story-plan.mjs';

export const CARTOON = 'cartoon-3d-short';
export const TOON = 'what-if-toon-kit';
export const hasWordTiming = (skill) => skill === TOON || skill === CARTOON;

// Tên hiển thị, phương thức dựng, và phạm vi cho AI từ cùng một danh mục.
export const animations = {
  'stick-figure': { label: 'Stick Figure', mode: 'stick' },
  [STORY]: { label: 'Hanoibike Story', mode: 'story' },
  [TOON]: { label: 'What If Toon Kit · Hoạt hình 3D', mode: 'story3d' },
  [CARTOON]: { label: 'Cartoon 3D Short · Nhân vật 2D trong cảnh 3D', mode: 'story3d' },
  'zach-3d-films': { label: 'Zack 3D Films', mode: 'story3d' },
  roblox: { label: 'Roblox', mode: 'story3d' },
  'low-poly': { label: 'Low Poly', mode: 'story3d' },
  minecraft: { label: 'Minecraft · Voxel', mode: 'story3d' },
  ps2: { label: 'PS2 · Retro 3D', mode: 'story3d' },
  sims: { label: 'Sims · Mô phỏng đời sống', mode: 'story3d' },
  anthropic: {
    label: 'Anthropic',
    mode: 'insert',
    duration: 4.4,
    guide: 'phong cảnh liên tiếp, hành trình và chuyển môi trường',
  },
  breakdown: {
    label: 'Breakdown',
    mode: 'graphic',
    guide: 'tách từng lớp vật thể để giải thích kết cấu',
  },
  'dan-koe': {
    label: 'Dan Koe',
    mode: 'insert',
    duration: 4.2,
    guide: 'lựa chọn, sơ đồ phân nhánh',
  },
  graph: { label: 'Graph', mode: 'insert', duration: 4.2, guide: 'chuỗi số liệu có nguồn' },
  kurzgesagt: {
    label: 'Kurzgesagt',
    mode: 'graphic',
    guide: 'vector, đối chiếu hình dạng và kích thước',
  },
  'map-route': {
    label: 'Map Route',
    mode: 'insert',
    duration: 4,
    guide: 'tuyến đường sơ đồ, hành trình, các mốc dừng',
  },
  'minimalistic-graphics': {
    label: 'Minimalistic Graphics',
    mode: 'insert',
    duration: 4.2,
    guide: 'các bước thực hiện',
  },
  vox: { label: 'Vox', mode: 'graphic', guide: 'cắt dán biên tập và đối chiếu bằng chứng' },
};
export const SKILLS = {
  'tu-dong': 'Tự chọn theo chủ đề',
  ...Object.fromEntries(Object.entries(animations).map(([id, item]) => [id, item.label])),
  'zach-d-films': 'Zack 3D Films · Zach D. Films',
};
export const canonicalSkill = (skill) => (skill === 'zach-d-films' ? 'zach-3d-films' : skill);
export const animationFor = (skill) =>
  Object.hasOwn(animations, canonicalSkill(skill)) ? animations[canonicalSkill(skill)] : undefined;
export const isStorySkill = (skill) => animationFor(skill)?.mode?.startsWith('story') === true;
export const automaticSkills = Object.keys(animations).filter((id) => !isStorySkill(id));
