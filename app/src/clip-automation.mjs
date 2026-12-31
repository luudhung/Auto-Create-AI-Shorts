import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DU_LIEU, docJson, ghiJson, biMat, biMatKenh } from './config.mjs';
import * as HS from './profiles.mjs';
import * as V from './jobs.mjs';
import { caiDatClip, runtimeClip, SKILLS } from './clip-settings.mjs';
import { kiemHinhStory, nghienCuuClip, vietChuyenTuNghienCuu } from './clip-ai-provider.mjs';
import { isStorySkill, hasWordTiming } from './clip-animation-skills.mjs';
import { dungClip, LoiDoDaiLoiDoc } from './clip-render.mjs';
import { thongTin } from './media.mjs';
import { layPhongCach, suaPhongCach, tomTatPhongCach } from './clip-style.mjs';
import { hieuLenh, xepLenh, lenhChoLich, tuyChonSanPham } from './clip-orders.mjs';
import { kiemTrung } from './clip-originality.mjs';
import { LoiCanhStory } from './clip-story-plan.mjs';
import { chatFeedback, readFeedback, forgetFeedback } from './clip-feedback.mjs';

const ROOT = path.join(DU_LIEU, 'clip-ai', 'runs');
const STATE = path.join(DU_LIEU, 'clip-ai', 'lich.json');
const state = docJson(STATE, { nganh: [], lich_su: [] });
state.lenh ??= [];
const ongoing = new Set([
  'cho',
  'nghien-cuu',
  'viet-kich-ban',
  'kiem-tra',
  'doc-giong',
  'render',
  'kiem-tra-hinh',
  'chuyen-dang',
]);
const persist = () => ghiJson(STATE, state);
const industry = (id) => state.nganh.find((item) => item.id === id);
export function canNganh(id) {
  const niche = industry(id);
  if (!niche) throw new Error('Không tìm thấy ngành hàng.');
  return niche;
}
export function gopY(id, body) {
  const niche = canNganh(id);
  if (!body) return readFeedback(id);
  if (body.forget) return forgetFeedback(id, body);
  const run = body.clip && runById(body.clip);
  if (!body.clip) return chatFeedback(niche, body, null);
  if (!run || run.nganh_id !== id) throw new Error('Clip không thuộc ngành hàng này.');
  const project = projectOf(run);
  const plan = docJson(path.join(project, 'ke-hoach.json'), null);
  const scene = Number(body.scene || 0);
  if (!Number.isInteger(scene) || scene < 0 || scene > (plan?.canh.length || 0))
    throw new Error('Chọn lại cảnh cần sửa.');
  const samples = docJson(path.join(project, 'kiem-tra-ky-thuat.json'), null)?.samples || [];
  const frames = samples
    .filter((s) => (scene ? s.scene === scene : true))
    .map((s) => ({ ...s, file: path.join(project, 'kiem-tra', path.basename(s.file)) }))
    .filter((s) => fs.existsSync(s.file));
  const review = docJson(path.join(project, 'kiem-tra-hinh.json'), null);
  return chatFeedback(niche, body, {
    id: run.id,
    scene,
    images: frames.map((s) => s.file),
    clip: {
      chu_de: run.chu_de,
      skill: run.skill_dung,
      scene,
      canh: plan?.canh,
      kiem_tra: review?.checks,
      thu_tu_anh: frames.map((s) => ({ canh: s.scene, giay: s.seconds })),
    },
  });
}
const runById = (id) => state.lich_su.find((item) => item.id === id);
const rollup = (job, kid) => job?.dang?.[kid]?.trang_thai || 'chua-dang';
const projectOf = (run) => path.join(ROOT, run.id);
let active = '';
let timer;

export function luuNganh(id, data) {
  const previous = id && industry(id);
  if (id && !previous) throw new Error('Không tìm thấy ngành hàng.');
  const name = String(data.ten || '')
    .trim()
    .slice(0, 250);
  if (!name) throw new Error('Nhập tên ngành hàng, ví dụ Xe đạp và chạy bộ.');
  const ai = data.ai;
  if (!['chatgpt', 'claude'].includes(ai)) throw new Error('Chọn ChatGPT hoặc Claude.');
  const skill = data.skill || previous?.skill || 'tu-dong';
  if (!Object.hasOwn(SKILLS, skill)) throw new Error('Chọn skill animation hợp lệ.');
  const editorial = data.nguon_bien_tap ?? previous?.nguon_bien_tap ?? 'nhip-clip';
  if (!['nhip-clip', 'ytm'].includes(editorial)) throw new Error('Chọn nguồn biên tập hợp lệ.');
  if (!Array.isArray(data.gio)) throw new Error('Nhập giờ theo định dạng HH:mm.');
  const hours = [...new Set(data.gio.map((hour) => String(hour).trim()).filter(Boolean))].sort();
  if (hours.length > 24 || hours.some((hour) => !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hour)))
    throw new Error('Nhập tối đa 24 khung giờ theo dạng 10:00, 12:00, 14:00, 19:00.');
  const channels = Array.isArray(data.kenh) ? [...new Set(data.kenh)] : [];
  if (channels.some((kid) => typeof kid !== 'string' || !HS.kenh(kid)))
    throw new Error('Một kênh đã bị xóa. Tải lại danh sách rồi chọn lại kênh.');
  const enabled = data.bat === true;
  const autoPublish = data.tu_dang === true;
  if (enabled && !hours.length)
    throw new Error('Hãy thêm ít nhất một khung giờ trước khi bật lịch.');
  if (enabled && autoPublish && !channels.length)
    throw new Error('Hãy chọn ít nhất một kênh trước khi bật tự đăng.');
  const update = {
    id: id || crypto.randomUUID(),
    ten: name,
    ai,
    skill,
    nguon_bien_tap: editorial,
    cho_duyet_greybox:
      typeof data.cho_duyet_greybox === 'boolean'
        ? data.cho_duyet_greybox
        : previous?.cho_duyet_greybox === true,
    gio: hours,
    kenh: channels,
    bat: enabled,
    tu_dang: autoPublish,
    dung_phong_cach:
      typeof data.dung_phong_cach === 'boolean'
        ? data.dung_phong_cach
        : previous?.dung_phong_cach !== false,
    goc: String(data.goc || '')
      .trim()
      .slice(0, 1500),
  };
  if (previous && previous.skill !== skill && tomTatPhongCach(id)?.renderer) {
    const guide = layPhongCach(id);
    if (guide) suaPhongCach(id, { ...guide, renderer: isStorySkill(skill) ? skill : '' });
  }
  if (previous) Object.assign(previous, update);
  else state.nganh.push(update);
  if (previous && !enabled) stopQueued(id, 'Ngành hàng đã tạm dừng.');
  persist();
  return update;
}

function stopQueued(id, reason) {
  for (const run of state.lich_su) {
    if (
      run.nganh_id === id &&
      !run.thu &&
      !run.duyet_kenh &&
      ongoing.has(run.stage) &&
      run.id !== active
    ) {
      run.stage = 'da-huy';
      run.chi_tiet = reason;
    }
  }
}

export function xoaNganh(id) {
  if (!industry(id)) throw new Error('Không tìm thấy ngành hàng.');
  if (tomTatPhongCach(id)?.dang_hoc)
    throw new Error('Hãy đợi AI học xong trước khi xóa ngành hàng.');
  state.nganh = state.nganh.filter((item) => item.id !== id);
  for (const order of state.lenh) if (order.nganh_id === id) order.cancelled = true;
  stopQueued(id, 'Ngành hàng đã được xóa.');
  persist();
}

export function boKenhClip(kid) {
  let changed = false;
  for (const niche of state.nganh) {
    if (!niche.kenh.includes(kid)) continue;
    niche.kenh = niche.kenh.filter((id) => id !== kid);
    changed = true;
  }
  if (changed) persist();
}

export function gioDiaPhuong(now, zone) {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const { year, month, day, hour, minute } = Object.fromEntries(
    format.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return { date: [year, month, day].join('-'), time: hour + ':' + minute };
}

function makeRun(niche, slot, settings, trial = false) {
  return {
    id: crypto.randomUUID(),
    nganh_id: niche.id,
    nganh: niche.ten,
    goc: niche.goc,
    ai: niche.ai,
    skill: niche.skill,
    nguon_bien_tap: niche.nguon_bien_tap ?? 'nhip-clip',
    cho_duyet_greybox: niche.cho_duyet_greybox === true,
    dung_phong_cach: niche.dung_phong_cach !== false,
    slot,
    settings,
    kenh: [...niche.kenh],
    thu: trial,
    tu_dang: niche.tu_dang && !trial,
    tao_luc: Date.now(),
    cap_nhat: Date.now(),
    stage: 'cho',
    chi_tiet: 'Đang chờ đến lượt.',
    targets: [],
    ...(trial ? {} : lenhChoLich(state.lenh, niche.id, slot)),
  };
}

export async function raLenh(id, body) {
  const niche = canNganh(id);
  if (!niche.bat || !niche.gio.length) throw new Error('Bật lịch ngành hàng trước khi ra lệnh.');
  const local = gioDiaPhuong(new Date(), caiDatClip().mui_gio);
  const parsed = await hieuLenh(niche, body, local);
  const now = gioDiaPhuong(new Date(), caiDatClip().mui_gio);
  const order = xepLenh(canNganh(id), parsed, now, state.lich_su, state.lenh);
  state.lenh.push(order);
  persist();
  return order;
}

export function huyLenh(id) {
  const order = state.lenh.find((item) => item.id === id);
  if (!order || order.cancelled) throw new Error('Lệnh đã hủy hoặc không còn tồn tại.');
  order.cancelled = true;
  persist();
}

export function nhanLich(now = new Date()) {
  const settings = caiDatClip();
  const { date, time } = gioDiaPhuong(now, settings.mui_gio);
  const slot = date + ' ' + time;
  let added = 0;
  for (const niche of state.nganh) {
    if (!niche.bat || !niche.gio.includes(time)) continue;
    if (state.lich_su.some((r) => r.nganh_id === niche.id && r.slot === slot && !r.thu)) continue;
    state.lich_su.push(makeRun(niche, slot, settings));
    added++;
  }
  if (added) persist();
  return added;
}

function doiBuoc(run, stage, note) {
  run.stage = stage;
  run.chi_tiet = note;
  run.cap_nhat = Date.now();
  persist();
}

function approvalChannels(run, channels = HS.bangKenh()) {
  const credentials = biMat();
  return (industry(run.nganh_id)?.kenh || [])
    .map((id) => channels.get(id))
    .filter(Boolean)
    .map((row) => {
      const channel = biMatKenh(row.id, credentials);
      const needsDestination =
        (row.cach === 'trinh-duyet' &&
          ['facebook', 'youtube'].includes(row.nt) &&
          !channel?.ds_dich?.some((destination) => destination.id === channel.dich)) ||
        (row.cach === 'api' && row.nt === 'facebook' && Boolean(channel?.cho_chon?.length));
      return {
        id: row.id,
        nt: row.nt,
        ten: row.ten || row.nhan,
        ho_so: row.ten_ho_so,
        ket_noi: row.ket_noi && !needsDestination,
        can_chon_dich: row.ket_noi && needsDestination,
      };
    });
}

function canApprove(run) {
  return (
    ['cho-duyet', 'san-sang'].includes(run.stage) &&
    fs.existsSync(clipFiles(run).video) &&
    fs.existsSync(path.join(projectOf(run), 'ke-hoach.json'))
  );
}

export function duyetGreybox(id, signature, kick = work) {
  const run = runById(id);
  if (
    !run ||
    run.stage !== 'cho-duyet-greybox' ||
    !signature ||
    signature !== run.phien_greybox ||
    signature !== docJson(path.join(projectOf(run), 'greybox', 'version.json'), null)?.signature ||
    !fs.existsSync(clipFiles(run).greybox)
  )
    throw new Error('Greybox đã đổi hoặc chưa sẵn sàng. Mở lại chi tiết clip.');
  run.greybox_da_duyet = signature;
  doiBuoc(run, 'cho', 'Đã duyệt greybox. Đang chờ xuất bản dựng.');
  kick().catch(console.error);
}

export function duyetClip(id, targets, kick = work) {
  const run = runById(id);
  if (!run || !canApprove(run)) throw new Error('Chỉ duyệt được bản nháp đã xuất video.');
  if (!Array.isArray(targets) || !targets.length || targets.some((id) => typeof id !== 'string'))
    throw new Error('Chọn ít nhất một kênh để gửi đăng.');
  const ready = new Set(
    approvalChannels(run)
      .filter((row) => row.ket_noi)
      .map((row) => row.id),
  );
  const selected = [...new Set(targets)];
  if (selected.some((kid) => !ready.has(kid)))
    throw new Error('Kênh đăng đã thay đổi hoặc cần kết nối lại. Mở lại bản nháp để kiểm tra.');
  run.duyet_kenh = selected;
  doiBuoc(run, 'chuyen-dang', 'Đã duyệt. Đang chờ bộ đăng bài nhận clip.');
  kick().catch(console.error);
}

function available(run) {
  if (run.duyet_kenh) return run.duyet_kenh.filter((kid) => HS.kenh(kid));
  const niche = industry(run.nganh_id);
  if (!niche?.bat || !niche.tu_dang) return [];
  return run.kenh.filter((kid) => niche.kenh.includes(kid) && HS.kenh(kid));
}

function groupTargets(run, channels) {
  const groups = new Map();
  for (const kid of channels) {
    const channel = HS.kenh(kid);
    if (!channel) continue;
    const profile = channel.ho_so;
    let group = groups.get(profile);
    if (!group) {
      const id = crypto
        .createHash('sha256')
        .update(run.id + '/' + profile)
        .digest('hex')
        .slice(0, 24);
      group = { id, ho_so: profile, kenh: [] };
      groups.set(profile, group);
    }
    group.kenh.push(kid);
  }
  return [...groups.values()];
}

function handoff(run, media, plan) {
  const stillSelected = available(run);
  const selected = run.targets.length
    ? run.targets.flatMap((target) => target.kenh)
    : stillSelected;
  if (!selected.length) throw new Error('Lịch tự đăng chưa có kênh đích đang được chọn.');
  if (!run.targets.length) {
    run.targets = groupTargets(run, selected);
    persist();
  }
  for (const target of run.targets) {
    const eligible = target.kenh.filter((kid) => stillSelected.includes(kid));
    if (!eligible.length) continue;
    const job = V.nhanClipAi({
      ...media,
      id: target.id,
      hoSo: target.ho_so,
      kenh: eligible,
      plan,
      ai: run.ai,
      tuyChon: Object.fromEntries(eligible.map((kid) => [kid, tuyChonSanPham(kid, run.product)])),
    });
    const pending = eligible.filter((kid) => !job.dang[kid]);
    if (!pending.length) continue;
    try {
      V.dang(job.id, pending);
    } catch (error) {
      target.loi = error.message;
    }
    V.luuNgay();
  }
}

async function processRun(run) {
  const project = projectOf(run);
  try {
    fs.mkdirSync(project, { recursive: true });
    const planPath = path.join(project, 'ke-hoach.json');
    let plan = docJson(planPath, null);
    if (run.duyet_kenh) {
      const files = clipFiles(run);
      if (!plan || !fs.existsSync(files.video))
        throw new Error('Thiếu video hoặc kịch bản đã duyệt.');
      const info = run.media || (await thongTin(files.video));
      handoff(run, { file: files.video, thumbnail: files['anh-bia'], info }, plan);
      doiBuoc(run, 'da-chuyen', 'Đã duyệt và gửi clip sang bộ đăng bài.');
      return;
    }
    let style, history, recent;
    if (!plan) {
      const runtime = runtimeClip(run.settings);
      if (runtime.missing.length)
        throw new Error('Thiếu ' + runtime.missing.join(', ') + '. Xem Thiết lập clip AI.');
      if (run.tu_dang && !available(run).length) throw new Error('Lịch chưa có kênh đích.');
      recent = state.lich_su
        .filter((r) => r.chu_de && r.id !== run.id && !r.ban_sua)
        .map((r) => ({
          topic: r.chu_de,
          angle: r.goc_moi || '',
          id: r.id,
          nganh: r.nganh,
          issue: r.van_de || '',
          solution: r.cach_giai || '',
        }));
      run.gop_y = readFeedback(run.nganh_id).rules;
      if (!run.ban_sua)
        doiBuoc(run, 'nghien-cuu', 'Đang nghiên cứu chủ đề, tìm và đối chiếu nguồn.');
      style = run.dung_phong_cach !== false ? layPhongCach(run.nganh_id) : null;
      if (style) fs.writeFileSync(path.join(project, 'phong-cach.md'), style.markdown, 'utf8');
      history = recent.map(({ topic, angle, issue, solution }) => ({
        topic,
        angle,
        issue,
        solution,
      }));
      if (!style) fs.rmSync(path.join(project, 'phong-cach.md'), { force: true });
      const progress = (stage, note) => doiBuoc(run, stage, note);
      if (run.ban_sua) {
        const original = docJson(path.join(ROOT, run.ban_sua, 'ke-hoach.json'), null);
        if (!original) throw new Error('Thiếu kịch bản của clip gốc.');
        const research = {
          chu_de: original.chu_de,
          nghien_cuu: original.nghien_cuu,
          nguon: original.nguon,
          goc_moi: original.goc_moi,
          luot_tim: original.luot_tim,
        };
        ghiJson(path.join(project, 'nghien-cuu.json'), research);
        progress('viet-kich-ban', 'Đang sửa bản nháp theo góp ý của bạn.');
        plan = await vietChuyenTuNghienCuu(
          { ...run, skill: original.skill, customCartoon: Boolean(original.mo_hinh) },
          project,
          [],
          research,
          style,
          '',
          'Đây là bản sửa của chính clip này. Giữ chủ đề và nguồn, chỉ chỉnh những điểm có liên quan. ' +
            JSON.stringify({
              canh: original.canh,
              mo_hinh: original.mo_hinh,
              yeu_cau: run.yeu_cau_sua,
            }),
        );
      }
      for (let attempt = 0; !run.ban_sua && attempt < 3; attempt++) {
        if (attempt) progress('nghien-cuu', 'Đang nghiên cứu một góc mới để tránh trùng nội dung.');
        try {
          plan = await nghienCuuClip(
            { ...run, skill: style?.renderer || run.skill },
            project,
            history,
            runtime.root,
            style,
            progress,
          );
        } catch (error) {
          if (!(error instanceof LoiCanhStory) || attempt === 2) throw error;
          const study = docJson(path.join(project, 'nghien-cuu.json'), null);
          history.push({
            topic: study?.chu_de || '',
            angle:
              'Đề tài đã thử chưa đủ hình và hành động để dựng. Hãy nghiên cứu đề tài khác. ' +
              error.message,
          });
          continue;
        }
        progress('kiem-tra', 'Đang so sánh ý tưởng và lời thoại với các clip đã làm.');
        const conflict = await kiemTrung(run, plan, recent, ROOT, project);
        if (!conflict) break;
        history.push({ topic: plan.chu_de, angle: 'Đã loại vì ' + conflict });
        plan = null;
      }
      if (!plan)
        throw new Error('Ba lượt nghiên cứu đều trùng ý đã dùng. Hãy thử lại với định hướng mới.');
      ghiJson(planPath, plan);
    }
    run.chu_de = plan.chu_de;
    run.goc_moi = plan.goc_moi;
    if (isStorySkill(plan.skill)) {
      run.van_de = plan.van_de;
      run.cach_giai = plan.cach_giai;
    }
    run.skill_dung = plan.skill;
    run.model = plan.model;
    run.effort = plan.effort;
    const inspect = (stills = null) =>
      kiemHinhStory(run, plan, project, stills, {
        progress: (done, total, role) =>
          doiBuoc(run, 'kiem-tra-hinh', `Đã xong ${done}/${total} lượt kiểm định hình · ${role}`),
      });
    const render = (allowRevision = Boolean(history), previousReview = null) =>
      dungClip(plan, run.settings, project, (stage, note) => doiBuoc(run, stage, note), {
        allowRevision,
        confirmGreybox: ({ signature }) => {
          run.phien_greybox = signature;
          return !run.cho_duyet_greybox || run.greybox_da_duyet === signature;
        },
        review: (stills) => previousReview || inspect(stills),
      });
    const revise = async (reason) => {
      const research = docJson(path.join(project, 'nghien-cuu.json'), null);
      const next = await vietChuyenTuNghienCuu(
        { ...run, skill: plan.skill, customCartoon: Boolean(plan.mo_hinh) },
        project,
        history,
        research,
        style,
        '',
        (run.ban_sua
          ? 'Giữ các yêu cầu sửa của chủ kênh. ' + JSON.stringify(run.yeu_cau_sua) + '\n'
          : '') +
          reason +
          '\nKế hoạch cần sửa:\n' +
          JSON.stringify({ canh: plan.canh, mo_hinh: plan.mo_hinh }),
      );
      const conflict = run.ban_sua ? '' : await kiemTrung(run, next, recent, ROOT, project);
      if (conflict) throw new Error('Bản sửa trùng nội dung. ' + conflict);
      plan = next;
      for (const file of ['vo.wav', 'vo.vi.json'])
        fs.rmSync(path.join(project, 'audio', file), { force: true });
      run.van_de = plan.van_de;
      run.cach_giai = plan.cach_giai;
      run.model = plan.model;
      run.effort = plan.effort;
      fs.rmSync(path.join(project, 'kiem-tra-hinh.json'), { force: true });
      ghiJson(planPath, plan);
    };
    let media;
    try {
      media = await render();
    } catch (error) {
      if (!(error instanceof LoiDoDaiLoiDoc) || !history) throw error;
      doiBuoc(run, 'viet-kich-ban', 'Đang bổ sung diễn biến vì lời đọc đo được quá ngắn.');
      await revise(error.message);
      media = await render();
    }
    if (media.review?.revisable && history) {
      doiBuoc(run, 'viet-kich-ban', 'Đang chỉnh lại các cảnh theo kết quả kiểm tra ảnh.');
      const review = media.review;
      try {
        await revise('Sửa cảnh theo ảnh kiểm tra, giữ chủ đề và nguồn. ' + JSON.stringify(review));
      } catch (error) {
        review.revisable = false;
        review.note = 'Chưa tạo được bản sửa. ' + error.message + ' ' + review.note;
        ghiJson(path.join(project, 'kiem-tra-hinh.json'), review);
      }
      media = await render(false, review.revisable ? null : review);
    }
    if (media.greybox) {
      doiBuoc(run, 'cho-duyet-greybox', 'Greybox đã có lời đọc. Xem và duyệt trước khi xuất clip.');
      return;
    }
    run.media = media.info;
    if (isStorySkill(plan.skill)) {
      if (!hasWordTiming(plan.skill))
        doiBuoc(run, 'kiem-tra-hinh', 'Đang kiểm tra các cảnh bằng ảnh không có chữ.');
      const review =
        (hasWordTiming(plan.skill) && docJson(path.join(project, 'kiem-tra-hinh.json'), null)) ||
        (await inspect());
      if (!review.passed) {
        doiBuoc(run, 'cho-duyet', 'Bản nháp chờ duyệt. ' + review.note);
        return;
      }
    }
    const niche = industry(run.nganh_id);
    if (!run.tu_dang || !niche?.bat || !niche.tu_dang) {
      doiBuoc(run, 'san-sang', 'Đã xuất video, phụ đề, caption và ảnh bìa.');
      return;
    }
    doiBuoc(run, 'chuyen-dang', 'Đang tạo lượt đăng cho các kênh đã chọn.');
    handoff(run, media, plan);
    doiBuoc(run, 'da-chuyen', 'Đã chuyển clip sang bộ đăng bài.');
  } catch (error) {
    doiBuoc(run, 'loi', error.message || 'Không hoàn thành được clip.');
  }
}

async function work() {
  if (active) return;
  const run = state.lich_su.find((item) => ongoing.has(item.stage));
  if (!run) return;
  active = run.id;
  try {
    await processRun(run);
  } finally {
    active = '';
    setImmediate(() => work().catch(console.error));
  }
}

export function khoiDongClip() {
  if (timer) return;
  const tick = () => {
    try {
      nhanLich();
      work().catch(console.error);
    } catch (error) {
      console.error('[Clip AI]', error.message);
    }
  };
  tick();
  timer = setInterval(tick, 5000);
  timer.unref();
}

export function clipThu(id, { lamNgay = false, banSua = '', messageId = '' } = {}) {
  const niche = canNganh(id);
  if (state.lich_su.some((r) => r.thu && r.nganh_id === id && ongoing.has(r.stage)))
    throw new Error('Ngành hàng đã có một lượt làm thủ công đang chạy hoặc đang chờ.');
  const settings = caiDatClip();
  const { date, time } = gioDiaPhuong(new Date(), settings.mui_gio);
  const run = makeRun(niche, lamNgay ? date + ' ' + time : 'Bản thử', settings, true);
  if (banSua) {
    const original = runById(banSua);
    if (
      !original ||
      original.nganh_id !== id ||
      ongoing.has(original.stage) ||
      !fs.existsSync(path.join(projectOf(original), 'ke-hoach.json'))
    )
      throw new Error('Chọn clip đã có kịch bản để sửa.');
    const messages = readFeedback(id).messages.filter((m) => m.clip === banSua);
    const note = messages.find((m) => m.id === messageId);
    if (!note) throw new Error('Hãy gửi góp ý cho clip này trước khi dựng bản sửa.');
    run.ban_sua = banSua;
    run.yeu_cau_sua = messages
      .slice(-8)
      .map((m) => ({ canh: m.scene, noi_dung: m.text, phan_hoi: m.reply }));
    run.product = original.product || null;
    run.skill = original.skill_dung;
    run.slot = 'Bản sửa';
  }
  if (lamNgay) run.lam_ngay = true;
  state.lich_su.push(run);
  persist();
  work().catch(console.error);
  return run.id;
}

export function thuLaiClip(id) {
  const run = runById(id);
  if (!run || run.stage !== 'loi') throw new Error('Chỉ thử lại một lượt đang lỗi.');
  if (!run.duyet_kenh && !run.thu && !industry(run.nganh_id)?.bat)
    throw new Error('Hãy bật lại lịch ngành hàng trước.');
  // Recover the existing plan and media. New settings apply once a plan has not yet been written.
  if (!fs.existsSync(path.join(projectOf(run), 'ke-hoach.json'))) {
    const niche = industry(run.nganh_id);
    if (!niche) throw new Error('Ngành hàng đã bị xóa.');
    run.settings = caiDatClip();
    run.ai = niche.ai;
    if (!run.ban_sua) run.skill = niche.skill;
    run.nguon_bien_tap = niche.nguon_bien_tap ?? 'nhip-clip';
    run.cho_duyet_greybox = niche.cho_duyet_greybox === true;
    run.dung_phong_cach = niche.dung_phong_cach !== false;
    run.kenh = [...niche.kenh];
  }
  doiBuoc(run, 'cho', 'Đã đưa lượt lỗi trở lại hàng đợi.');
  work().catch(console.error);
}

export function dangLaiClip(id, kid) {
  const run = runById(id);
  const target = run?.targets.find((entry) => entry.kenh.includes(kid));
  const job = target && V.lay(target.id);
  if (!job || !HS.kenh(kid)) throw new Error('Không còn lượt đăng hoặc kênh này.');
  if (!['loi', 'chua_dn', 'chua-dang'].includes(rollup(job, kid)))
    throw new Error('Lượt đăng kênh này đã được gửi.');
  V.dang(job.id, [kid]);
  target.loi = '';
  V.luuNgay();
  persist();
}

function publicRun(run, detailed, channels = HS.bangKenh()) {
  const {
    id,
    nganh_id,
    nganh,
    chu_de,
    slot,
    stage,
    chi_tiet,
    skill_dung,
    ai,
    model,
    effort,
    thu,
    media,
    cap_nhat,
  } = run;
  const files = clipFiles(run);
  const result = {
    id,
    nganh_id,
    nganh,
    chu_de,
    slot,
    stage,
    chi_tiet,
    skill_dung,
    ai,
    model,
    effort,
    thu,
    media,
    cap_nhat,
    lam_ngay: run.lam_ngay === true,
    nguon_bien_tap: run.nguon_bien_tap ?? 'nhip-clip',
    ban_sua: run.ban_sua || '',
    dang_chay: ongoing.has(stage),
    co_clip: fs.existsSync(files.video),
    co_greybox: fs.existsSync(files.greybox),
    phien_greybox: stage === 'cho-duyet-greybox' ? run.phien_greybox : '',
    se_tu_dang:
      run.tu_dang === true && Boolean(industry(nganh_id)?.bat && industry(nganh_id)?.tu_dang),
    co_the_duyet: canApprove(run),
    co_ke_hoach: fs.existsSync(path.join(projectOf(run), 'ke-hoach.json')),
    product: run.product || null,
    instructions: run.instructions || [],
    kenh: run.targets.flatMap((target) => {
      const job = V.lay(target.id);
      return target.kenh.map((kid) => ({
        id: kid,
        ten: HS.tenDayDu(kid, channels),
        trang_thai: rollup(job, kid),
        link: job?.dang?.[kid]?.link || '',
        loi: job?.dang?.[kid]?.loi || (!job?.dang?.[kid] ? target.loi || '' : ''),
        co_viec: Boolean(job && channels.has(kid)),
        gian_doan: Boolean(job?.dang?.[kid]?.gian_doan),
      }));
    }),
  };
  if (detailed) {
    const project = projectOf(run);
    result.co_nganh = Boolean(industry(nganh_id));
    if (result.co_the_duyet) result.kenh_duyet = approvalChannels(run, channels);
    result.ke_hoach = docJson(path.join(project, 'ke-hoach.json'), null);
    const assets =
      docJson(path.join(project, 'bo-dung.json'), null)?.scene_assets ||
      docJson(path.join(project, 'greybox', 'version.json'), null)?.scenes;
    result.moc_canh =
      assets?.map(({ scene, start, end, shots }) => ({ scene, start, end, shots })) || [];
    result.co_log = fs.existsSync(files.log);
    result.co_kiem_tra = fs.existsSync(files['kiem-tra']);
    if (hasWordTiming(run.skill_dung))
      result.kiem_tra_hinh = docJson(path.join(project, 'kiem-tra-hinh.json'), null);
  }
  return result;
}

export function trangClip() {
  const settings = caiDatClip();
  const { missing, voices } = runtimeClip(settings);
  const channels = HS.bangKenh();
  return {
    nganh: state.nganh.map((niche) => ({
      ...niche,
      nguon_bien_tap: niche.nguon_bien_tap ?? 'nhip-clip',
      phong_cach: tomTatPhongCach(niche.id),
    })),
    lenh: state.lenh.slice(-100).reverse(),
    lich_su: state.lich_su
      .slice(-70)
      .reverse()
      .map((run) => publicRun(run, false, channels)),
    bo_chay: { san_sang: !missing.length, thieu: missing, giong: voices[0]?.device || '' },
    gio_dia_phuong: gioDiaPhuong(new Date(), settings.mui_gio),
    settings,
    skills: SKILLS,
  };
}

export function chiTietClip(id) {
  const run = runById(id);
  if (!run) return null;
  return publicRun(run, true);
}

function clipFiles(run) {
  const project = projectOf(run);
  return {
    video:
      run.stage === 'loi' && !fs.existsSync(path.join(project, 'clip.mp4'))
        ? path.join(project, 'clip.part.mp4')
        : path.join(project, 'clip.mp4'),
    greybox: path.join(project, 'greybox', 'greybox.mp4'),
    'anh-bia': path.join(project, 'thumbnail.jpg'),
    'phu-de': path.join(project, 'phu-de.srt'),
    'phong-cach': path.join(project, 'phong-cach.md'),
    'kiem-tra': path.join(project, 'kiem-tra-ky-thuat.json'),
    log: path.join(project, 'render.log'),
  };
}

export function fileClip(id, type) {
  const run = runById(id);
  if (!run) return '';
  const files = clipFiles(run);
  return Object.hasOwn(files, type) ? files[type] : '';
}
