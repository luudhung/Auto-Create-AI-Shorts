export const STORY = 'hanoibike-story';

export const sets = ['bai-xe-sau-mua', 'bai-xe-co-mai'];
export const WORKSHOP = 'tiem-sua-xe';
const storySets = (threeD) => (threeD ? [...sets, WORKSHOP] : sets);
export const cameras = ['rong', 'trung', 'can-tui', 'can-xe'];
const cameras3d = [...cameras, 'qua-vai', 'tu-tren', 'can-mat'];
const movements = ['giu-may', 'tien-gan', 'truot-ngang'];
export const sounds = [
  'none',
  'mua-nhe',
  'go-kim-loai',
  'chia-roi',
  'keo-khoa',
  'banh-quay',
  'vai',
];

// Mỗi động tác khai báo đạo cụ bắt buộc và một chuyển trạng thái có hình tương ứng.
export const actions = {
  'nham-thia': {
    props: ['xe-vang', 'o-khoa', 'thia'],
    object: 'thia',
    from: 'cam-thap',
    to: 'sat-o-khoa',
  },
  'roi-chia': {
    props: ['tui', 'gang', 'chia', 'ghe'],
    object: 'chia',
    from: 'mac-gang',
    to: 'tren-ghe',
  },
  'cat-chia': {
    props: ['tui', 'chia', 'ghe'],
    object: 'chia',
    from: 'tren-ghe',
    to: 'ngan-rieng-da-dong',
  },
  'lay-chia': {
    props: ['tui', 'chia'],
    object: 'chia',
    from: 'ngan-rieng-da-dong',
    to: 'tren-tay',
    shows:
      'Tay kéo khóa ngăn nhỏ của túi xanh trên ghế rồi nhấc chìa vàng ra. Góc can-tui hoặc tu-tren.',
  },
  'mo-khoa': { props: ['xe-vang', 'o-khoa', 'chia'], object: 'o-khoa', from: 'khoa', to: 'mo' },
  'khoa-xe': { props: ['xe-vang', 'o-khoa', 'chia'], object: 'o-khoa', from: 'mo', to: 'khoa' },
  'xem-khoa-banh': {
    props: ['xe-vang', 'o-khoa', 'gia-khoa'],
    object: 'o-khoa',
    from: 'giu-banh',
    to: 'giu-banh',
    threeD: true,
    shows:
      'An nhìn xuống, chỉ vào khóa đang giữ bánh trước rồi rút tay. Khung nằm ngoài vòng khóa.',
  },
  'minh-hoa-tach-banh': {
    props: ['xe-vang', 'o-khoa', 'gia-khoa', 'banh'],
    object: 'o-khoa',
    from: 'giu-banh',
    to: 'giu-banh',
    threeD: true,
    shows:
      'Cảnh giả định. Khung và bánh sau dịch sang trái, bánh trước vẫn ở giá. Xe trở lại nguyên vị trí cuối cảnh. Dùng góc rong hoặc trung và nói rõ đây là minh họa.',
  },
  'mo-khoa-banh': {
    props: ['xe-vang', 'o-khoa', 'chia', 'gia-khoa'],
    object: 'o-khoa',
    from: 'giu-banh',
    to: 'mo',
    threeD: true,
    shows: 'An dùng chìa mở quai khóa ở bánh trước. Hai đầu quai tách khỏi thân ổ.',
  },
  'doi-khoa-sang-khung': {
    props: ['xe-vang', 'o-khoa', 'gia-khoa'],
    object: 'o-khoa',
    from: 'mo',
    to: 'giu-khung',
    threeD: true,
    shows:
      'An đưa khóa từ bánh sang ống khung vàng sát thanh giá rồi khép quai. Dùng góc can-xe hoặc qua-vai để thấy hai đầu quai.',
  },
  'kiem-khoa-khung': {
    props: ['xe-vang', 'o-khoa', 'gia-khoa'],
    object: 'o-khoa',
    from: 'giu-khung',
    to: 'giu-khung',
    threeD: true,
    shows:
      'An thử kéo nhẹ thân khóa rồi rút tay. Quai ôm ống vàng và thanh giá, bánh trước ở bên phải.',
  },
  'kiem-banh': {
    props: ['xe-vang', 'banh'],
    object: 'banh',
    from: 'dung',
    to: 'dang-quay',
    detail: 'mep-lop-lech',
    shows:
      'Quay bánh trước. Ở biến thể mép lốp lệch, vành đồng tâm và vạch hông lốp có một đoạn tụt.',
  },
  'doi-banh-dung': {
    props: ['xe-vang', 'banh'],
    object: 'banh',
    from: 'dang-quay',
    to: 'dung',
    detail: 'mep-lop-lech',
    shows: 'Bánh dừng. Ở biến thể mép lốp lệch, tay An chỉ phần vạch hông lốp tụt sát vành.',
  },
  'soi-vach-lop': {
    props: ['xe-vang', 'banh', 'den-pin'],
    object: 'banh',
    from: 'dung',
    to: 'dung',
    detail: 'mep-lop-lech',
    site: WORKSHOP,
    shows:
      'Chiếu đèn cầm tay dọc mép bánh đã dừng trên giá. Cận xe cho thấy đoạn vạch lốp tụt sát vành.',
  },
  'do-khe-vanh': {
    props: ['xe-vang', 'banh', 'moc-do'],
    object: 'banh',
    from: 'dang-quay',
    to: 'dang-quay',
    detail: 'mep-lop-lech',
    site: WORKSHOP,
    shows:
      'Dùng mốc màu đứng yên sát mép vành để quan sát bánh đang quay. Cận máy nhìn rõ khoảng hở.',
  },
  'quay-ban-dap': {
    props: ['xe-vang', 'ban-dap'],
    object: 'ban-dap',
    from: 'dung',
    to: 'dang-quay',
  },
  'lau-yen': {
    props: ['xe-vang', 'yen', 'khan'],
    object: 'yen',
    from: 'uot',
    to: 'kho',
    shows: 'An đưa khăn qua mặt yên, các giọt nước biến mất theo chiều lau.',
  },
  'so-yen': {
    props: ['xe-vang', 'yen'],
    object: 'yen',
    from: 'uot',
    to: 'uot',
    shows: 'An chạm mép yên rồi rụt tay. Vẫn thấy nước đọng trên mép.',
  },
  'an-yen': {
    props: ['xe-vang', 'yen', 'giot-nuoc'],
    object: 'yen',
    from: 'uot',
    to: 'uot',
    threeD: true,
    shows:
      'Yên nhìn khô lúc đầu. An ấn nhẹ, đệm lún xuống, nước rịn ra thành hạt dọc mép yên. Cận xe hoặc nhìn từ trên.',
  },
  'tham-khan': {
    props: ['xe-vang', 'yen', 'khan'],
    object: 'yen',
    from: 'uot',
    to: 'kho',
    threeD: true,
    shows:
      'An ép góc khăn sáng lên chỗ ẩm, vệt xanh đậm lan trên khăn. Nhấc lên thì mặt yên hết hạt nước. Cận xe hoặc góc qua vai.',
  },
  'giot-nuoc-tren-tay': {
    props: ['xe-vang', 'yen', 'giot-nuoc'],
    object: 'yen',
    from: 'uot',
    to: 'uot',
    threeD: true,
    shows:
      'Đầu ngón tay An chạm mép yên rồi nhấc lên. Một giọt nước trên đầu ngón bắt sáng. Dùng can-xe.',
  },
  'lay-khan': {
    props: ['tui', 'khan'],
    object: 'khan',
    from: 'ngan-chinh',
    to: 'tren-tay',
    threeD: true,
    shows: 'An rút khăn gấp từ ngăn lớn của túi trên ghế. Dùng can-tui hoặc tu-tren.',
  },
  'kiem-yen-sau-lau': {
    props: ['xe-vang', 'yen'],
    object: 'yen',
    from: 'kho',
    to: 'kho',
    threeD: true,
    shows:
      'An kiểm tra lại đúng mép yên vừa lau. Ngón tay nhấc ra, mép yên hết giọt nước. Dùng can-xe, tu-tren hoặc can-mat cho phản ứng.',
  },
  'cat-khan': { props: ['tui', 'khan'], object: 'khan', from: 'tren-tay', to: 'ngan-chinh' },
};

export const props = [...new Set(Object.values(actions).flatMap((action) => action.props))];
const str = (description) => ({ type: 'string', description });
const one = (enumValues) => ({ type: 'string', enum: enumValues });

export const storyFields = (threeD) => {
  const available = actionsFor(threeD);
  const states = [...new Set(Object.values(available).flatMap(({ from, to }) => [from, to]))];
  return {
    giay: {
      type: 'number',
      description: 'Thời lượng dự kiến, theo giây. Render sẽ căn theo lời đọc thật.',
    },
    boi_canh: one(storySets(threeD)),
    nhan_vat: one(['An']),
    dao_cu: {
      type: 'array',
      items: one([...new Set(Object.values(available).flatMap((a) => a.props))]),
    },
    trang_thai_dau: one(states),
    dong_tac: one(Object.keys(available)),
    chi_tiet: one(['mac-dinh', 'mep-lop-lech']),
    trang_thai_cuoi: one(states),
    may_quay: one(threeD ? cameras3d : cameras),
    ...(threeD
      ? {
          chuyen_may: one(movements),
          hinh_chinh: str(
            'Một chi tiết hoặc thay đổi cụ thể phải nhìn thấy trong cảnh khi tắt tiếng. Dùng thiết bị và đạo cụ có trong danh mục.',
          ),
        }
      : {}),
    am_thanh: one(sounds),
    loi_doc: str('Một câu kể tự nhiên bằng tiếng Việt. Chỉ trường này đi vào giọng đọc và phụ đề.'),
  };
};

const actionsFor = (threeD) =>
  Object.fromEntries(
    Object.entries(actions).filter(([, action]) => threeD || (!action.site && !action.threeD)),
  );

export class LoiCanhStory extends Error {}
export class LoiLapCanhStory extends LoiCanhStory {}

export function nhipStory({ giay_tu, giay_den }) {
  const budget = (giay_tu + giay_den) / 2;
  return {
    minScenes: Math.min(14, Math.max(5, Math.round(budget / 5))),
    minActions: budget >= 38 ? 4 : 3,
    lowest: Math.ceil(giay_tu * 3.35),
    max: Math.ceil(giay_den * 4.85),
  };
}

export function kiemNhipStory(scenes, settings) {
  const { minScenes, minActions, lowest, max } = nhipStory(settings);
  const { giay_tu, giay_den } = settings;
  const count = (key) => {
    const seen = new Map();
    for (const scene of scenes) seen.set(scene[key], (seen.get(scene[key]) || 0) + 1);
    return seen;
  };
  const actions = count('dong_tac');
  const angles = count('may_quay');
  const evidence = count('hinh_chinh');
  const voices = scenes.flatMap(({ loi_doc }) => loi_doc.split(/\s+/u)).length;
  if (voices < lowest || voices > max)
    throw new LoiLapCanhStory(
      'Cần ' +
        lowest +
        '–' +
        max +
        ' tiếng cho khoảng ' +
        giay_tu +
        '–' +
        giay_den +
        ' giây. Hiện có ' +
        voices +
        ' tiếng.',
    );
  if (scenes.length < minScenes || actions.size < minActions || angles.size < 3)
    throw new LoiLapCanhStory(
      'Cần ít nhất ' +
        minScenes +
        ' cảnh, ' +
        minActions +
        ' hành động và 3 góc máy có chủ đích. Hiện có ' +
        scenes.length +
        ' cảnh, ' +
        actions.size +
        ' hành động, ' +
        angles.size +
        ' góc.',
    );
  if (
    Math.max(...actions.values()) > Math.max(2, Math.ceil(scenes.length * 0.4)) ||
    Math.max(...angles.values()) > Math.ceil(scenes.length / 2) ||
    !angles.has('rong') ||
    scenes.every((s) => !s.may_quay.startsWith('can-'))
  )
    throw new LoiLapCanhStory(
      'Cảnh đang dồn vào cùng một hành động hoặc góc nhìn. Dùng một góc rộng để định vị, một góc cận để thấy bằng chứng, đổi hành động khi lời thoại sang ý mới.',
    );
  const used = new Map();
  for (const [i, s] of scenes.entries()) {
    const shot = [s.boi_canh, s.vat, s.dong_tac, s.may_quay].join('/');
    if (!s.hinh_chinh || !s.chuyen_may || evidence.get(s.hinh_chinh) > 1 || used.has(shot))
      throw new LoiLapCanhStory(
        'Cảnh ' +
          (i + 1) +
          (used.has(shot)
            ? ' lặp hình cảnh ' + used.get(shot) + ' (' + shot + '). '
            : ' cần một hình chứng minh khác biệt và chỉ dẫn máy quay cụ thể. ') +
          'Đổi lời thoại thôi chưa tạo được cảnh mới.',
      );
    used.set(shot, i + 1);
  }
}

export function normalizeStoryScenes(scenes, { min = 3, max = 20, threeD = false } = {}) {
  if (!Array.isArray(scenes) || scenes.length < min || scenes.length > max)
    throw new LoiCanhStory(`Hanoibike Story cần ${min}–${max} cảnh.`);
  const memory = new Map();
  return scenes.map((scene, index) => {
    const fail = (reason) => {
      throw new LoiCanhStory(`Cảnh ${index + 1} · ${reason}`);
    };
    const action = Object.hasOwn(actions, scene?.dong_tac) && actions[scene.dong_tac];
    if (!action || (action.threeD && !threeD)) fail('Động tác không có trong bộ dựng.');
    const {
      giay,
      boi_canh,
      nhan_vat,
      dao_cu,
      trang_thai_dau,
      dong_tac,
      trang_thai_cuoi,
      may_quay,
      am_thanh,
      chi_tiet = 'mac-dinh',
    } = scene;
    if (
      !storySets(threeD).includes(boi_canh) ||
      nhan_vat !== 'An' ||
      !(threeD ? cameras3d : cameras).includes(may_quay) ||
      !sounds.includes(am_thanh)
    )
      fail('Bối cảnh, nhân vật, máy quay hoặc âm thanh chưa được hỗ trợ.');
    if (
      action.site &&
      (boi_canh !== action.site || chi_tiet !== action.detail || may_quay !== 'can-xe')
    )
      fail('Động tác này cần tiệm sửa xe, góc cận xe và biến thể mép lốp lệch.');
    if (!Number.isFinite(giay) || giay < 1.5 || giay > 10)
      fail('Thời lượng mỗi cảnh phải từ 1,5 đến 10 giây.');
    if (
      !Array.isArray(dao_cu) ||
      dao_cu.some((prop) => !action.props.includes(prop)) ||
      action.props.some((prop) => !dao_cu.includes(prop))
    )
      fail('Đạo cụ thiếu hoặc không có trong bộ dựng.');
    // Góc quay cận không được cắt mất động tác chính.
    const closeup = action.props.includes('tui') ? 'can-tui' : 'can-xe';
    if (
      may_quay === 'can-mat' &&
      (closeup === 'can-tui' ||
        action.from !== action.to ||
        action.site ||
        dong_tac === 'minh-hoa-tach-banh')
    )
      fail('Cận mặt chỉ dùng cho cảnh phản ứng khi đạo cụ đứng yên.');
    if (dong_tac === 'minh-hoa-tach-banh' && !['rong', 'trung'].includes(may_quay))
      fail('Minh họa tách bánh cần thấy cả khung và bánh trước.');
    if (
      threeD &&
      scene.chuyen_may &&
      closeup === 'can-tui' &&
      !['can-tui', 'tu-tren', 'qua-vai'].includes(may_quay)
    )
      fail('Cảnh túi cần góc cận túi, từ trên hoặc qua vai để thấy tay và đạo cụ.');
    if (dong_tac === 'giot-nuoc-tren-tay' && may_quay !== 'can-xe')
      fail('Cần cận xe để thấy giọt nước trên ngón tay.');
    if (
      ['lau-yen', 'tham-khan'].includes(dong_tac) &&
      memory.has('khan') &&
      memory.get('khan') !== 'tren-tay'
    )
      fail('An cần lấy khăn ra trước khi lau yên.');
    if (may_quay.startsWith('can-') && may_quay !== 'can-mat' && may_quay !== closeup)
      fail('Góc cận không thấy động tác chính.');
    if (trang_thai_dau !== action.from || trang_thai_cuoi !== action.to)
      fail('Trạng thái đạo cụ không khớp động tác.');
    if (
      chi_tiet !== 'mac-dinh' &&
      (chi_tiet !== action.detail || (!threeD && may_quay !== 'can-xe'))
    )
      fail('Biến thể hình ảnh chưa hỗ trợ hoặc thiếu góc cận xe.');
    if (
      action.object === 'banh' &&
      memory.has('banh-chi-tiet') &&
      memory.get('banh-chi-tiet') !== chi_tiet
    )
      fail('Giữ cùng một biến thể bánh ở cảnh quay và cảnh dừng.');
    if (memory.has(action.object) && memory.get(action.object) !== trang_thai_dau)
      fail(`Trạng thái "${action.object}" không nối tiếp cảnh trước.`);
    if (
      ['mo-khoa', 'khoa-xe', 'mo-khoa-banh'].includes(dong_tac) &&
      memory.has('chia') &&
      memory.get('chia') !== 'tren-tay'
    )
      fail('An cần lấy chìa ra trước khi dùng ổ khóa.');
    const loi_doc = typeof scene.loi_doc === 'string' ? scene.loi_doc.trim() : '';
    const hinh_chinh = typeof scene.hinh_chinh === 'string' ? scene.hinh_chinh.trim() : '';
    const chuyen_may = scene.chuyen_may;
    if (threeD && ((chuyen_may && !movements.includes(chuyen_may)) || hinh_chinh.length > 240))
      fail('Chỉ dẫn hình chính hoặc chuyển động máy không hợp lệ.');
    if (!loi_doc || loi_doc.length > 180 || /[\u0000-\u001f<>]/.test(loi_doc))
      fail('Lời đọc trống hoặc không hợp lệ.');
    memory.set(action.object, trang_thai_cuoi);
    if (action.object === 'banh') memory.set('banh-chi-tiet', chi_tiet);
    return {
      giay,
      boi_canh,
      nhan_vat,
      dao_cu: [...new Set(dao_cu)],
      trang_thai_dau,
      dong_tac,
      ...(chi_tiet === 'mac-dinh' ? {} : { chi_tiet }),
      trang_thai_cuoi,
      may_quay,
      ...(threeD && chuyen_may ? { chuyen_may } : {}),
      ...(threeD && hinh_chinh ? { hinh_chinh } : {}),
      loi_doc,
      am_thanh,
    };
  });
}

export function catalogStory(threeD) {
  return JSON.stringify({
    sets: storySets(threeD),
    ...(threeD
      ? {
          settings: {
            [WORKSHOP]:
              'Tiệm xe ánh đèn ấm, bàn gỗ, tường dụng cụ, bánh treo và giá kê xe. Có thể soi cận mép lốp bằng đèn pin.',
          },
          props3d: {
            tui: 'Túi xanh có khóa kéo đặt trên ghế gỗ. Góc can-tui hoặc tu-tren thấy ngăn kéo và tay.',
            'gia-khoa':
              'Giá thấp ở phía sau xe vàng. Thấy thân khóa dịch từ cạnh bánh trước về sát ống khung.',
            'moc-do': 'Mốc màu đứng yên cạnh vành để so khoảng hở khi bánh quay.',
          },
          cameraNotes: {
            'can-mat':
              'Phản ứng của An khi đạo cụ đứng yên. Chỉ miêu tả mắt, mày, miệng và hướng nhìn. Không dùng cho cảnh túi, thao tác hay chuyển trạng thái.',
            'qua-vai': 'Tay áo ở tiền cảnh và đạo cụ phía trước, nhìn chéo xuống.',
            'tu-tren': 'Nhìn từ trên cao xuống vật. Dùng khi cần đối chiếu vị trí.',
          },
        }
      : {}),
    cameras: threeD ? cameras3d : cameras,
    ...(threeD ? { movements } : {}),
    sounds,
    character: 'An',
    actions: actionsFor(threeD),
  });
}
