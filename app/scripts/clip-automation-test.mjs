import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'ldh-clip-test-'));
process.env.LDH_DATA_DIR = path.join(folder, 'data');
process.env.LDH_VIDEO_DIR = path.join(folder, 'videos');

try {
  const [clips, settings, profiles, jobs] = await Promise.all([
    import('../src/clip-automation.mjs'),
    import('../src/clip-settings.mjs'),
    import('../src/profiles.mjs'),
    import('../src/jobs.mjs'),
  ]);
  assert.equal(settings.caiDatClip().do_phan_giai, '4k');
  assert.equal(settings.caiDatClip().chatgpt_model, 'gpt-6.3-astra');
  assert.equal(settings.caiDatClip().chatgpt_effort, 'xhigh');
  const { youtubeMachineGuides } = await import('../src/clip-youtube-machine.mjs');
  const requestedPages = [];
  const demandGuide = await youtubeMachineGuides('research', (run) =>
    run(async (name, { duong_dan, trang }) => {
      assert.equal(name, 'ytm_doc');
      requestedPages.push([duong_dan, trang]);
      return '[yt-06c-demand-check/SKILL.md · trang ' + trang + '/2]\n\nTrang thử ' + trang;
    }),
  );
  assert.deepEqual(requestedPages, [
    ['yt-06c-demand-check/SKILL.md', 1],
    ['yt-06c-demand-check/SKILL.md', 2],
  ]);
  assert.match(demandGuide, /Trang thử 1.*Trang thử 2/);
  await assert.rejects(
    youtubeMachineGuides('script', (run) =>
      run(async () => '[yt-07-script/SKILL.md · trang 2/3]\n\nSai số trang'),
    ),
    /số trang/,
  );
  const { animations, isStorySkill, canonicalSkill, automaticSkills } = await import(
    '../src/clip-animation-skills.mjs'
  );
  assert.equal(Object.keys(animations).length, 18);
  assert.equal(isStorySkill('what-if-toon-kit'), true);
  const { directionFor } = await import('../src/clip-director.mjs');
  const { normalizeToon } = await import('../src/clip-toon-plan.mjs');
  const { alignWords } = await import('../src/clip-words.mjs');
  const { nghienCuuClip } = await import('../src/clip-ai-provider.mjs');
  const { DEFAULT_FX, validateFx } = await import('../src/clip-effects.mjs');
  assert.equal(directionFor({ nganh: 'Chuyện cho người lớn tuổi' }).speed, 1);
  assert.equal(directionFor({ nganh: 'Truyện Roblox' }).speed, 1.09);
  assert.equal(directionFor({ nganh: 'Truyện Roblox' }, { fx: { toc_do_doc: 1.02 } }).speed, 1.02);
  assert.equal(validateFx(DEFAULT_FX).toc_do_doc, undefined);
  assert.equal(validateFx({ ...DEFAULT_FX, toc_do_doc: '1.08' }).toc_do_doc, 1.08);

  const sceneLines = [
    [
      'Cái đèn này sáng nhưng vì sao mặt bàn vẫn tối thế?',
      'nghe',
      'sáng',
      'rong',
      'mặt',
      'can-vat',
    ],
    [
      'Bạn nhìn kỹ nhé, có một vật chắn ngay giữa chùm sáng đấy.',
      'chi',
      'chắn',
      'trung',
      'vật',
      'qua-vai',
    ],
    [
      'Mình nhấc cao chiếc đèn lên để so sánh hai vị trí.',
      'nhac',
      'nhấc',
      'can-vat',
      'lên',
      'trung',
    ],
    [
      'Vừa đổi góc, mảng sáng trên bàn đã dời sang một bên.',
      'xoay',
      'đổi',
      'tu-tren',
      'bàn',
      'can-vat',
    ],
    ['Mình đặt đèn lại chỗ cũ, phần mặt bàn lại tối đi.', 'dat', 'đặt', 'qua-vai', 'bàn', 'rong'],
    [
      'Thì ra điều cần đổi chính là hướng chiếu của chiếc đèn.',
      'cuoi',
      'hướng',
      'can-mat',
      'chính',
      'can-vat',
    ],
  ];
  const rawToon = {
    skill: 'what-if-toon-kit',
    bang_mau: 'ocean',
    anh_bia: { chu: 'Vì sao bàn tối?' },
    van_de: 'Ánh sáng bị chắn',
    cach_giai: 'Đổi hướng chiếu',
    canh: sceneLines.map(([loi_doc, dong_tac, moc, may_quay, tu_cat, may_phu], i) => ({
      loi_doc,
      dong_tac,
      moc,
      may_quay,
      tu_cat,
      may_phu,
      giay: 3,
      boi_canh: 'studio',
      nhan_vat: 'lin',
      ban_dien: 'hero',
      vat: 'blue_light_lamp',
      dich: '',
      chuyen_may: 'tien-gan',
      bieu_cam: 'neutral',
      am_thanh: 'none',
      hinh_chinh: 'Chiếc đèn trong cách bố trí ' + (i + 1),
    })),
    noi_dung: Object.fromEntries(
      ['tiktok', 'youtube', 'facebook', 'shopee'].map((p) => [
        p,
        { tieu_de: 'Vì sao bàn tối?', mo_ta: 'Cách ánh sáng đổi khi đổi góc.', hashtag: [] },
      ]),
    ),
    nhac_san_pham: '',
  };
  const researchToon = {
    bo_dung: 'what-if-toon-kit',
    chu_de: 'Đổi hướng ánh sáng',
    nghien_cuu: 'Diễn giải ví dụ về mặt bàn và vật chắn sáng.',
    nguon: ['a.example.com/mot', 'a.example.com/hai', 'b.example.com/ba'].map((url) => ({
      url: 'https://' + url,
      ten: 'Nguồn thử',
      bang_chung: 'Dữ liệu mô phỏng',
    })),
    goc_moi: 'Vật chắn đổi bóng.',
  };
  const prompts = [];
  const made = await nghienCuuClip(
    {
      nganh: 'Đèn bàn',
      goc: 'Ví dụ dễ hiểu cho người lớn tuổi',
      slot: 'Bản thử',
      skill: 'tu-dong',
      ai: 'chatgpt',
      youtube_machine: true,
      settings: { ...settings.caiDatClip(), giay_tu: 15, giay_den: 20 },
    },
    path.join(folder, 'test-toon'),
    [],
    folder,
    null,
    () => {},
    async (request) => {
      prompts.push(request.prompt);
      return {
        raw: request.research ? researchToon : rawToon,
        model: 'gpt-6.3-astra',
        effort: 'xhigh',
        searches: 2,
      };
    },
  );
  assert.equal(made.skill, 'what-if-toon-kit');
  assert.equal(made.toc_do_doc, 1);
  assert.equal(made.phong_cach.cach_doc, 'karaoke');
  assert.equal(prompts.length, 2);
  assert.ok(prompts.every((p) => p.includes('Sổ tay kể chuyện ngắn cho mọi ngành hàng')));
  assert.match(prompts[0], /Biên tập nghiên cứu của Nhịp Clip AI/);
  assert.match(prompts[1], /Biên tập kịch bản và ảnh bìa của Nhịp Clip AI/);
  assert.ok(prompts.every((p) => !p.includes('Tài liệu YouTube Machine được cấp quyền')));
  assert.throws(
    () => normalizeToon({ ...made, canh: made.canh.map((s) => ({ ...s, tu_cat: 'vắng' })) }),
    /giữa câu/,
  );
  const wordCues = made.canh.map(({ loi_doc }, i) => {
    const cue = { s: i * 3 + 0.08, e: i * 3 + 2.8, text: loi_doc };
    return { ...cue, words: alignWords(cue, []) };
  });
  const { storyTimeline: toonTimeline } = await import('../src/clip-story-render.mjs');
  const plannedCuts = toonTimeline(made, wordCues, 18);
  assert.equal(plannedCuts.spans.flatMap((s) => s.shots).length, 12);
  assert.equal(plannedCuts.spans[0].actionAt, wordCues[0].words[3].s);
  assert.equal(plannedCuts.spans[0].shots[1].start, wordCues[0].words[7].s);
  assert.equal(isStorySkill('cartoon-3d-short'), true);
  assert.equal(canonicalSkill('zach-d-films'), 'zach-3d-films');
  assert.equal(isStorySkill('zach-d-films'), true);
  assert.equal(isStorySkill('roblox'), true);
  assert.ok(automaticSkills.includes('map-route'));
  assert.ok(!automaticSkills.includes('roblox'));
  for (const skill of Object.keys(animations))
    assert.equal(clips.trangClip().skills[skill], animations[skill].label);
  assert.throws(() => settings.luuCaiDatClip({ mui_gio: 'Timezone/Unknown' }), /múi giờ/);
  const hs = profiles.dangChon();
  const account = profiles.themKenh(hs.id, 'youtube');
  const input = {
    ten: 'Xe đạp và chạy bộ',
    ai: 'chatgpt',
    skill: 'tu-dong',
    bat: true,
    tu_dang: true,
    gio: ['10:00', '12:00', '10:00'],
    kenh: [account.id],
  };
  assert.throws(() => clips.luuNganh('', { ...input, gio: ['24:00'] }), /HH:mm|khung giờ/);
  const category = clips.luuNganh('', input);
  assert.deepEqual(category.gio, ['10:00', '12:00']);
  assert.equal(category.nguon_bien_tap, 'nhip-clip');
  clips.luuNganh(category.id, { ...input, youtube_machine: true });
  assert.equal(clips.trangClip().nganh[0].nguon_bien_tap, 'nhip-clip');
  clips.luuNganh(category.id, { ...input, nguon_bien_tap: 'ytm' });
  clips.luuNganh(category.id, input);
  assert.equal(clips.trangClip().nganh[0].nguon_bien_tap, 'ytm');
  assert.throws(
    () => clips.luuNganh(category.id, { ...input, nguon_bien_tap: 'other' }),
    /nguồn biên tập/,
  );
  clips.luuNganh(category.id, { ...input, nguon_bien_tap: 'nhip-clip' });
  const { chatFeedback, readFeedback, forgetFeedback } = await import('../src/clip-feedback.mjs');
  const saved = await chatFeedback(
    category,
    { text: 'Hậu cảnh bớt chi tiết.', version: 0, remember: true },
    null,
    async () => ({
      raw: { reply: 'Mình sẽ để nền dịu hơn.', rule: 'Giảm chi tiết hậu cảnh.', replace: [] },
    }),
  );
  assert.equal(readFeedback(category.id).rules[0].rule, 'Giảm chi tiết hậu cảnh.');
  const isolated = await chatFeedback(
    category,
    { text: 'Chỉ sửa cảnh này.', version: saved.version, remember: false },
    { id: 'clip-test', scene: 1 },
    async () => ({
      raw: {
        reply: 'Mình sẽ sửa cảnh 1.',
        rule: 'Quy tắc không lưu.',
        replace: [saved.messages[0].id],
      },
    }),
  );
  assert.equal(isolated.rules.length, 1);
  assert.equal(isolated.messages.at(-1).scene, 1);
  const failedReply = await chatFeedback(
    category,
    { text: 'Một góp ý gửi khi mất kết nối.', version: isolated.version, remember: true },
    null,
    async () => {
      throw new Error('Phiên hết hạn.');
    },
  );
  assert.equal(failedReply.rules.length, 1);
  assert.match(failedReply.messages.at(-1).reply, /chưa trả lời được/);
  assert.throws(
    () => forgetFeedback(category.id, { version: saved.version, messageId: saved.messages[0].id }),
    /đã thay đổi/,
  );
  assert.equal(
    forgetFeedback(category.id, { version: failedReply.version, messageId: saved.messages[0].id })
      .rules.length,
    0,
  );
  const visual = clips.luuNganh('', {
    ...input,
    ten: 'Bản thử 3D',
    skill: 'zach-d-films',
    bat: false,
    tu_dang: false,
  });
  assert.equal(visual.skill, 'zach-d-films');
  assert.equal(clips.luuNganh(visual.id, { ...visual, skill: 'roblox' }).skill, 'roblox');
  const orders = await import('../src/clip-orders.mjs');
  const { localConflict } = await import('../src/clip-originality.mjs');
  const { studioTimeline } = await import('../src/clip-studio.mjs');
  const { normalizeStoryScenes, actions, WORKSHOP, storyFields, kiemNhipStory } = await import(
    '../src/clip-story-plan.mjs'
  );
  const { storyTimeline } = await import('../src/clip-story-render.mjs');
  const story = ['nham-thia', 'roi-chia', 'cat-chia'].map((dong_tac, i) => ({
    dong_tac,
    giay: 3,
    boi_canh: 'bai-xe-sau-mua',
    nhan_vat: 'An',
    am_thanh: 'none',
    dao_cu: actions[dong_tac].props,
    trang_thai_dau: actions[dong_tac].from,
    trang_thai_cuoi: actions[dong_tac].to,
    loi_doc: 'Lời đọc cảnh ' + (i + 1),
    may_quay: i ? 'can-tui' : 'rong',
  }));
  assert.deepEqual(normalizeStoryScenes(story), story);
  assert.throws(() => normalizeStoryScenes([story[0], story[2], story[1]]), /không nối tiếp/);
  assert.throws(
    () => normalizeStoryScenes([{ ...story[0], dao_cu: ['thia'] }, ...story.slice(1)]),
    /Đạo cụ/,
  );
  const inspection = actions['soi-vach-lop'];
  const workshop = {
    ...story[0],
    boi_canh: WORKSHOP,
    dong_tac: 'soi-vach-lop',
    dao_cu: inspection.props,
    chi_tiet: inspection.detail,
    trang_thai_dau: inspection.from,
    trang_thai_cuoi: inspection.to,
    may_quay: 'can-xe',
  };
  assert.ok(storyFields(true).boi_canh.enum.includes(WORKSHOP));
  assert.ok(!storyFields(false).boi_canh.enum.includes(WORKSHOP));
  assert.equal(
    normalizeStoryScenes([workshop], { min: 1, threeD: true })[0].dong_tac,
    'soi-vach-lop',
  );
  assert.throws(() => normalizeStoryScenes([workshop], { min: 1 }), /Bối cảnh/);
  assert.throws(
    () =>
      normalizeStoryScenes([{ ...workshop, boi_canh: 'bai-xe-co-mai' }], { min: 1, threeD: true }),
    /cần tiệm sửa xe/,
  );
  const short = { giay_tu: 45, giay_den: 60 };
  assert.throws(() => kiemNhipStory(story, short), /Hiện có/);
  const repeated = Array.from({ length: 11 }, (_, i) => ({
    ...workshop,
    hinh_chinh: 'Cận đèn soi lần ' + (i + 1),
    chuyen_may: 'giu-may',
    loi_doc: 'An nhìn vào mép bánh đang đứng yên để tìm dấu vết đọc được.',
  }));
  assert.throws(() => kiemNhipStory(repeated, short), /hành động và 3 góc/);
  const voice = story.map(({ loi_doc }, i) => ({ s: i * 3 + 0.2, e: i * 3 + 2.2, text: loi_doc }));
  const beatMap = storyTimeline({ canh: story }, voice, 9);
  assert.equal(beatMap.spans[1].start, 2.7);
  assert.equal(beatMap.spans[2].end, 9);
  assert.deepEqual(
    beatMap.checkpoints.map(({ scene }) => scene),
    [1, 2, 3],
  );
  assert.throws(() => storyTimeline({ canh: story }, voice.slice(0, 2), 9), /Thiếu mốc/);
  assert.equal(settings.SKILLS['hanoibike-story'], 'Hanoibike Story');
  const style = await import('../src/clip-style.mjs');
  const markdown = '# Kiểu dựng thử\n\n## Máy quay\n\nĐặt máy sát bánh xe.\n';
  const version = style.nhapPhongCach(category.id, {
    markdown,
    version: '',
    renderer: 'zach-d-films',
  });
  const imported = style.docPhongCach(category.id, 'stick-figure');
  assert.equal(imported.nicheRenderer, 'Stick Figure');
  assert.equal(imported.guide.renderer, 'zach-3d-films');
  assert.equal(imported.guide.text.trim(), markdown.trim());
  assert.equal(imported.guide.version, version);
  assert.throws(() => style.nhapPhongCach(category.id, { markdown, version: '' }), /đã thay đổi/);
  const edited = style.suaPhongCach(category.id, {
    text: imported.guide.text,
    version,
    renderer: 'roblox',
    palette: 'ocean',
    fx: DEFAULT_FX,
  });
  assert.equal(style.layPhongCach(category.id).renderer, 'roblox');
  assert.equal(style.layPhongCach(category.id).version, edited);
  clips.luuNganh(category.id, { ...category, skill: 'cartoon-3d-short' });
  const cartoon = style.layPhongCach(category.id);
  assert.equal(cartoon.renderer, 'cartoon-3d-short');
  assert.equal(cartoon.text.trim(), markdown.trim());
  style.xoaPhongCach(category.id, cartoon.version);
  clips.luuNganh(category.id, category);
  const { normalizeCartoon } = await import('../src/clip-cartoon-plan.mjs');
  const part = {
    hinh: 'tru',
    mau: '#348755',
    x: 0,
    y: 0,
    z: 0,
    rong: 0.5,
    cao: 0.8,
    sau: 0.5,
    goc: 0,
  };
  const props = [{ ten: 'Bình nước', chi_tiet: [part, { ...part, y: 0.45, cao: 0.1 }] }];
  const beats = ['nhac', 'dat', 'xoay', 'keo', 'tro'].map((dong_tac, i) => ({
    vat: 'Bình nước',
    dong_tac,
    boi_canh: 'cua-hang',
    bieu_cam: 'neutral',
    am_thanh: 'none',
    chuyen_may: 'tien-gan',
    may_quay: ['rong', 'trung', 'can-xe', 'qua-vai', 'tu-tren'][i],
    giay: 3,
    hinh_chinh: dong_tac,
    loi_doc: 'An nhìn vào bình nước.',
  }));
  const customPlan = {
    skill: 'cartoon-3d-short',
    mo_hinh: props,
    canh: normalizeCartoon({ mo_hinh: props, canh: beats }),
  };
  const { cartoonDestination } = await import('../src/clip-cartoon-motion.mjs');
  const wheel = { x: -0.1, y: 1.5, z: 0.14 };
  const wheelHalf = { x: 0.32, y: 0.32, z: 0.025 };
  const grate = { x: 0.25, y: 1.04, z: 0.12 };
  const grateHalf = { x: 0.36, y: 0.07, z: 0.2 };
  const push = cartoonDestination({ dong_tac: 'day', truc: 'z' }, wheel, wheelHalf);
  assert.equal(push.x, wheel.x);
  assert.equal(push.y, wheel.y);
  assert.ok(push.z < wheel.z);
  const slot = cartoonDestination(
    { dong_tac: 'lap', truc: 'y', diem_dich: { x: 0, y: -0.04, z: 0.1 } },
    wheel,
    wheelHalf,
    grate,
    grateHalf,
  );
  const mesh = cartoonDestination(
    { dong_tac: 'cham', truc: 'y', diem_dich: { x: 0, y: 0.07, z: -0.07 } },
    wheel,
    wheelHalf,
    grate,
    grateHalf,
  );
  assert.ok(slot.z > mesh.z && slot.y < mesh.y);
  const extracted = cartoonDestination(
    { dong_tac: 'tach', truc: 'y' },
    slot,
    wheelHalf,
    grate,
    grateHalf,
  );
  assert.equal(extracted.x, slot.x);
  assert.equal(extracted.z, slot.z);
  assert.ok(extracted.y > slot.y);
  const placed = cartoonDestination(
    { dong_tac: 'dat', truc: 'y' },
    wheel,
    wheelHalf,
    grate,
    grateHalf,
  );
  assert.equal(placed.y, grate.y + grateHalf.y + wheelHalf.y);

  const { kiemHinhStory } = await import('../src/clip-ai-provider.mjs');
  const reviewFolder = path.join(folder, 'visual-roles');
  const checksFolder = path.join(reviewFolder, 'kiem-tra');
  fs.mkdirSync(checksFolder, { recursive: true });
  const samples = beats.map((_, i) => {
    const file = `canh-${i + 1}.jpg`;
    fs.writeFileSync(path.join(checksFolder, file), 'mock photograph');
    return { file, scene: i + 1, colors: 16 };
  });
  const visited = new Set();
  const completedReviews = [];
  const review = await kiemHinhStory(
    { ai: 'chatgpt' },
    customPlan,
    reviewFolder,
    { passed: true, samples },
    {
      progress: (done, total) => completedReviews.push([done, total]),
      ask: async ({ cwd, images, prompt }) => {
        assert.ok(fs.existsSync(cwd));
        assert.match(prompt, /Chỉ đánh giá tiêu chí của bạn/);
        assert.ok(images.every((file) => fs.existsSync(path.resolve(cwd, file))));
        const role = path.basename(cwd);
        visited.add(role);
        if (role === 'anh_sang') throw new Error('Không đọc được ảnh.');
        if (role === 'chuyen_dong') assert.match(prompt, /"narration":"An nhìn vào bình nước\."/);
        return {
          raw: {
            da_xem_anh: true,
            canh_dat: role === 'vien_muc' ? [1] : [1, 2, 3, 4, 5],
            ghi_chu: 'Ảnh thử.',
          },
        };
      },
    },
  );
  assert.equal(visited.size, 7);
  assert.deepEqual(completedReviews.at(-1), [7, 7]);
  assert.equal(review.passed, false);
  assert.equal(review.revisable, false);
  assert.match(review.checks.vien_muc, /^Cần chỉnh/);
  assert.match(review.checks.anh_sang, /^Chưa kiểm định/);
  assert.match(review.checks.chuyen_dong, /^Đạt/);
  assert.deepEqual(
    JSON.parse(fs.readFileSync(path.join(reviewFolder, 'kiem-tra-hinh.json'), 'utf8')),
    review,
  );
  assert.equal(
    storyTimeline(
      customPlan,
      beats.map((b, i) => ({ text: b.loi_doc, s: i * 3, e: i * 3 + 2 })),
      15,
    ).spans.length,
    5,
  );
  assert.throws(
    () =>
      normalizeCartoon({
        ...customPlan,
        mo_hinh: [{ ...props[0], chi_tiet: [part, { ...part, y: Infinity }] }],
      }),
    /kích thước/,
  );
  assert.throws(
    () =>
      normalizeCartoon({
        ...customPlan,
        canh: [{ ...beats[0], vat: 'Vật khác' }, ...beats.slice(1)],
      }),
    /Cảnh 1/,
  );
  const product = {
    name: 'Lốp xe đường phố',
    links: [
      {
        nt: 'shopee',
        id: '123456789',
        url: 'https://shopee.vn/product/123456/123456789?utm_source=test',
      },
    ],
  };
  const day = { date: '2026-12-28', time: '09:05' };
  const order = orders.xepLenh(
    category,
    {
      start: day.date,
      end: day.date,
      hours: [],
      count: 1,
      product,
      instruction: 'Mẹo đạp xe',
      text: 'Hôm nay một bài về lốp xe',
    },
    day,
    [],
    [],
  );
  assert.equal(order.ads.length, 1);
  assert.equal(order.slots.length, 2);
  assert.equal(orders.lenhChoLich([order], category.id, order.ads[0]).product.name, product.name);
  assert.equal(orders.lenhChoLich([order], category.id, order.slots[0]).product, null);
  assert.equal(
    orders.lenhChoLich([{ ...order, cancelled: true }], category.id, order.ads[0]).product,
    null,
  );
  assert.equal(orders.tuyChonSanPham(account.id, product).link_sp, product.links[0].url);
  assert.equal(orders.tuyChonSanPham('shopee', product).san_pham[0].id, '123456789');
  assert.equal(orders.tuyChonSanPham(account.id, null).ghim_bat, false);
  assert.throws(() => orders.tuyChonSanPham('tiktok', product), /TikTok/);
  assert.throws(
    () =>
      orders.xepLenh(
        category,
        { start: day.date, end: day.date, hours: [], count: 3, product },
        day,
        [],
        [],
      ),
    /khung giờ/,
  );
  assert.ok(localConflict({ chu_de: 'Chọn lốp xe thế nào?' }, { chu_de: 'CHON LOP XE THE NAO' }));
  const canh = [{ loi_doc: 'Kiểm tra áp suất từng bánh trước mỗi buổi đạp xe.' }];
  assert.ok(localConflict({ chu_de: 'Tiêu đề khác', canh }, { chu_de: 'Bài trước', canh }));
  const timeline = studioTimeline(
    {
      canh: [{ nhan: 'Đạp xe' }],
      phong_cach: { ...DEFAULT_FX, chu_vao: 'xoay-3d-chu', cach_doc: 'cum', hieu_ung: 'zoom-cham' },
    },
    [{ s: 0, e: 2, text: 'Đạp xe trên đường phố vào buổi sáng' }],
    2,
  );
  assert.equal(timeline.clips[0].fx[0], 'zoom-cham');
  assert.equal(timeline.texts[0].anim, 'xoay-3d-chu');
  assert.equal(timeline.texts[1].font, 'ClipPoppins');
  assert.equal(timeline.texts.length, 3);

  const t = new Date('2026-12-28T03:00:13Z');
  assert.deepEqual(clips.gioDiaPhuong(t, 'Asia/Ho_Chi_Minh'), {
    date: '2026-12-28',
    time: '10:00',
  });
  assert.equal(clips.nhanLich(t), 1);
  assert.equal(clips.nhanLich(new Date('2026-12-28T03:00:55Z')), 0, 'same minute is idempotent');
  assert.equal(
    clips.nhanLich(new Date('2026-12-28T04:10:00Z')),
    0,
    'missed times are not backfilled',
  );
  assert.equal(clips.nhanLich(new Date('2026-12-28T05:00:01Z')), 1);
  const reloaded = await import('../src/clip-automation.mjs?restart');
  assert.equal(reloaded.nhanLich(t), 0, 'the persisted claim prevents a second run after restart');
  assert.equal(reloaded.trangClip().lich_su.length, 2);
  clips.xoaNganh(category.id);
  assert.ok(profiles.kenh(account.id), 'removing a category preserves the saved channel');
  assert.ok(clips.trangClip().lich_su.every((run) => run.stage === 'da-huy'));

  settings.luuCaiDatClip({ voice_python: path.join(folder, 'fixture-unavailable-python.exe') });
  const manualId = clips.clipThu(visual.id, { lamNgay: true });
  const manual = clips.chiTietClip(manualId);
  const localTime = manual.slot.slice(-5);
  assert.equal(manual.lam_ngay, true);
  assert.equal(manual.thu, true);
  assert.equal(manual.nganh_id, visual.id);
  assert.equal(manual.ai, visual.ai);
  assert.equal(manual.product, null);
  assert.deepEqual(manual.kenh, []);
  assert.match(manual.chi_tiet, /Python/);
  clips.luuNganh(visual.id, { ...visual, bat: true, gio: [localTime] });
  const sameMinute = new Date(manual.slot.replace(' ', 'T') + ':00+07:00');
  assert.equal(clips.nhanLich(sameMinute), 1, 'a manual run must not consume the scheduled slot');
  assert.equal(clips.nhanLich(sameMinute), 0);
  clips.luuNganh(visual.id, { ...visual, bat: false });

  const media = path.join(folder, 'test.mp4');
  const thumbnail = path.join(folder, 'test.jpg');
  fs.writeFileSync(media, 'fixtures for registration only');
  fs.writeFileSync(thumbnail, 'cover');
  const { docJson, ghiJson, ghiBiMatKenh } = await import('../src/config.mjs');
  const facebook = profiles.themKenh(hs.id, 'facebook');
  ghiBiMatKenh(account.id, { refresh_token: 'local-test', kenh: 'Kênh thử' });
  ghiBiMatKenh(facebook.id, {
    cach: 'trinh-duyet',
    engine: 'webview2',
    ten: 'Hồ sơ thử',
    ds_dich: [{ id: 'page-test', ten: 'Trang thử' }],
  });
  const reviewIndustry = clips.luuNganh('', {
    ...input,
    bat: false,
    tu_dang: false,
    kenh: [account.id, facebook.id],
  });
  const stateFile = path.join(process.env.LDH_DATA_DIR, 'clip-ai', 'lich.json');
  const persisted = docJson(stateFile, null);
  const ready = {
    id: 'review-test',
    nganh_id: reviewIndustry.id,
    nganh: reviewIndustry.ten,
    stage: 'cho-duyet',
    targets: [],
    kenh: [account.id, facebook.id],
    ai: 'chatgpt',
  };
  const greyboxId = 'greybox-test';
  persisted.lich_su.push(
    ready,
    { ...ready, id: 'review-missing-media' },
    {
      ...ready,
      id: greyboxId,
      stage: 'cho-duyet-greybox',
      phien_greybox: 'current-preview',
    },
  );
  ghiJson(stateFile, persisted);
  const project = path.join(process.env.LDH_DATA_DIR, 'clip-ai', 'runs', ready.id);
  fs.mkdirSync(project, { recursive: true });
  fs.copyFileSync(media, path.join(project, 'clip.mp4'));
  ghiJson(path.join(project, 'ke-hoach.json'), { chu_de: 'Kiểm tra xe trước buổi đạp' });
  const draftProject = path.join(process.env.LDH_DATA_DIR, 'clip-ai', 'runs', greyboxId, 'greybox');
  fs.mkdirSync(draftProject, { recursive: true });
  fs.copyFileSync(media, path.join(draftProject, 'greybox.mp4'));
  ghiJson(path.join(draftProject, 'version.json'), { signature: 'current-preview' });
  const approvals = await import('../src/clip-automation.mjs?draft-approval');
  const draft = approvals.chiTietClip(greyboxId);
  assert.ok(draft.co_greybox);
  assert.equal(draft.co_clip, false);
  assert.equal(draft.co_the_duyet, false);
  assert.throws(() => approvals.duyetGreybox(greyboxId, 'old-preview', async () => {}), /Greybox/);
  approvals.duyetGreybox(greyboxId, 'current-preview', async () => {});
  assert.equal(approvals.chiTietClip(greyboxId).stage, 'cho');
  assert.throws(
    () => approvals.duyetGreybox(greyboxId, 'current-preview', async () => {}),
    /Greybox/,
  );
  assert.equal(approvals.chiTietClip('review-missing-media').co_the_duyet, false);
  assert.equal(approvals.chiTietClip(ready.id).co_the_duyet, true);
  const [youtubeTarget, facebookTarget] = approvals.chiTietClip(ready.id).kenh_duyet;
  assert.ok(youtubeTarget.ket_noi);
  assert.equal(facebookTarget.ket_noi, false);
  assert.equal(facebookTarget.can_chon_dich, true);
  const noWorker = async () => {};
  assert.throws(() => approvals.duyetClip(ready.id, [], noWorker), /ít nhất một kênh/);
  assert.throws(
    () => approvals.duyetClip(ready.id, [facebook.id], noWorker),
    /Kênh đăng đã thay đổi/,
  );
  ghiBiMatKenh(facebook.id, { dich: 'page-test' });
  assert.equal(approvals.chiTietClip(ready.id).kenh_duyet[1].ten, 'Trang thử');
  assert.equal(approvals.chiTietClip(ready.id).kenh_duyet[1].ket_noi, true);
  let approvedCount = 0;
  approvals.duyetClip(ready.id, [account.id, account.id], async () => {
    approvedCount++;
  });
  assert.equal(approvedCount, 1);
  assert.equal(approvals.chiTietClip(ready.id).stage, 'chuyen-dang');
  assert.deepEqual(docJson(stateFile, null).lich_su.find((run) => run.id === ready.id).duyet_kenh, [
    account.id,
  ]);
  assert.throws(() => approvals.duyetClip(ready.id, [account.id], noWorker), /Chỉ duyệt/);
  assert.equal(jobs.ds().length, 0);
  ghiBiMatKenh(account.id, null, { thayThe: true });

  const clip = {
    id: 'clip-test-register',
    hoSo: hs.id,
    kenh: [account.id],
    file: media,
    thumbnail,
    info: { giay: 53, rong: 2160, cao: 3840 },
    ai: 'chatgpt',
    plan: {
      chu_de: 'Kiểm tra xe trước buổi đạp',
      model: 'gpt-6.2-sol',
      noi_dung: { youtube: { tieu_de: 'Kiểm tra xe', mo_ta: 'Nội dung đã dựng.' } },
      anh_bia: { chu: 'Kiểm tra xe' },
    },
  };
  const job = jobs.nhanClipAi(clip);
  assert.equal(jobs.nhanClipAi(clip), job, 'handoff registers the same library entry only once');
  assert.equal(job.trang_thai, 'cho-duyet', 'the finished clip bypasses the old AI pipeline');
  assert.equal(jobs.biaDangChon(job), thumbnail);
  assert.equal(job.noi_dung.youtube.tieu_de, 'Kiểm tra xe');
  assert.throws(() => jobs.dang(job.id, [account.id]), /chưa đăng nhập/);
  jobs.luuNgay();
  assert.equal(jobs.ds().length, 1);
  console.log(
    'Clip AI schedule, recovery, channel reuse, orders, originality, effects and publisher handoff OK.',
  );
} finally {
  fs.rmSync(folder, { recursive: true, force: true });
}
