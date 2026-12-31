import Studio from './studio/dung-video.cjs';

const catalog = (items) =>
  Object.fromEntries(
    Object.entries(items).map(([id, value]) => [id, Array.isArray(value) ? value[0] : value]),
  );
export const EFFECTS = {
  chu_vao: catalog(Studio.ANIM_IN),
  chu_ra: catalog(Studio.ANIM_OUT),
  chu_lap: catalog(Studio.ANIM_LOOP),
  phu_de: catalog(Studio.ANIM_IN),
  chuyen_canh: catalog(Studio.TRANSITIONS),
  hieu_ung: { none: 'Không', ...catalog(Studio.EFFECTS) },
  mau_hinh: catalog(Studio.FILTERS),
  khong_gian: { '2d': 'Hoạt hình 2D', '3d': 'Vật thể 3D có chiều sâu' },
  nhac_nen: { auto: 'Tự động', tat: 'Tắt nhạc nền' },
  cach_doc: { cau: 'Từng câu', cum: 'Từng cụm ngắn', karaoke: 'Nhấn theo nhịp đọc' },
  nen_chu: { hop: 'Hộp tối', vien: 'Viền đậm', trong: 'Chữ có bóng' },
  vi_tri: { tren: 'Trên', giua: 'Giữa', duoi: 'Dưới' },
};
export const DEFAULT_FX = {
  chu_vao: 'slide-up',
  chu_ra: 'fade',
  chu_lap: 'none',
  phu_de: 'pop',
  chuyen_canh: 'hoa-tron',
  hieu_ung: 'zoom-cham',
  mau_hinh: 'none',
  khong_gian: '2d',
  cach_doc: 'cau',
  nhac_nen: 'auto',
  nen_chu: 'hop',
  vi_tri: 'duoi',
  mau_chu: '#FFFFFF',
  mau_nhan: '#FFE14D',
  mau_nen: '#142632',
  co_chu: 48,
  co_tieu_de: 78,
  giay_canh: 3,
};
const ranges = {
  co_chu: [32, 72],
  co_tieu_de: [48, 104],
  giay_canh: [1, 8],
  toc_do_doc: [0.9, 1.18],
};
const colorKeys = ['mau_chu', 'mau_nhan', 'mau_nen'];
export const FX_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ...Object.fromEntries(
      Object.entries(EFFECTS).map(([key, list]) => [
        key,
        { type: 'string', enum: Object.keys(list) },
      ]),
    ),
    ...Object.fromEntries(
      colorKeys.map((key) => [key, { type: 'string', description: 'Màu #RRGGBB' }]),
    ),
    ...Object.fromEntries(
      Object.entries(ranges).map(([key, [min, max]]) => [
        key,
        { type: 'number', description: 'Từ ' + min + ' đến ' + max },
      ]),
    ),
  },
  required: [...Object.keys(DEFAULT_FX), 'toc_do_doc'],
};
export function validateFx(value) {
  if (!value || typeof value !== 'object') throw new Error('Thiếu thông số phong cách.');
  const result = {};
  for (const [key, list] of Object.entries(EFFECTS)) {
    const selected = key === 'nhac_nen' ? (value[key] ?? DEFAULT_FX[key]) : value[key];
    if (!Object.hasOwn(list, selected)) throw new Error('Hiệu ứng chưa hỗ trợ ở mục ' + key + '.');
    result[key] = selected;
  }
  for (const key of colorKeys) {
    if (typeof value[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(value[key]))
      throw new Error('Màu chữ phải dùng mã #RRGGBB.');
    result[key] = value[key].toUpperCase();
  }
  for (const [key, [min, max]] of Object.entries(ranges)) {
    if (
      key === 'toc_do_doc' &&
      (value[key] === undefined || value[key] === '' || value[key] === null)
    )
      continue;
    const n = Number(value[key]);
    if (!Number.isFinite(n) || n < min || n > max) throw new Error('Kiểm tra giá trị ' + key + '.');
    result[key] =
      key === 'toc_do_doc'
        ? Math.round(n * 100) / 100
        : key === 'giay_canh'
          ? Math.round(n * 10) / 10
          : Math.round(n);
  }
  return result;
}

export function catalogForAi() {
  return Object.entries(EFFECTS)
    .map(
      ([key, list]) =>
        key +
        ' ' +
        Object.entries(list)
          .map(([id, name]) => id + ' (' + name + ')')
          .join(', '),
    )
    .join('\n');
}
