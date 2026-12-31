import { esc, hoiOk } from '/web/shared.js';
import { setMarkup } from '/web/ui-render.js';
import { moCauHinhKenh } from '/web/channel-settings.js';
import { stylePanel } from '/web/clip-style.js';
import { ordersPanel } from '/web/clip-orders.js';

const STAGE = {
  cho: 'Đang chờ',
  'nghien-cuu': 'Đang nghiên cứu',
  'viet-kich-ban': 'Đang viết kịch bản',
  'kiem-tra': 'Đang kiểm tra trùng ý',
  'doc-giong': 'Đang đọc lời thoại',
  render: 'Đang render',
  'kiem-tra-hinh': 'Đang kiểm tra hình',
  'cho-duyet': 'Bản nháp chờ duyệt',
  'cho-duyet-greybox': 'Chờ duyệt greybox',
  'chuyen-dang': 'Đang bàn giao',
  'da-chuyen': 'Đã bàn giao',
  'san-sang': 'Đã xuất clip',
  'da-huy': 'Đã hủy',
  loi: 'Lỗi',
};
const POST = {
  cho: 'Chờ đăng',
  dang: 'Đang đăng',
  xong: 'Đã đăng',
  hen: 'Đã hẹn',
  loi: 'Lỗi đăng',
  chua_dn: 'Cần đăng nhập',
  'chua-dang': 'Chưa đăng',
};
const PLATFORM = { tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', shopee: 'Shopee' };
const AI = { chatgpt: 'ChatGPT', claude: 'Claude' };
const DOCS = {
  chatgpt: 'https://developers.openai.com/codex/cli/',
  claude: 'https://code.claude.com/docs/en/setup',
};
const chip = (name, tone = '') =>
  '<span class="clip-chip" data-tone="' + tone + '">' + esc(name) + '</span>';
const button = (label, data, id = '', primary = false, disabled = false) =>
  '<button type="button" class="nut nho' +
  (primary ? ' chinh' : '') +
  '" data-' +
  data +
  '="' +
  esc(id) +
  '"' +
  (disabled ? ' disabled' : '') +
  '>' +
  esc(label) +
  '</button>';
const control = (form, name) => form.elements.namedItem(name);
const runMoment = (run) => (run.lam_ngay ? '<span>Làm ngay</span> · ' : '') + esc(run.slot);
function channelStatus(channel) {
  if (channel.cach === 'trinh-duyet') {
    if (!channel.ket_noi) return 'login';
    if (
      (channel.nt === 'facebook' || channel.nt === 'youtube') &&
      !channel.dich_ds?.some((destination) => destination.id === channel.dich)
    ) {
      return 'destination';
    }
  } else if (channel.nt === 'facebook' && channel.cho_chon?.length) {
    return 'destination';
  }
  return channel.ket_noi ? 'ready' : 'login';
}

function safeHref(value) {
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol)) return esc(url.href);
  } catch {}
  return '';
}

export function giaoDienClip(root, goi, navigate) {
  const $ = (selector) => root.querySelector(selector);
  const post = (suffix, body) => goi('clip-ai/' + suffix, body);
  const indDialog = $('#clip-industry-dialog');
  const settingsDialog = $('#clip-settings-dialog');
  const detailDialog = $('#clip-run-dialog');
  const feedback = $('#clip-feedback');
  const feedbackForm = feedback.querySelector('form');
  const thread = $('#clip-feedback-thread');
  const reviseButton = $('#clip-feedback-revise');
  let conversation;
  let feedbackBusy = false;
  const youtubeDialog = $('#clip-youtube-dialog');
  const indForm = $('#clip-industry-form');
  const settingsForm = $('#clip-settings-form');
  const editorial = control(indForm, 'nguon_bien_tap');
  const industryYtm = $('#clip-ytm-industry-connection');
  const ytmStatuses = root.querySelectorAll('[data-ytm-status]');
  const ytmButtons = root.querySelectorAll('[data-ytm-login]');
  const approve = $('#clip-approve');
  const approveForm = approve.querySelector('form');
  const approveSubmit = approveForm.querySelector('button[type="submit"]');
  let approving;
  const ytmRefresh = $('#clip-ytm-refresh');
  const ytmSettings = $('#clip-ytm-settings');
  let ytmTimer;
  let ytmRequest = false;
  const channelForm = $('#clip-channel-form');
  const youtubeForm = $('#clip-youtube-form');
  const youtubeSubmit = youtubeForm.querySelector('button[type="submit"]');
  const youtubeClose = youtubeForm.querySelector('[data-clip-close]');
  const panels = ['industries', 'style', 'orders', 'schedule', 'scripts', 'history', 'channels'];
  const loginUntil = {};
  const channelBusy = new Set();
  const startingClips = new Set();
  let state;
  let profiles = [];
  let accounts = {};
  let view = 'industries';
  let editing = '';
  let loading;
  let authLoading;
  let profileSelected = '';
  let active = false;
  let youtubeChannel = '';

  const byId = (id) => state?.nganh.find((row) => row.id === id);
  const styles = stylePanel(root, post, notice, update, navigate);
  const orders = ordersPanel(root, post, update);
  const allChannels = () => profiles.flatMap((h) => h.kenh.map((k) => ({ ...k, ho_so: h.ten })));
  function notice(message, error = false) {
    const box = $('#clip-notice');
    box.textContent = message;
    box.dataset.tone = error ? 'error' : '';
    box.hidden = !message;
  }

  function setFormError(form, message = '') {
    const target = form.querySelector('.clip-form-error');
    target.textContent = message;
    target.hidden = !message;
  }

  function renderAccounts() {
    const settings = state?.settings;
    if (!settings) return;
    setMarkup(
      $('#clip-accounts'),
      Object.entries(AI)
        .map(([id, label]) => {
          const status = accounts[id];
          const model = settings[id + '_model'];
          const connected = status?.dang_nhap;
          const waiting = Boolean(status?.dang_mo || (loginUntil[id] > Date.now() && !connected));
          const text = waiting
            ? 'Đang chờ đăng nhập'
            : connected
              ? 'Đã đăng nhập'
              : !status
                ? 'Đang kiểm tra'
                : status.co
                  ? 'Chưa đăng nhập'
                  : 'Chưa cài CLI';
          const action = status?.co
            ? id === 'chatgpt'
              ? button(
                  waiting
                    ? 'Kiểm tra lại'
                    : status.nguon === 'app'
                      ? 'Đổi tài khoản ChatGPT'
                      : 'Đăng nhập ChatGPT qua web',
                  waiting ? 'clip-auth-check' : 'clip-login',
                  id,
                  !waiting,
                ) +
                (!waiting && status.co_tai_khoan_rieng
                  ? button(
                      status.nguon === 'app' ? 'Dùng phiên Codex' : 'Dùng tài khoản riêng',
                      'clip-use-codex',
                      status.nguon === 'app' ? 'yes' : 'no',
                    )
                  : '')
              : button(
                  waiting ? 'Kiểm tra lại' : connected ? 'Kiểm tra' : 'Đăng nhập',
                  waiting || connected ? 'clip-auth-check' : 'clip-login',
                  id,
                )
            : status
              ? '<a class="nut nho" target="_blank" rel="noopener" href="' +
                DOCS[id] +
                '">Cách cài</a>'
              : '';
          return (
            '<article class="clip-account"><div><h3>' +
            label +
            '</h3><p class="clip-muted">' +
            esc(model) +
            (status?.tai_khoan ? ' · ' + esc(status.tai_khoan) : '') +
            '</p>' +
            (id === 'chatgpt' && status
              ? '<p class="clip-muted">' +
                (status.loi_dang_nhap
                  ? 'Lượt đăng nhập web chưa hoàn tất.'
                  : connected
                    ? status.nguon === 'app'
                      ? 'Tài khoản riêng của Nhịp Clip AI'
                      : 'Đang dùng phiên Codex trên máy'
                    : 'Chọn tài khoản trên trang đăng nhập OpenAI.') +
                '</p>'
              : '') +
            '</div><div class="clip-actions">' +
            chip(text, connected ? '' : 'muted') +
            action +
            '</div></article>'
          );
        })
        .join(''),
    );
  }

  function renderIndustries() {
    const data = state?.nganh || [];
    const channels = new Map(allChannels().map((channel) => [channel.id, channel]));
    setMarkup(
      $('#clip-niches'),
      data
        .map((row) => {
          const names = row.kenh
            .map((kid) => {
              const c = channels.get(kid);
              return c?.tai_khoan || c?.ten || '';
            })
            .filter(Boolean);
          return (
            '<article class="clip-card"><div class="clip-section-head"><h3>' +
            esc(row.ten) +
            '</h3>' +
            chip(row.bat ? 'Lịch đang bật' : 'Đã tạm dừng', row.bat ? '' : 'muted') +
            '</div>' +
            '<p class="clip-muted">' +
            AI[row.ai] +
            ' · ' +
            esc(state.skills[(row.dung_phong_cach && row.phong_cach?.renderer) || row.skill]) +
            (row.nguon_bien_tap === 'ytm' ? ' · YouTube Machine' : '') +
            '</p>' +
            '<div class="clip-times">' +
            (row.gio.map((time) => '<time>' + esc(time) + '</time>').join('') ||
              '<span class="clip-muted">Chưa đặt giờ</span>') +
            '</div>' +
            '<p class="clip-muted">' +
            (row.tu_dang ? 'Tự đăng' : 'Lưu bản dựng') +
            ' · ' +
            esc(names.join(' · ') || 'Chưa chọn kênh') +
            '</p>' +
            '<div class="clip-actions">' +
            button('Chỉnh sửa', 'clip-edit', row.id) +
            button('Chat góp ý', 'clip-feedback', row.id) +
            button(row.phong_cach?.co_so_tay ? 'Sổ tay' : 'Học phong cách', 'clip-style', row.id) +
            button('Ra lệnh', 'clip-order', row.id) +
            button('Làm thử', 'clip-trial', row.id) +
            button(row.bat ? 'Tạm dừng' : 'Bật lịch', 'clip-toggle', row.id) +
            button('Xóa', 'clip-delete', row.id) +
            '</div></article>'
          );
        })
        .join('') || '<p class="clip-empty">Thêm ngành hàng để đặt lịch làm clip hằng ngày.</p>',
    );
  }

  function statusFor(run) {
    if (run.stage === 'da-chuyen' && run.kenh.length) {
      if (run.kenh.every((k) => k.trang_thai === 'xong')) return chip('Đã đăng');
      if (run.kenh.some((k) => ['loi', 'chua_dn', 'chua-dang'].includes(k.trang_thai) || k.loi))
        return chip('Kênh cần xử lý', 'error');
      return chip('Đang đăng');
    }
    return chip(STAGE[run.stage] || run.stage, run.stage === 'loi' ? 'error' : '');
  }

  function renderRuns() {
    setMarkup(
      $('#clip-runs'),
      (state?.lich_su || [])
        .map(
          (run) =>
            '<article class="clip-row"><div><h3>' +
            esc(run.chu_de || run.nganh) +
            '</h3>' +
            '<p class="clip-muted">' +
            runMoment(run) +
            ' · ' +
            esc(AI[run.ai] || '') +
            ' · ' +
            esc(run.chi_tiet) +
            '</p></div>' +
            '<div class="clip-actions">' +
            statusFor(run) +
            (run.product ? chip('Có sản phẩm') : '') +
            button('Chi tiết', 'clip-run', run.id) +
            (run.co_the_duyet
              ? button('Duyệt và gửi đăng', 'clip-approve-run', run.id, true)
              : '') +
            (run.co_ke_hoach && byId(run.nganh_id)
              ? button('Góp ý', 'clip-feedback-run', run.id)
              : '') +
            (run.stage === 'loi' ? button('Thử lại', 'clip-retry', run.id) : '') +
            '</div></article>',
        )
        .join('') || '<p class="clip-empty">Các lượt tạo clip sẽ xuất hiện ở đây.</p>',
    );
  }

  function renderScripts() {
    setMarkup(
      $('#clip-script-items'),
      (state?.lich_su || [])
        .filter((run) => run.co_ke_hoach)
        .map(
          (run) =>
            '<article class="clip-row"><div><h3>' +
            esc(run.chu_de || run.nganh) +
            '</h3>' +
            '<p class="clip-muted">' +
            esc(run.nganh) +
            ' · ' +
            runMoment(run) +
            ' · ' +
            esc(AI[run.ai]) +
            '</p></div>' +
            '<div class="clip-actions">' +
            statusFor(run) +
            button('Đọc kịch bản', 'clip-script', run.id) +
            '</div></article>',
        )
        .join('') ||
        '<p class="clip-empty">Kịch bản xuất hiện sau khi AI nghiên cứu và viết xong lời thoại.</p>',
    );
  }

  function renderSchedule() {
    if (!state) return;
    const { date, time } = state.gio_dia_phuong;
    $('#clip-schedule-date').textContent = date + ' · ' + state.settings.mui_gio;
    setMarkup(
      $('#clip-schedule-items'),
      state.nganh
        .map((niche) => {
          const runs = state.lich_su.filter((item) => item.nganh_id === niche.id);
          const pending = runs.find((run) => run.thu && run.dang_chay);
          const manual =
            pending || runs.find((run) => run.lam_ngay && run.slot.startsWith(date + ' '));
          const wait = startingClips.has(niche.id) || Boolean(pending);
          const hours = [...niche.gio].sort().map((hour) => {
            const slot = date + ' ' + hour;
            const run = runs.find((item) => !item.thu && item.slot === slot);
            const status = run
              ? statusFor(run)
              : !niche.bat
                ? chip('Đã tạm dừng', 'muted')
                : hour < time
                  ? chip('Đã qua giờ', 'muted')
                  : chip('Chờ khung giờ');
            const product =
              run?.product ||
              state.lenh?.some(
                (o) => !o.cancelled && o.nganh_id === niche.id && o.ads.includes(slot),
              );
            return (
              '<div class="clip-row"><time datetime="' +
              esc(hour) +
              '">' +
              esc(hour) +
              '</time><div class="clip-actions">' +
              (product ? chip('Có sản phẩm') : '') +
              status +
              (run ? button('Chi tiết', 'clip-run', run.id) : '') +
              '</div></div>'
            );
          });
          const titleId = 'clip-schedule-title-' + esc(niche.id);
          return (
            '<section class="clip-schedule-group" aria-labelledby="' +
            titleId +
            '">' +
            '<header class="clip-section-head"><div><h3 id="' +
            titleId +
            '">' +
            esc(niche.ten) +
            '</h3><p class="clip-muted">' +
            esc(AI[niche.ai]) +
            ' · ' +
            (niche.tu_dang ? 'Tự đăng' : 'Lưu bản dựng') +
            '</p></div><div class="clip-actions">' +
            button('Chỉnh lịch', 'clip-edit', niche.id) +
            button('Làm ngay', 'clip-now', niche.id, true, wait) +
            '</div></header><div class="clip-list">' +
            (hours.join('') || '<p class="clip-muted">Chưa đặt giờ làm clip.</p>') +
            (manual
              ? '<div class="clip-row clip-schedule-manual"><div><strong>' +
                (manual.lam_ngay ? runMoment(manual) : 'Làm thử') +
                '</strong>' +
                (manual.chu_de ? '<p class="clip-muted">' + esc(manual.chu_de) + '</p>' : '') +
                '</div><div class="clip-actions">' +
                statusFor(manual) +
                button('Chi tiết', 'clip-run', manual.id) +
                '</div></div>'
              : '') +
            '</div></section>'
          );
        })
        .join('') || '<p class="clip-empty">Thêm ngành hàng để đặt lịch và làm clip ngay.</p>',
    );
  }

  function renderChannels() {
    const select = control(channelForm, 'profile');
    const previous = select.value || profileSelected;
    setMarkup(
      select,
      profiles.map((h) => '<option value="' + esc(h.id) + '">' + esc(h.ten) + '</option>').join(''),
    );
    if (profiles.some((h) => h.id === previous)) select.value = previous;
    setMarkup(
      $('#clip-channel-list'),
      allChannels()
        .map((c) => {
          const use = (state?.nganh || []).filter((n) => n.kenh.includes(c.id)).map((n) => n.ten);
          const busy = channelBusy.has(c.id);
          const status = channelStatus(c);
          const ready = status === 'ready';
          const browser = c.cach === 'trinh-duyet';
          const youtube = c.nt === 'youtube';
          const destinations = browser ? c.dich_ds || [] : c.cho_chon || [];
          const options =
            !busy && status !== 'login' && destinations.length
              ? '<label>Đăng vào <select class="o-nhap" data-clip-destination="' +
                esc(c.id) +
                '"' +
                (browser ? '' : ' data-clip-facebook-page') +
                '><option value="" disabled' +
                (ready ? '' : ' selected') +
                '>Chọn đích đăng</option>' +
                destinations
                  .map(
                    (d) =>
                      '<option value="' +
                      esc(d.id) +
                      '"' +
                      (browser && d.id === c.dich ? ' selected' : '') +
                      (d.da_dung ? ' disabled' : '') +
                      '>' +
                      esc(d.ten || d.name) +
                      (d.da_dung ? ' (đang dùng ở ' + esc(d.da_dung) + ')' : '') +
                      '</option>',
                  )
                  .join('') +
                '</select></label>'
              : '';
          return (
            '<article class="clip-row"><div><h3>' +
            esc(PLATFORM[c.nt]) +
            ' · ' +
            esc(c.tai_khoan || c.ten) +
            '</h3><p class="clip-muted">' +
            esc(c.ho_so) +
            (use.length ? ' · ' + esc(use.join(', ')) : '') +
            '</p></div>' +
            '<div class="clip-actions">' +
            chip(
              busy
                ? 'Đang kết nối'
                : ready
                  ? youtube && !browser
                    ? 'Đã kết nối API'
                    : 'Đã đăng nhập'
                  : status === 'destination'
                    ? 'Chọn đích đăng'
                    : youtube
                      ? 'Chưa kết nối'
                      : 'Chưa đăng nhập',
              ready ? '' : 'muted',
            ) +
            options +
            (busy
              ? ''
              : youtube
                ? button('Kết nối API', 'clip-youtube-api', c.id)
                : ready || options
                  ? ''
                  : status === 'destination' && browser
                    ? button('Tải đích đăng', 'clip-channel-dest', c.id) +
                      button('Đăng nhập lại', 'clip-channel-login', c.id)
                    : button('Đăng nhập', 'clip-channel-login', c.id)) +
            (busy
              ? ''
              : button('Cấu hình đăng', 'clip-channel-settings', c.id) +
                button('Xóa kênh', 'clip-channel-delete', c.id)) +
            '</div></article>'
          );
        })
        .join('') ||
        '<p class="clip-empty">Thêm kênh để đăng nhập và dùng cho một hoặc nhiều ngành hàng.</p>',
    );
  }

  function changeView(next) {
    view = next;
    for (const key of panels) $('#clip-' + key).hidden = key !== view;
    $('.clip-hero').hidden = view !== 'industries';
    $('#clip-accounts').hidden = view !== 'industries';
    if (view === 'industries') renderIndustries();
    if (view === 'style' && state) styles.refresh(state.nganh);
    if (view === 'orders' && state) orders.refresh(state);
    if (view === 'schedule') renderSchedule();
    if (view === 'scripts') renderScripts();
    if (view === 'history') renderRuns();
    if (view === 'channels') renderChannels();
  }

  function update(withChannels = false) {
    if (loading) return loading.then(() => (withChannels ? update(true) : undefined));
    loading = Promise.all([post(''), withChannels ? goi('ho-so') : null])
      .then(([data, hs]) => {
        state = data;
        if (hs) {
          profiles = hs.ho_so;
          profileSelected = hs.ho_so_chon;
        }
        renderAccounts();
        changeView(view);
      })
      .finally(() => {
        loading = null;
      });
    return loading;
  }

  function updateAuth() {
    if (authLoading) return authLoading;
    authLoading = post('ai')
      .then((data) => {
        accounts = data;
        renderAccounts();
      })
      .finally(() => {
        authLoading = null;
      });
    return authLoading;
  }

  function openIndustry(id) {
    if (!state) return;
    editing = id || '';
    const row = byId(id) || {
      ten: '',
      ai: 'chatgpt',
      goc: '',
      gio: [],
      kenh: [],
      bat: false,
      tu_dang: true,
      skill: 'tu-dong',
    };
    $('#clip-industry-title').textContent = id ? 'Chỉnh sửa ngành hàng' : 'Thêm ngành hàng';
    setMarkup(
      control(indForm, 'skill'),
      Object.entries(state.skills)
        .filter(([id]) => id !== 'what-if-toon-kit' || row.skill === id)
        .map(([k, name]) => '<option value="' + esc(k) + '">' + esc(name) + '</option>')
        .join(''),
    );
    for (const key of ['ten', 'ai', 'goc', 'skill']) control(indForm, key).value = row[key];
    control(indForm, 'gio').value = row.gio.join(', ');
    for (const key of ['bat', 'tu_dang', 'cho_duyet_greybox'])
      control(indForm, key).checked = row[key] === true;
    editorial.value = row.nguon_bien_tap ?? 'nhip-clip';
    const channels = allChannels().filter(
      (c) => channelStatus(c) === 'ready' || row.kenh.includes(c.id),
    );
    setMarkup(
      $('#clip-select-channels'),
      channels
        .map(
          (c) =>
            '<label><input type="checkbox" name="kenh" value="' +
            esc(c.id) +
            '"' +
            (row.kenh.includes(c.id) ? ' checked' : '') +
            ' /> ' +
            esc(PLATFORM[c.nt]) +
            ' · ' +
            esc(c.tai_khoan || c.ten) +
            ' · ' +
            esc(c.ho_so) +
            (channelStatus(c) === 'ready' ? '' : ' (cần kết nối)') +
            '</label>',
        )
        .join('') ||
        '<p class="clip-muted">Kết nối kênh và chọn đích đăng (nếu có) ở Tổng hợp kênh.</p>',
    );
    $('#clip-timezone-note').textContent =
      'Theo múi giờ ' +
      state.settings.mui_gio +
      '. App bắt đầu làm clip lúc hẹn và có thể đăng sau giờ đó khi render xong. Lịch bỏ qua các khung giờ khi app đã tắt.';
    setFormError(indForm);
    indDialog.showModal();
    showEditorial();
  }

  function showEditorial() {
    industryYtm.hidden = editorial.value !== 'ytm';
    if (!industryYtm.hidden) updateYtm();
  }
  editorial.addEventListener('change', showEditorial);

  async function updateYtm() {
    const inSettings = settingsDialog.open && ytmSettings.open;
    const inIndustry = indDialog.open && editorial.value === 'ytm';
    if ((!inSettings && !inIndustry) || ytmRequest) return;
    clearTimeout(ytmTimer);
    ytmRequest = true;
    ytmRefresh.disabled = true;
    try {
      const status = await post('youtube-machine');
      for (const button of ytmButtons) {
        button.hidden =
          !status.installed || (status.ready && !button.hasAttribute('data-ytm-change'));
        button.disabled = status.pending;
        button.textContent = status.ready || status.loggedIn ? 'Đổi tài khoản YTM' : 'Kết nối YTM';
      }
      const text = status.pending
        ? 'Chọn Gmail đã đăng ký AI Cộng trong trình duyệt.'
        : status.ready
          ? 'Đã kết nối YouTube Machine.'
          : !status.installed
            ? 'Chưa tìm thấy Cổng YTM trên máy này.'
            : status.failed || status.loggedIn
              ? 'Chưa dùng được skill. Kiểm tra tài khoản và quyền sử dụng YTM.'
              : status.unavailable
                ? 'Chưa liên lạc được với Cổng YTM.'
                : 'Chưa kết nối tài khoản YouTube Machine.';
      for (const label of ytmStatuses)
        label.textContent = status.ready && status.email ? text + ' · ' + status.email : text;
      if (status.pending) ytmTimer = setTimeout(updateYtm, 2500);
    } catch (e) {
      for (const label of ytmStatuses) label.textContent = e.message;
    } finally {
      ytmRequest = false;
      ytmRefresh.disabled = false;
    }
  }

  ytmRefresh.addEventListener('click', updateYtm);
  ytmSettings.addEventListener('toggle', updateYtm);
  for (const button of ytmButtons)
    button.addEventListener('click', async () => {
      for (const action of ytmButtons) action.disabled = true;
      try {
        await post('youtube-machine/dang-nhap', {});
        await updateYtm();
      } catch (e) {
        for (const label of ytmStatuses) label.textContent = e.message;
        for (const action of ytmButtons) action.disabled = false;
      }
    });

  function openSettings() {
    if (!state) return;
    for (const [key, value] of Object.entries(state.settings)) {
      const input = control(settingsForm, key);
      if (input) input.value = value;
    }
    $('#clip-runtime-status').textContent = state.bo_chay.san_sang
      ? state.bo_chay.giong === 'cuda'
        ? 'VieNeu CUDA sẵn sàng.'
        : 'VieNeu CPU sẵn sàng.'
      : 'Còn thiếu ' + state.bo_chay.thieu.join(', ') + '.';
    setFormError(settingsForm);
    ytmSettings.open = false;
    settingsDialog.showModal();
  }

  async function openApproval(id) {
    const run = await post('luot/' + id);
    if (!run.co_the_duyet) throw new Error('Chỉ duyệt được bản nháp đã xuất video.');
    approving = run.id;
    $('#clip-approve-topic').textContent = run.chu_de || run.nganh;
    $('#clip-approve-waiting').hidden = run.stage !== 'cho-duyet';
    const channels = run.kenh_duyet || [];
    setMarkup(
      $('#clip-approve-channels'),
      channels
        .map(
          (row) =>
            '<label><input type="checkbox" name="kenh" value="' +
            esc(row.id) +
            '" ' +
            (row.ket_noi ? 'checked' : 'disabled') +
            ' /> ' +
            esc(
              PLATFORM[row.nt] +
                ' · ' +
                row.ten +
                ' · ' +
                row.ho_so +
                (row.can_chon_dich ? ' · Chọn đích đăng' : row.ket_noi ? '' : ' · Cần kết nối'),
            ) +
            '</label>',
        )
        .join('') ||
        '<p class="clip-muted">Thêm kênh xuất bản trong ngành hàng trước khi duyệt.</p>',
    );
    setFormError(approveForm);
    approveSubmit.disabled = !channels.some((row) => row.ket_noi);
    approve.showModal();
  }

  approveForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const id = approving;
    const channels = new FormData(approveForm).getAll('kenh');
    if (!id || !channels.length)
      return setFormError(approveForm, 'Chọn ít nhất một kênh để gửi đăng.');
    approveSubmit.disabled = true;
    setFormError(approveForm);
    try {
      await post('luot/' + id + '/duyet', { kenh: channels });
      approve.close();
      notice('Đã duyệt. Clip đã vào hàng chờ đăng.');
      await update();
      if (detailDialog.open && detailDialog.dataset.run === id) await openRun(id);
    } catch (error) {
      setFormError(approveForm, error.message);
    } finally {
      approveSubmit.disabled = false;
    }
  });

  async function openRun(id, scriptFirst = false) {
    const run = await post('luot/' + id);
    const plan = run.ke_hoach;
    const base = '/api/pc/clip-ai/luot/' + encodeURIComponent(id) + '/';
    $('#clip-run-title').textContent = run.chu_de || run.nganh;
    const asset = (route, name) =>
      '<a class="nut nho" target="_blank" rel="noopener" href="' +
      base +
      route +
      '">' +
      name +
      '</a>';
    const playback =
      (run.co_clip || run.co_greybox) && !scriptFirst
        ? '<video controls playsinline preload="metadata"' +
          (run.co_clip ? ' poster="' + base + 'anh-bia"' : '') +
          ' src="' +
          base +
          (run.co_clip ? 'video' : 'greybox') +
          '"></video>'
        : '';
    const caption = plan
      ? Object.entries(plan.noi_dung)
          .map(
            ([p, value]) =>
              '<p><strong>' +
              esc(PLATFORM[p]) +
              '</strong><br>' +
              esc(value.tieu_de) +
              '<br>' +
              esc(value.mo_ta) +
              '<br>' +
              esc(value.hashtag.join(' ')) +
              '</p>',
          )
          .join('')
      : '';
    const sources = plan
      ? plan.nguon
          .map(
            (ref) =>
              '<li><a rel="noopener" target="_blank" href="' +
              safeHref(ref.url) +
              '">' +
              esc(ref.ten) +
              '</a> · ' +
              esc(ref.bang_chung) +
              '</li>',
          )
          .join('')
      : '';
    const posting = run.kenh
      .map((entry) => {
        const link = safeHref(entry.link);
        const retry =
          entry.co_viec && ['chua-dang', 'chua_dn', 'loi'].includes(entry.trang_thai)
            ? ' ' + button('Đăng lại', 'clip-post-retry', entry.id)
            : '';
        return (
          '<li>' +
          esc(entry.ten) +
          ' · ' +
          esc(POST[entry.trang_thai] || entry.trang_thai) +
          (entry.loi ? ' · ' + esc(entry.loi) : '') +
          (link ? ' · <a target="_blank" rel="noopener" href="' + link + '">Xem bài</a>' : '') +
          retry +
          '</li>'
        );
      })
      .join('');
    detailDialog.dataset.run = id;
    setMarkup(
      $('#clip-run-detail'),
      '<p class="clip-muted">' +
        runMoment(run) +
        ' · ' +
        esc(AI[run.ai]) +
        ' · ' +
        esc(run.model || '') +
        (run.effort
          ? ' · ' +
            ({ xhigh: 'Extra High', high: 'High', medium: 'Medium', low: 'Low' }[run.effort] || '')
          : '') +
        ' · ' +
        statusFor(run) +
        '</p><p>' +
        esc(run.chi_tiet) +
        '</p>' +
        (run.product
          ? '<p class="clip-muted">Sản phẩm · ' +
            esc(run.product.name) +
            ' · ' +
            run.product.links
              .map(
                (l) =>
                  '<a href="' +
                  safeHref(l.url) +
                  '" target="_blank" rel="noopener">Link sản phẩm</a>',
              )
              .join(' · ') +
            '</p>'
          : '') +
        (run.instructions?.length
          ? '<p class="clip-muted">' + esc(run.instructions.join(' · ')) + '</p>'
          : '') +
        '<div class="clip-actions">' +
        (run.stage === 'cho-duyet-greybox'
          ? button('Duyệt greybox và xuất clip', 'clip-approve-greybox', id, true)
          : '') +
        (run.co_greybox ? asset('greybox', 'Xem greybox') : '') +
        (run.co_the_duyet ? button('Duyệt và gửi đăng', 'clip-approve-run', id, true) : '') +
        (run.co_nganh && plan ? button('Chat sửa clip', 'clip-feedback-run', run.id) : '') +
        (run.ban_sua ? button('Xem bản gốc', 'clip-run', run.ban_sua) : '') +
        (run.co_clip
          ? asset('video', 'Video') + asset('anh-bia', 'Ảnh bìa') + asset('phu-de', 'Phụ đề SRT')
          : '') +
        (run.co_log ? asset('log', 'Nhật ký render') : '') +
        (run.co_kiem_tra ? asset('kiem-tra', 'Kiểm tra bản xuất') : '') +
        (plan?.phien_ban_phong_cach ? asset('phong-cach', 'Sổ tay đã dùng') : '') +
        '</div>' +
        (plan?.gop_y?.length
          ? '<details><summary>Góp ý đã áp dụng</summary><ul>' +
            plan.gop_y.map((item) => '<li>' + esc(item.rule) + '</li>').join('') +
            '</ul></details>'
          : '') +
        (run.kiem_tra_hinh?.checks
          ? '<details><summary>Kiểm tra hình trước khi xuất' +
            (run.kiem_tra_hinh.agents ? ' · ' + esc(run.kiem_tra_hinh.agents) + ' lượt AI' : '') +
            '</summary><ul>' +
            ['Chuyển động', 'Chiều sâu', 'Chất liệu', 'Nhân vật', 'Ánh sáng', 'Viền mực', 'Màu sắc']
              .map(
                (label, i) =>
                  '<li>' +
                  label +
                  ' · ' +
                  esc(
                    run.kiem_tra_hinh.checks[
                      [
                        'chuyen_dong',
                        'chieu_sau',
                        'chat_lieu',
                        'nhan_vat',
                        'anh_sang',
                        'vien_muc',
                        'mau_sac',
                      ][i]
                    ] || 'Chưa có kết quả',
                  ) +
                  '</li>',
              )
              .join('') +
            '</ul></details>'
          : '') +
        '<div class="' +
        (playback ? 'clip-run-content' : '') +
        '">' +
        playback +
        '<div>' +
        (run.media
          ? '<p class="clip-muted">' +
            esc(
              run.media.rong + ' × ' + run.media.cao + ' · ' + run.media.giay.toFixed(1) + ' giây',
            ) +
            ' · ' +
            esc(state.skills[run.skill_dung] || run.skill_dung) +
            (run.moc_canh?.some((s) => s.shots)
              ? ' · ' + run.moc_canh.reduce((n, s) => n + (s.shots?.length || 1), 0) + ' góc máy'
              : '') +
            '</p>'
          : '') +
        (posting
          ? '<details open><summary>Trạng thái đăng từng kênh</summary><ul>' +
            posting +
            '</ul></details>'
          : '') +
        (plan
          ? '<details' +
            (scriptFirst ? ' open' : '') +
            '><summary>Kịch bản lời thoại</summary><ol>' +
            plan.canh
              .map((scene, index) => {
                const start = run.moc_canh?.[index]?.start;
                return (
                  '<li>' +
                  (playback && Number.isFinite(start)
                    ? button(start.toFixed(1) + ' s', 'clip-seek', String(start)) + ' '
                    : '') +
                  esc(scene.loi_doc) +
                  '</li>'
                );
              })
              .join('') +
            '</ol></details>' +
            (plan.co_dao_dien_hinh
              ? '<details><summary>Kế hoạch hình ảnh</summary><ol>' +
                plan.canh
                  .map((s, i) => {
                    const span = run.moc_canh?.[i];
                    const length = span ? (span.end - span.start).toFixed(1) : s.giay;
                    const detail = s.moc
                      ? ' · ' +
                        s.dong_tac +
                        ' tại “' +
                        s.moc +
                        '”' +
                        (s.tu_cat ? ' · Cắt sang ' + s.may_phu + ' ở “' + s.tu_cat + '”' : '')
                      : '';
                    return '<li>' + esc(length + ' giây · ' + s.hinh_chinh + detail) + '</li>';
                  })
                  .join('') +
                '</ol></details>'
              : '') +
            '<details' +
            (scriptFirst ? '' : ' open') +
            '><summary>Nghiên cứu và nguồn</summary><p>' +
            esc(plan.nghien_cuu) +
            '</p><ol>' +
            sources +
            '</ol></details>' +
            '<details><summary>Caption theo nền tảng</summary>' +
            caption +
            '</details>'
          : '') +
        '</div></div>',
    );
    if (!detailDialog.open) detailDialog.showModal();
  }

  function showFeedback(chat) {
    conversation.chat = chat;
    const { clip } = conversation;
    const last = chat.messages.findLast((m) => m.clip === clip?.id);
    reviseButton.hidden = !last || !clip?.co_ke_hoach || clip.dang_chay;
    reviseButton.dataset.message = last?.id || '';
    setMarkup(
      thread,
      chat.messages
        .map(
          (m) =>
            '<div class="clip-feedback-user">' +
            (m.scene ? '<small>Cảnh ' + m.scene + '</small>' : '') +
            '<p>' +
            esc(m.text) +
            '</p></div><div class="clip-feedback-reply"><p>' +
            esc(m.reply) +
            '</p>' +
            (m.rule
              ? '<div class="clip-feedback-rule"><strong>' +
                (m.active ? 'Đang áp dụng' : 'Đã ngừng') +
                '</strong><p>' +
                esc(m.rule) +
                '</p>' +
                (m.active ? button('Ngừng áp dụng', 'clip-forget', m.id) : '') +
                '</div>'
              : '') +
            '</div>',
        )
        .join('') ||
        '<p class="clip-muted">Nói với AI điều bạn muốn sửa. Góp ý đã lưu sẽ được dùng khi làm clip mới cho ngành này.</p>',
    );
    thread.scrollTop = thread.scrollHeight;
    $('#clip-feedback-status').textContent =
      chat.rules.length + ' góp ý đang áp dụng cho ngành này.';
  }
  async function openFeedback(id, clip = null, at = null) {
    if (feedbackBusy) return notice('AI đang xử lý góp ý trước.');
    const niche = byId(id);
    if (!niche) throw new Error('Ngành hàng này đã bị xóa.');
    const chat = await post('gop-y/' + id);
    conversation = { id, clip, chat };
    feedbackForm.reset();
    setFormError(feedbackForm);
    $('#clip-feedback-title').textContent = 'Chat với ' + AI[niche.ai];
    $('#clip-feedback-topic').textContent =
      niche.ten + (clip ? ' · ' + (clip.chu_de || 'Bản nháp') : '');
    $('#clip-feedback-scene').hidden = !clip?.ke_hoach;
    setMarkup(
      control(feedbackForm, 'scene'),
      '<option value="0">Toàn bộ clip</option>' +
        (clip?.ke_hoach?.canh || [])
          .map(
            (s, i) =>
              '<option value="' +
              (i + 1) +
              '">Cảnh ' +
              (i + 1) +
              ' · ' +
              esc(s.loi_doc) +
              '</option>',
          )
          .join(''),
    );
    const scene = at === null ? null : clip?.moc_canh?.find((s) => at >= s.start && at < s.end);
    control(feedbackForm, 'scene').value = String(scene?.scene || 0);
    feedback.showModal();
    showFeedback(chat);
    control(feedbackForm, 'text').focus();
  }
  async function sendFeedback(body) {
    if (feedbackBusy) return;
    feedbackBusy = true;
    setFormError(feedbackForm);
    const { id, clip, chat } = conversation;
    feedbackForm
      .querySelectorAll('button:not([data-clip-close]),textarea,select,input')
      .forEach((el) => (el.disabled = true));
    $('#clip-feedback-status').textContent = body.forget
      ? 'Đang cập nhật góp ý…'
      : 'AI đang đọc góp ý và xem lại cảnh…';
    try {
      const next = await post('gop-y/' + id, { version: chat.version, clip: clip?.id, ...body });
      if (!body.forget) control(feedbackForm, 'text').value = '';
      showFeedback(next);
    } catch (e) {
      setFormError(feedbackForm, e.message);
      $('#clip-feedback-status').textContent = '';
    } finally {
      feedbackBusy = false;
      feedbackForm
        .querySelectorAll('button,textarea,select,input')
        .forEach((el) => (el.disabled = false));
    }
  }
  feedbackForm.addEventListener('submit', (event) => {
    event.preventDefault();
    sendFeedback({
      text: control(feedbackForm, 'text').value,
      scene: Number(control(feedbackForm, 'scene').value),
      remember: control(feedbackForm, 'remember').checked,
    });
  });
  control(feedbackForm, 'text').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      feedbackForm.requestSubmit();
    }
  });
  reviseButton.addEventListener('click', async () => {
    if (feedbackBusy) return;
    reviseButton.disabled = true;
    try {
      await post('nganh/' + conversation.id + '/ban-sua', {
        clip: conversation.clip.id,
        messageId: reviseButton.dataset.message,
      });
      feedback.close();
      detailDialog.close();
      await update();
      navigate('history');
      notice('Đã đưa bản sửa vào hàng đợi. Bản sửa chỉ lưu trên máy.');
    } catch (e) {
      setFormError(feedbackForm, e.message);
    } finally {
      reviseButton.disabled = false;
    }
  });

  indForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFormError(indForm);
    const data = new FormData(indForm);
    try {
      await post(editing ? 'nganh/' + editing + '/luu' : 'nganh', {
        ten: data.get('ten'),
        ai: data.get('ai'),
        goc: data.get('goc'),
        skill: data.get('skill'),
        gio: data
          .get('gio')
          .split(/[\s,;]+/)
          .filter(Boolean),
        kenh: data.getAll('kenh'),
        bat: data.has('bat'),
        tu_dang: data.has('tu_dang'),
        nguon_bien_tap: data.get('nguon_bien_tap'),
        cho_duyet_greybox: data.has('cho_duyet_greybox'),
      });
      indDialog.close();
      await update();
      notice('Đã lưu ngành hàng.');
    } catch (e) {
      setFormError(indForm, e.message);
    }
  });

  settingsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFormError(settingsForm);
    try {
      await post('cai-dat', Object.fromEntries(new FormData(settingsForm)));
      settingsDialog.close();
      await update();
      notice('Đã lưu thiết lập clip AI.');
    } catch (e) {
      setFormError(settingsForm, e.message);
    }
  });

  channelForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const data = new FormData(channelForm);
      const platform = data.get('platform');
      await goi('ho-so/' + data.get('profile') + '/kenh', { nt: platform });
      await update(true);
      notice(
        platform === 'youtube'
          ? 'Đã thêm kênh YouTube. Bấm Kết nối API để nhập mã.'
          : 'Đã thêm kênh. Bấm Đăng nhập để kết nối tài khoản.',
      );
    } catch (e) {
      notice(e.message, true);
    }
  });

  youtubeDialog.addEventListener('cancel', (event) => {
    if (youtubeSubmit.disabled) event.preventDefault();
  });
  youtubeDialog.addEventListener('close', () => youtubeForm.reset());
  youtubeForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!youtubeChannel || youtubeSubmit.disabled) return;
    setFormError(youtubeForm);
    youtubeSubmit.disabled = true;
    youtubeClose.disabled = true;
    try {
      const { ten } = await goi(
        'kenh/' + encodeURIComponent(youtubeChannel) + '/youtube-api',
        Object.fromEntries(new FormData(youtubeForm)),
      );
      youtubeDialog.close();
      youtubeForm.reset();
      notice('Đã kết nối YouTube · ' + ten);
      await update(true);
    } catch (e) {
      if (youtubeDialog.open) setFormError(youtubeForm, e.message);
      else notice(e.message, true);
    } finally {
      youtubeClose.disabled = false;
      youtubeSubmit.disabled = false;
    }
  });

  root.addEventListener('change', async (event) => {
    const destination = event.target.closest('[data-clip-destination]');
    if (!destination?.value) return;
    const id = destination.dataset.clipDestination;
    const value = destination.value;
    const facebookPage = destination.hasAttribute('data-clip-facebook-page');
    destination.disabled = true;
    try {
      await goi(
        'kenh/' + id + (facebookPage ? '/trang' : '/dang-vao'),
        facebookPage ? { page_id: value } : { dich: value },
      );
      await update(true);
      notice('Đã chọn đích đăng.');
    } catch (e) {
      destination.value =
        Array.from(destination.options).find((option) => option.defaultSelected)?.value || '';
      notice(e.message, true);
    } finally {
      destination.disabled = false;
    }
  });

  root.addEventListener('click', async (event) => {
    const b = event.target.closest('button');
    if (!b || b.type === 'submit') return;
    try {
      if (b.hasAttribute('data-clip-close')) return b.closest('dialog').close();
      if (b.id === 'clip-new') return openIndustry();
      if (b.hasAttribute('data-style-create')) return openIndustry();
      const d = b.dataset;
      if (d.clipSeek) {
        const video = detailDialog.querySelector('video');
        if (video) video.currentTime = Number(d.clipSeek);
      } else if (d.clipApproveGreybox) {
        const id = d.clipApproveGreybox;
        const run = await post('luot/' + id);
        if (
          run.se_tu_dang &&
          !(await hoiOk('Ngành hàng đang bật tự đăng. Tiếp tục xuất clip theo lịch này?'))
        )
          return;
        b.disabled = true;
        try {
          await post('luot/' + id + '/duyet-greybox', { phien: run.phien_greybox });
          await update();
          await openRun(id);
        } finally {
          b.disabled = false;
        }
      } else if (d.clipApproveRun) {
        await openApproval(d.clipApproveRun);
      } else if (d.clipForget) {
        await sendFeedback({ forget: true, messageId: d.clipForget });
      } else if (d.clipFeedbackRun) {
        const video =
          detailDialog.open && detailDialog.dataset.run === d.clipFeedbackRun
            ? detailDialog.querySelector('video')
            : null;
        const at = video?.currentTime ?? null;
        video?.pause();
        const clip = await post('luot/' + d.clipFeedbackRun);
        await openFeedback(clip.nganh_id, clip, at);
      } else if (d.clipFeedback) {
        await openFeedback(d.clipFeedback);
      } else if (d.clipOrder) {
        orders.select(d.clipOrder);
        navigate('orders');
      } else if (d.clipStyle) {
        styles.select(d.clipStyle);
        navigate('style');
      } else if (d.clipEdit) {
        openIndustry(d.clipEdit);
      } else if (d.clipLogin) {
        await post('ai/' + d.clipLogin + '/dang-nhap', {});
        if (d.clipLogin !== 'chatgpt') loginUntil[d.clipLogin] = Date.now() + 3 * 60000;
        notice(
          d.clipLogin === 'chatgpt'
            ? 'Chọn tài khoản ChatGPT trong cửa sổ trình duyệt riêng vừa mở.'
            : 'Hoàn tất đăng nhập trong cửa sổ Claude vừa mở.',
        );
        await updateAuth();
      } else if (d.clipUseCodex) {
        await post('ai/chatgpt/chon-tai-khoan', { dung_codex: d.clipUseCodex === 'yes' });
        await updateAuth();
      } else if (d.clipAuthCheck) {
        await updateAuth();
      } else if (d.clipToggle) {
        const row = byId(d.clipToggle);
        await post('nganh/' + row.id + '/luu', { ...row, bat: !row.bat });
        await update();
        notice(row.bat ? 'Đã tạm dừng lịch.' : 'Đã bật lịch.');
      } else if (d.clipDelete) {
        if (!(await hoiOk('Xóa lịch ngành hàng này? Các kênh đăng nhập vẫn được lưu.'))) return;
        await post('nganh/' + d.clipDelete + '/xoa', {});
        await update();
        notice('Đã xóa ngành hàng.');
      } else if (d.clipTrial) {
        await post('nganh/' + d.clipTrial + '/thu', {});
        await update();
        navigate('history');
        notice('Đã đưa một clip thử vào hàng đợi. Clip thử chỉ lưu trên máy.');
      } else if (d.clipNow) {
        const id = d.clipNow;
        if (startingClips.has(id)) return;
        startingClips.add(id);
        renderSchedule();
        try {
          await post('nganh/' + id + '/lam-ngay', {});
          notice('Đã thêm lượt làm ngay. Clip sẽ được lưu trên máy.');
          await update();
        } finally {
          startingClips.delete(id);
          renderSchedule();
        }
      } else if (d.clipRetry) {
        await post('luot/' + d.clipRetry + '/thu-lai', {});
        await update();
      } else if (d.clipRun) {
        await openRun(d.clipRun);
      } else if (d.clipScript) {
        await openRun(d.clipScript, true);
      } else if (d.clipPostRetry) {
        const runId = detailDialog.dataset.run;
        const entry = (await post('luot/' + runId)).kenh.find((c) => c.id === d.clipPostRetry);
        if (entry?.gian_doan) {
          detailDialog.close();
          if (
            !(await hoiOk(
              'Lượt đăng trước bị gián đoạn. Bạn đã kiểm tra trên kênh và xác nhận bài chưa lên?',
            ))
          ) {
            await openRun(runId);
            return;
          }
        }
        await post('luot/' + runId + '/dang-lai', { kenh: d.clipPostRetry });
        await openRun(runId);
        await update();
      } else if (d.clipYoutubeApi) {
        youtubeChannel = d.clipYoutubeApi;
        youtubeForm.reset();
        youtubeForm.querySelector('details').open = false;
        setFormError(youtubeForm);
        youtubeDialog.showModal();
      } else if (d.clipChannelLogin) {
        const id = d.clipChannelLogin;
        channelBusy.add(id);
        renderChannels();
        notice('Hoàn tất đăng nhập tài khoản trong cửa sổ của kênh.');
        try {
          await goi('kenh/' + id + '/dang-nhap-web', {});
        } finally {
          channelBusy.delete(id);
          await update(true);
        }
      } else if (d.clipChannelDest) {
        await goi('kenh/' + d.clipChannelDest + '/doc-dich', {});
        await update(true);
      } else if (d.clipChannelSettings) {
        const channel = allChannels().find((item) => item.id === d.clipChannelSettings);
        if (channel) await moCauHinhKenh(channel, goi);
      } else if (d.clipChannelDelete) {
        if (!(await hoiOk('Xóa kênh khỏi kho kênh và các ngành hàng đang dùng kênh này?'))) return;
        await goi('kenh/' + d.clipChannelDelete + '/xoa', {});
        await update(true);
        notice('Đã xóa kênh.');
      }
    } catch (e) {
      notice(e.message, true);
    }
  });

  setInterval(() => {
    if (!active) return;
    update(view === 'channels').catch((e) => notice(e.message, true));
    if (Object.values(loginUntil).some((until) => until > Date.now()) || accounts.chatgpt?.dang_mo)
      updateAuth().catch(() => {});
  }, 6500);
  return {
    show(next) {
      active = true;
      changeView(next);
      update(true).catch((e) => notice(e.message, true));
      if (next === 'industries') updateAuth().catch((e) => notice(e.message, true));
    },
    openSettings,
  };
}
