import fs from 'node:fs';
import { TOON } from './clip-animation-skills.mjs';
import { LoiCanhStory, sounds } from './clip-story-plan.mjs';

export const kitRoot = new URL('../tools/' + TOON + '/', import.meta.url);
const models = JSON.parse(fs.readFileSync(new URL('models/index.json', kitRoot), 'utf8'));
const actors = [
  'hero',
  'hoodie_kid',
  'robot',
  'boss',
  'doug',
  'friend_beanie',
  'friend_red',
  'girl',
  'kofi',
  'lin',
  'maya',
  'mom',
  'omar',
  'raj',
  'rosa',
  'tess',
];
const sets = [
  'town_street',
  'garage',
  'house_front',
  'lake_shore',
  'studio',
  'cafe',
  'gym',
  'bedroom',
  'living',
];
const props = models.filter((m) => m.kind === 'props').map((m) => m.id);
const bike = 'xe-dap';
const bikeActions = [
  'quay-banh',
  'quay-cham',
  'dung-banh',
  'bam-chuong',
  'nhin-banh',
  'chi-banh',
  'chi-the',
  'go-the',
  'quay-lai',
  'gio-the',
];
const actions = [
  'nghe',
  'cuoi',
  'nhin',
  'chi',
  'nhac',
  'dat',
  'xoay',
  'day',
  'keo',
  'phan-ung',
  'so-sanh',
  'vay',
  ...bikeActions,
];
const angles = [
  'rong',
  'trung',
  'can-mat',
  'ban-dien',
  'can-vat',
  'qua-vai',
  'tu-tren',
  'can-xe',
  'can-chuong',
  'can-the',
];
const moves = ['tien-gan', 'truot-ngang', 'giu-may', 'lui-ra'];
const faces = ['neutral', 'happy', 'surprised', 'smirk', 'sad', 'sleepy', 'think'];
const one = (values) => ({ type: 'string', enum: values });
const text = (description) => ({ type: 'string', description });
export const toonFields = {
  canh: {
    type: 'array',
    items: {
      type: 'object',
      additionalProperties: false,
      required: [
        'giay',
        'boi_canh',
        'nhan_vat',
        'ban_dien',
        'vat',
        'dich',
        'dong_tac',
        'bieu_cam',
        'may_quay',
        'chuyen_may',
        'moc',
        'tu_cat',
        'may_phu',
        'am_thanh',
        'loi_doc',
        'hinh_chinh',
      ],
      properties: {
        giay: { type: 'number' },
        boi_canh: one(sets),
        nhan_vat: one(actors),
        ban_dien: one(['', ...actors]),
        vat: one([bike, ...props]),
        dich: one(['', ...props]),
        dong_tac: one(actions),
        bieu_cam: one(faces),
        may_quay: one(angles),
        chuyen_may: one(moves),
        moc: text('Một từ duy nhất trong loi_doc, khi hành động xảy ra.'),
        tu_cat: text('Một từ duy nhất ở giữa câu để cắt sang may_phu, hoặc rỗng.'),
        may_phu: one(['', ...angles]),
        am_thanh: one(sounds),
        loi_doc: text('Lời kể tiếng Việt, một ý, tối đa 180 ký tự.'),
        hinh_chinh: text('Điều nhìn thấy được trước và sau khi đổi góc.'),
      },
    },
  },
};
export const toonCatalog = [
  'What If Toon Kit. Dựng câu chuyện ngắn bằng nhân vật có xương, nét mặt và đạo cụ 3D. Đặt tình huống từ khung đầu, để người xem theo dõi một câu hỏi, tăng độ khó qua từng lần thử, tiết lộ bằng hình và lặp lại hình mở đầu với kết quả khác.',
  'Giữ cùng một bối cảnh boi_canh, cùng một hoặc hai người trong cả phim. Chọn nhan_vat là người diễn và ban_dien là người còn lại, hoặc rỗng nếu chỉ có một người. Góc ban-dien quay người còn lại. Góc can-mat quay người đang diễn. Mỗi câu có 1 hành động. Nêu chi tiết nhìn thấy trong hinh_chinh. Từ moc là một tiếng có thật và duy nhất trong câu, bỏ dấu câu. Hành động đạt điểm chính khi đọc từ đó. Đặt tu_cat ở khoảng giữa câu để đổi sang may_phu khác, ưu tiên một góc cận và một góc phản ứng. Dùng cả hai trường rỗng khi câu rất ngắn. Ít nhất nửa số câu cần đổi góc. Mỗi góc có lý do, tránh cắt khi động tác chưa rõ.',
  'Đạo cụ đặt trên bàn. Chọn 1–3 mẫu trong cả clip. Dùng nhac rồi dat để đặt lại, chi để chỉ, xoay để xoay vật. So-sanh cần dich là vật thứ hai, nếu không thì để rỗng. Nhân vật có thể nhìn, vẫy, cười, lắng nghe hoặc phản ứng. Không yêu cầu biến hình hay thay đổi chi tiết bên trong vật.',
  'Nếu dùng xe-dap, chỉ dùng xe này, dich rỗng. Xe có bánh trước quay, chuông, càng vàng và thẻ giấy cam trên nan hoa. Nhân vật có thể quay bánh, dừng, bấm chuông, nhìn, chỉ bánh. Chỉ khi kể chuyện về thẻ mới dùng chi-the, go-the, gio-the, can-the. Thẻ đi theo bánh, gỡ được một lần. Dùng quay-lai sau khi gỡ. Các góc can-xe, can-chuong và can-the chỉ dùng cho xe. Ưu tiên town_street hoặc studio. Không kể thao tác mà mô hình chưa hỗ trợ.',
  JSON.stringify({ actors, sets, props, actions, angles, moves, faces, sounds }),
].join('\n');

export const wordKey = (word) =>
  word
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
export function wordIndex(line, anchor) {
  const words = line.trim().split(/\s+/u).map(wordKey);
  const index = words.indexOf(wordKey(anchor));
  return index !== -1 && words.lastIndexOf(wordKey(anchor)) === index ? index : -1;
}

export function normalizeToon(input) {
  const scenes = input.canh;
  if (!Array.isArray(scenes) || scenes.length < 5 || scenes.length > 20)
    throw new LoiCanhStory('What If Toon Kit cần 5–20 câu thoại.');
  const cast = new Set();
  const objects = new Set();
  let removed = false;
  let cuts = 0;
  const checked = scenes.map((s, i) => {
    const fail = (reason) => {
      throw new LoiCanhStory('Câu ' + (i + 1) + ' · ' + reason);
    };
    const spec = toonFields.canh.items.properties;
    for (const [key, field] of Object.entries(spec))
      if (field.enum && !field.enum.includes(s?.[key])) fail('Chọn ' + key + ' trong danh mục.');
    if (
      !Number.isFinite(s.giay) ||
      s.giay < 1.5 ||
      s.giay > 10 ||
      ![s.loi_doc, s.hinh_chinh].every(
        (v) => typeof v === 'string' && v.trim() && v.length <= 180,
      ) ||
      typeof s.moc !== 'string' ||
      typeof s.tu_cat !== 'string'
    )
      fail('Thiếu lời kể, thời lượng hoặc chỉ dẫn hình.');
    if (
      s.boi_canh !== scenes[0].boi_canh ||
      s.nhan_vat === s.ban_dien ||
      Boolean(s.ban_dien) !== Boolean(scenes[0].ban_dien)
    )
      fail('Giữ bối cảnh và số nhân vật nhất quán.');
    cast.add(s.nhan_vat);
    if (s.ban_dien) cast.add(s.ban_dien);
    if (cast.size > 2) fail('Chỉ dùng tối đa hai nhân vật.');
    objects.add(s.vat);
    if (s.dich) objects.add(s.dich);
    if (objects.size > 3 || (objects.has(bike) && objects.size > 1) || s.vat === s.dich)
      fail('Chọn tối đa ba vật khác nhau hoặc chỉ dùng xe đạp.');
    if (s.dong_tac === 'so-sanh' && !s.dich) fail('Cần vật thứ hai để so sánh.');
    if (
      s.vat === bike &&
      ![...bikeActions, 'nghe', 'cuoi', 'nhin', 'phan-ung', 'vay'].includes(s.dong_tac)
    )
      fail('Chọn hành động đúng với xe đạp.');
    if (
      s.vat !== bike &&
      (bikeActions.includes(s.dong_tac) ||
        [s.may_quay, s.may_phu].some((g) => ['can-xe', 'can-the', 'can-chuong'].includes(g)))
    )
      fail('Góc máy hoặc hành động chỉ dành cho xe đạp.');
    if (s.dong_tac === 'go-the') {
      if (removed) fail('Thẻ đã được tháo.');
      removed = true;
    }
    if (s.dong_tac === 'gio-the' && !removed) fail('Gỡ thẻ trước khi giơ lên.');
    if (s.dong_tac === 'chi-the' && removed) fail('Thẻ đã gỡ khỏi bánh xe.');
    if (s.dong_tac === 'quay-lai' && !removed) fail('Dùng quay-cham khi chưa gỡ thẻ.');
    if ([s.may_quay, s.may_phu].includes('ban-dien') && !s.ban_dien) fail('Cần nhân vật thứ hai.');
    if (!wordKey(s.moc) || wordIndex(s.loi_doc, s.moc) < 0)
      fail('Mốc hành động phải là một từ duy nhất trong câu.');
    if (s.tu_cat || s.may_phu) {
      const cut = wordIndex(s.loi_doc, s.tu_cat);
      if (
        !s.may_phu ||
        s.may_phu === s.may_quay ||
        cut < 1 ||
        cut >= s.loi_doc.trim().split(/\s+/).length - 1
      )
        fail('Chọn từ giữa câu và góc máy thứ hai khác góc đầu.');
      cuts++;
    }
    return { ...s, dao_cu: s.dich ? [s.vat, s.dich] : [s.vat] };
  });
  if (cuts < Math.ceil(scenes.length / 2))
    throw new LoiCanhStory('Cần đổi góc trong ít nhất một nửa số câu.');
  return checked;
}
