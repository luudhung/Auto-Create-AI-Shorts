import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const folder = path.join(root, 'outputs', 'nap-cong-greybox');
if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
  process.env.LDH_CLIP_RUNTIME_DIR ??= path.join(
    process.env.LOCALAPPDATA,
    'LuuDinhHungClipAI',
    'clip-runtime',
  );
}
const { dungClip } = await import('../app/src/clip-render.mjs');
const { caiDatClip } = await import('../app/src/clip-settings.mjs');
fs.mkdirSync(folder, { recursive: true });
const { locate } = { locate: (x, y, z) => ({ x, y, z }) };
const part = (hinh, mau, x, y, z, rong, cao, sau, goc = 0) => ({
  hinh,
  mau,
  x,
  y,
  z,
  rong,
  cao,
  sau,
  goc,
});

const wheel = {
  ten: 'banh-truoc',
  chi_tiet: [
    part('vong', '#202633', 0, 0, 0, 0.69, 0.69, 0.19),
    part('vong', '#F9B832', 0, 0, 0.008, 0.62, 0.62, 0.1),
    ...[0, 45, 90, 135].map((angle) =>
      part('hop', '#C3D1D6', 0, 0, 0.007, 0.011, 0.58, 0.012, angle),
    ),
    part('cau', '#698697', 0, 0, 0, 0.09, 0.09, 0.076),
    part('cau', '#FFBC3D', 0, 0, 0.041, 0.034, 0.034, 0.014),
    part('hop', '#E6C075', 0.045, 0.27, 0.018, 0.012, 0.033, 0.012, 16),
  ],
};
const road = {
  ten: 'luoi-va-mep',
  chi_tiet: [
    part('hop', '#313641', 0, -0.095, 0.01, 1.52, 0.04, 0.88),
    part('hop', '#5E6B72', 0, 0, -0.32, 1.52, 0.15, 0.22),
    part('hop', '#7F888D', 0, 0, 0.345, 1.52, 0.15, 0.21),
    part('hop', '#7F888D', -0.64, 0, 0.015, 0.24, 0.15, 0.56),
    part('hop', '#7F888D', 0.64, 0, 0.015, 0.24, 0.15, 0.56),
    part('hop', '#4B6875', 0, 0, -0.19, 1.04, 0.15, 0.043),
    part('hop', '#597480', 0, 0, 0.165, 1.04, 0.15, 0.075),
    part('hop', '#7593A0', 0, 0, 0.007, 1.04, 0.15, 0.035),
    ...[-0.34, -0.11, 0.11, 0.34].map((x) =>
      part('hop', '#73929C', x, 0, -0.087, 0.046, 0.15, 0.17),
    ),
  ],
};
const slot = locate(-0.11, -0.057, 0.085);
const mesh = locate(-0.11, 0.095, -0.1);
const laneStart = locate(-0.36, 0.095, 0.335);
const laneEnd = locate(0.35, 0.095, 0.335);
const beat = (giay, dong_tac, may_quay, chuyen_may, moc, loi_doc, hinh_chinh, opts = {}) => ({
  giay,
  dong_tac,
  may_quay,
  chuyen_may,
  moc,
  loi_doc,
  hinh_chinh,
  boi_canh: 'cua-hang',
  vat: 'banh-truoc',
  dich: 'luoi-va-mep',
  truc: 'y',
  nhan_vat: 'An',
  dao_cu: ['banh-truoc', 'luoi-va-mep'],
  bieu_cam: 'neutral',
  am_thanh: 'none',
  tu_cat: '',
  may_phu: '',
  ...opts,
});
const scenes = [
  beat(
    3.4,
    'lap',
    'can-xe',
    'giu-may',
    'mắc',
    'Ô lưới nhỏ thế này, sao bánh xe vẫn mắc?',
    'Tay hạ bánh thẳng đứng vào khe ở mép trước. Giữ khung đủ thấy lưới bên cạnh.',
    { diem_dich: slot, am_thanh: 'go-kim-loai' },
  ),
  beat(
    4.2,
    'tro',
    'can-xe',
    'tien-gan',
    'che',
    'Nhìn vành vàng này. Mép sắt đã che mất một đoạn ở dưới.',
    'Giữ bánh trong khe, lấy nét cung vành vàng bị mép sắt che.',
  ),
  beat(
    3.4,
    'tach',
    'rong',
    'truot-ngang',
    'nhấc',
    'An nhấc bánh lên. Mình thử lại ngay trên mô hình này nhé.',
    'Góc rộng thấy An và tỉ lệ bánh, rồi chuyển qua vai thấy rõ vị trí vừa rút bánh.',
    { tu_cat: 'thử', may_phu: 'qua-vai' },
  ),
  beat(
    4.0,
    'cham',
    'can-xe',
    'giu-may',
    'hạ',
    'Lần này, An hạ bánh ngay giữa lưới. Lốp dừng trên thanh sắt.',
    'Bánh chuyển sang lưới rồi hạ tới thanh ngang, toàn bộ vòng bánh nằm cao hơn so với cảnh đầu.',
    { diem_dich: mesh, am_thanh: 'go-kim-loai' },
  ),
  beat(
    4.6,
    'tro',
    'tu-tren',
    'tien-gan',
    'ngang',
    'Nhìn từ trên, các thanh ngang chia lưới thành từng ô ngắn. Đây là chỗ đỡ lốp.',
    'Thấy nhịp các thanh bắc ngang giữa lưới cạnh điểm lốp đang tì.',
  ),
  beat(
    4.5,
    'nhac',
    'qua-vai',
    'tien-gan',
    'Nhấc',
    'Nhấc bánh lên một chút, bạn sẽ thấy một khe dài nằm sát mép, ngay cạnh lưới.',
    'Nhấc bánh rồi đổi xuống góc trên, nơi thấy rãnh dài cạnh các ô.',
    { tu_cat: 'khe', may_phu: 'tu-tren' },
  ),
  beat(
    4.2,
    'lap',
    'can-xe',
    'giu-may',
    'thấp',
    'Đặt lại vào khe, lốp xuống thấp hơn. Mép sắt lại che một phần vành vàng.',
    'Bánh đi vào rãnh thật ở mép và được che khuất phía dưới, giữ nhịp để so sánh.',
    { diem_dich: slot, am_thanh: 'go-kim-loai' },
  ),
  beat(
    4.1,
    'tro',
    'tu-tren',
    'tien-gan',
    'cạnh',
    'Hai chỗ chỉ cách nhau một đoạn ngắn. Một bên là ô lưới, một bên là khe chạy dọc cạnh nắp.',
    'Khung trên giữ đồng thời vòng bánh ở khe và các ô ngắn bên cạnh.',
  ),
  beat(
    3.5,
    'tach',
    'trung',
    'truot-ngang',
    'rút',
    'An rút bánh lên để thử dải phẳng bên cạnh khung sắt.',
    'Rút bánh theo phương thẳng đứng. Đổi góc để thấy dải phẳng ngay bên ngoài khung.',
    { tu_cat: 'phẳng', may_phu: 'tu-tren' },
  ),
  beat(
    3.9,
    'dat',
    'can-xe',
    'tien-gan',
    'đặt',
    'An đặt bánh xuống đầu dải phẳng. Bánh đang nằm ngoài khung, ngay trên mặt đường.',
    'Bánh hạ xuống và dừng ở đầu làn phẳng, phía trước khe.',
    { diem_dich: laneStart },
  ),
  beat(
    4.5,
    'lan',
    'qua-vai',
    'truot-ngang',
    'lăn',
    'Đẩy nhẹ, bánh lăn dọc theo dải phẳng. Thấy toàn bộ vành vàng từ đầu tới cuối.',
    'Bánh quay quanh trục và đi thẳng trên dải xám, ngoài mép nắp.',
    { truc: 'x', diem_dich: laneEnd, am_thanh: 'banh-quay' },
  ),
  beat(
    4.5,
    'tro',
    'tu-tren',
    'giu-may',
    'viền',
    'Lần tới gặp nắp cống, nhìn cả mặt lưới lẫn đường viền. Chỗ cần để ý có thể nằm ngay ở mép.',
    'Nhìn cả nắp và làn bánh đã đi, rãnh nằm chính giữa hai phần.',
  ),
];
const plan = {
  skill: 'cartoon-3d-short',
  co_dao_dien_hinh: true,
  toc_do_doc: 1.06,
  phong_cach: {
    nhac_nen: 'tat',
    cach_doc: 'karaoke',
    mau_chu: '#FFFFFF',
    mau_nhan: '#FFD447',
  },
  bang_mau: 'ocean',
  mo_hinh: [wheel, road],
  canh: scenes,
  chu_de: 'Vì sao bánh xe mắc ở mép nắp cống?',
  anh_bia: { chu: 'Bánh mắc ở đâu?' },
};
fs.writeFileSync(path.join(folder, 'ke-hoach.json'), JSON.stringify(plan, null, 2));
const final = process.argv.includes('--final');
const settings = {
  ...caiDatClip(),
  giay_tu: 45,
  giay_den: 54,
  do_phan_giai: '4k',
};
let last;
const media = await dungClip(
  plan,
  settings,
  folder,
  (stage, note) => {
    if (note !== last) console.log(stage, note);
    last = note;
  },
  {
    confirmGreybox: ({ file }) => {
      console.log('GREYBOX', file);
      return final;
    },
  },
);
if (final) assert.equal(media.info?.rong, 2160);
else assert.equal(media.greybox, true);
console.log(JSON.stringify(media));
