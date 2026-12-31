import { LoiCanhStory, sounds } from './clip-story-plan.mjs';
import { wordIndex } from './clip-toon-plan.mjs';

const sets = ['ban-lam-viec', 'cua-hang', 'ngoai-troi'];
const angles = ['rong', 'trung', 'can-xe', 'tu-tren', 'qua-vai', 'can-mat'];
const moves = ['tien-gan', 'truot-ngang', 'giu-may'];
const motions = [
  'nhac',
  'dat',
  'xoay',
  'keo',
  'day',
  'lan',
  'an',
  'tha',
  'so-sanh',
  'tro',
  'phan-ung',
  'cham',
  'lap',
  'tach',
];
const axes = ['x', 'y', 'z'];
const shapes = ['hop', 'tru', 'cau', 'vong', 'non'];
const faces = ['neutral', 'stern', 'shock', 'grin', 'nervous', 'relief'];
const number = { type: 'number' };
const str = (description) => ({ type: 'string', description });
const one = (values) => ({ type: 'string', enum: values });
const list = (items) => ({ type: 'array', items });
const obj = (properties) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const part = obj({
  hinh: one(shapes),
  mau: str('Màu #RRGGBB'),
  x: number,
  y: number,
  z: number,
  rong: number,
  cao: number,
  sau: number,
  goc: number,
});
export const cartoonFields = {
  mo_hinh: list(obj({ ten: str('Tên đạo cụ ngắn, duy nhất'), chi_tiet: list(part) })),
  canh: list(
    obj({
      giay: number,
      boi_canh: one(sets),
      vat: str('Tên đạo cụ chính trong mo_hinh'),
      dich: str('Tên đạo cụ thứ hai để tương tác. Để trống nếu chỉ dùng một vật.'),
      truc: one(axes),
      diem_dich: {
        description: 'Điểm đáy đạo cụ sẽ tới. Tính bằng mét từ tâm của vật đích đã căn giữa.',
        anyOf: [{ type: 'null' }, obj({ x: number, y: number, z: number })],
      },
      dong_tac: one(motions),
      may_quay: one(angles),
      chuyen_may: one(moves),
      moc: str('Một từ duy nhất trong câu để căn thao tác.'),
      tu_cat: str('Một từ duy nhất ở giữa câu để đổi góc, hoặc rỗng.'),
      may_phu: one(['', 'rong', 'trung', 'can-xe', 'tu-tren', 'qua-vai']),
      bieu_cam: one(faces),
      am_thanh: one(sounds),
      hinh_chinh: str('Chi tiết hoặc thay đổi thấy được'),
      loi_doc: str('Lời kể tiếng Việt'),
    }),
  ),
};
export const cartoonCatalog = [
  'Tạo 1–4 đạo cụ nguyên bản, mỗi vật gồm 2–12 khối có màu và hình dáng đặc trưng. Thiết kế một lần trong mo_hinh; cảnh gọi đúng tên, giữ kích thước và màu. Chọn kích thước tương đối đúng với nhân vật và nhau, ví dụ bánh xe đạp người lớn ngoài đời đường kính khoảng 0,60–0,74 m tùy loại. Nếu dùng mô hình thu nhỏ, chính lời đọc phải nói rõ đó là mô hình.',
  'Đơn vị mét, gốc tại giữa vật. x sang phải, y lên trên, z hướng về người xem. Tâm từng khối trong khoảng -0.8 đến 0.8. Kích thước rong, cao, sau từ 0.01 đến 1.6. goc là độ nghiêng quanh trục Z, -180 đến 180. Vòng nằm trong mặt phẳng XY, trụ và nón dựng theo Y. Đặt chi tiết mặt trước ở z dương. Chọn màu tương phản.',
  'An ở bên trái. Máy can-xe là cận đạo cụ, can-mat dành riêng cho phan-ung. Dùng cùng một bối cảnh suốt câu chuyện. Nhac và dat thay đổi độ cao, xoay đổi mặt nhìn, day và keo đi theo trục đã chọn. Day dọc X tiến sang phải, dọc Z đi ra xa người xem, dọc Y đi xuống; keo ngược lại. Lan dùng trục X, đặt bánh trong mặt phẳng XY. An hạ nhẹ, tha rơi xuống bàn, tro đưa tay chỉ. Giữ trạng thái của vật qua các cảnh.',
  'Khi hai vật tương tác, ghi tên vật thứ hai ở dich. Dùng cham để cho vật chạm mép rồi dừng, lap để đưa vật vào giữa vật đích, tach để rút ra theo cùng trục. Chọn truc x cho ngang, y cho trên xuống, z cho trước sau. So-sanh cần hai vật. Nếu chỉ có một vật thì dich rỗng. Lồng ghép ít nhất một lần thử và kết quả nhìn thấy, tránh liên tục chỉ tay vào vật. Không mô tả vật tự đổi hình dạng hay hành động ngoài khả năng dựng.',
  'Dùng diem_dich với cham, lap, dat hoặc lan khi cần một vị trí chính xác trên vật dich. x, y, z tính bằng mét từ tâm đã căn giữa của vật đích, y là độ cao mặt đỡ hoặc đáy lốp sẽ tới trong khe. Cham và lap có vật đích phải đưa tọa độ rõ. Điểm trên ô lưới và điểm trong khe phải khác nhau. Dùng null nếu không có điểm tiếp xúc đã định. Tach rút khỏi vị trí vừa chạm hoặc lắp.',
  'Khi lời đọc mô tả một kết quả, chọn một cảnh thấy được kết quả ấy trước khi cắt. Dựng mặt đường và nắp cùng một mô hình nếu chúng cần liền mặt. Tạo khoảng trống thật cho vật đi vào và chọn góc xéo nhìn được đáy lốp. Nếu toàn bộ bối cảnh là mô hình ở tiệm, lời đọc phải diễn giải trên mô hình. Đừng kể rằng An đã ra đường, phanh hay ngoái lại nếu hình chỉ có tay đẩy bánh trên bàn.',
  'Đặt moc vào từ chính của hành động. Ở câu dài chọn tu_cat ở giữa câu và may_phu khác may_quay, đổi góc theo chi tiết cần lộ. Mỗi từ mốc phải xuất hiện đúng một lần trong loi_doc. Để tu_cat và may_phu rỗng ở câu ngắn hoặc cảnh phản ứng. Ít nhất nửa số câu cần đổi góc.',
  JSON.stringify({ sets, angles, moves, motions, shapes, faces, sounds }),
].join('\n');

export function normalizeCartoon(input) {
  const fail = (text) => {
    throw new LoiCanhStory(text);
  };
  const inRange = (v, low, high) => Number.isFinite(v) && v >= low && v <= high;
  const text = (v, length) =>
    typeof v === 'string' && v.trim() && v.length <= length && !/[<>\x00-\x1f]/.test(v);
  const names = new Set();
  if (!Array.isArray(input.mo_hinh) || !inRange(input.mo_hinh.length, 1, 4))
    fail('Chọn 1–4 đạo cụ để kể chuyện.');
  for (const item of input.mo_hinh) {
    if (
      !text(item?.ten, 40) ||
      names.has(item.ten) ||
      !Array.isArray(item.chi_tiet) ||
      !inRange(item.chi_tiet.length, 2, 12)
    )
      fail('Đạo cụ cần tên riêng và 2–12 chi tiết.');
    names.add(item.ten);
    for (const block of item.chi_tiet) {
      if (
        !shapes.includes(block?.hinh) ||
        !/^#[\da-f]{6}$/i.test(block.mau) ||
        ![block.x, block.y, block.z].every((v) => inRange(v, -0.8, 0.8)) ||
        ![block.rong, block.cao, block.sau].every((v) => inRange(v, 0.01, 1.6)) ||
        !inRange(block.goc, -180, 180)
      )
        fail('Kiểm tra màu, hình, vị trí và kích thước của ' + item.ten);
    }
  }
  if (!Array.isArray(input.canh) || !inRange(input.canh.length, 5, 20)) fail('Cần 5–20 cảnh.');
  const scenes = input.canh.map((s, i) => {
    if (
      !s ||
      !names.has(s.vat) ||
      s.boi_canh !== input.canh[0].boi_canh ||
      !sets.includes(s.boi_canh) ||
      !angles.includes(s.may_quay) ||
      !moves.includes(s.chuyen_may) ||
      !faces.includes(s.bieu_cam) ||
      !sounds.includes(s.am_thanh) ||
      !motions.includes(s.dong_tac) ||
      (s.dich && (!names.has(s.dich) || s.dich === s.vat)) ||
      (s.truc !== undefined && !axes.includes(s.truc)) ||
      (s.dong_tac === 'lan' && s.truc !== 'x') ||
      (['cham', 'lap', 'tach'].includes(s.dong_tac) && (!s.dich || !axes.includes(s.truc))) ||
      !inRange(s.giay, 1.5, 10) ||
      !text(s.loi_doc, 180) ||
      !text(s.hinh_chinh, 240) ||
      (s.may_quay === 'can-mat') !== (s.dong_tac === 'phan-ung') ||
      (s.dong_tac === 'so-sanh' && names.size < 2)
    )
      fail('Cảnh ' + (i + 1) + ' cần đúng đạo cụ, hành động, lời kể và góc máy.');
    if (
      (s.diem_dich === null && ['cham', 'lap'].includes(s.dong_tac)) ||
      (s.diem_dich != null &&
        (!s.dich ||
          !['cham', 'lap', 'dat', 'lan'].includes(s.dong_tac) ||
          !axes.every((axis) => inRange(s.diem_dich[axis], -1.6, 1.6))))
    )
      fail('Cảnh ' + (i + 1) + ' cần điểm tiếp xúc hợp lệ trên đúng vật đích.');
    if (
      s.moc !== undefined &&
      (typeof s.moc !== 'string' || !s.moc || wordIndex(s.loi_doc, s.moc) < 0)
    )
      fail('Cảnh ' + (i + 1) + ' cần mốc hành động là một từ duy nhất trong câu.');
    if (s.tu_cat || s.may_phu) {
      const cut = typeof s.tu_cat === 'string' ? wordIndex(s.loi_doc, s.tu_cat) : -1;
      if (
        cut < 1 ||
        cut >= s.loi_doc.split(/\s+/).length - 1 ||
        !angles.includes(s.may_phu) ||
        s.may_phu === s.may_quay ||
        s.may_phu === 'can-mat' ||
        s.dong_tac === 'phan-ung'
      )
        fail('Cảnh ' + (i + 1) + ' cần điểm cắt ở giữa câu và góc máy phụ phù hợp.');
    }
    return { ...s, nhan_vat: 'An', dao_cu: s.dich ? [s.vat, s.dich] : [s.vat] };
  });
  return scenes;
}
