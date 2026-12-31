import { esc, hoiOk } from '/web/shared.js';
import { setMarkup } from '/web/ui-render.js';

const labels = {
  chu_vao: 'Chữ vào',
  chu_ra: 'Chữ ra',
  chu_lap: 'Chữ lặp',
  phu_de: 'Phụ đề vào',
  chuyen_canh: 'Chuyển cảnh',
  hieu_ung: 'Hiệu ứng video',
  mau_hinh: 'Bộ lọc màu',
  khong_gian: 'Hình minh họa',
  cach_doc: 'Cách hiện phụ đề',
  nhac_nen: 'Nhạc nền',
  nen_chu: 'Nền phụ đề',
  vi_tri: 'Vị trí phụ đề',
  mau_chu: 'Màu chữ',
  mau_nhan: 'Màu nhấn',
  mau_nen: 'Màu nền chữ',
  co_chu: 'Cỡ phụ đề',
  co_tieu_de: 'Cỡ tiêu đề',
  giay_canh: 'Giây mỗi cảnh',
  toc_do_doc: 'Tốc độ đọc VieNeu (×)',
  palette: 'Tông nền',
};
const palettes = {
  ocean: 'Xanh biển',
  lime: 'Xanh lá',
  coral: 'Đỏ cam',
  plum: 'Tím',
  sand: 'Nâu ấm',
};
const options = (catalog, selected) =>
  Object.entries(catalog)
    .map(
      ([id, name]) =>
        '<option value="' +
        esc(id) +
        '"' +
        (id === selected ? ' selected' : '') +
        '>' +
        esc(name) +
        '</option>',
    )
    .join('');
function fields(guide, catalog) {
  const select = (key, values, chosen) =>
    '<label>' +
    labels[key] +
    '<select class="o-nhap" name="' +
    key +
    '">' +
    options(values, chosen) +
    '</select></label>';
  const inputs = Object.entries(catalog).map(([key, items]) => select(key, items, guide.fx[key]));
  inputs.push(select('palette', palettes, guide.palette));
  for (const key of ['mau_chu', 'mau_nhan', 'mau_nen'])
    inputs.push(
      '<label>' +
        labels[key] +
        '<input type="color" class="o-nhap" name="' +
        key +
        '" value="' +
        esc(guide.fx[key]) +
        '"/></label>',
    );
  for (const [key, min, max, step] of [
    ['co_chu', 32, 72, 1],
    ['co_tieu_de', 48, 104, 1],
    ['giay_canh', 1, 8, 0.1],
  ])
    inputs.push(
      '<label>' +
        labels[key] +
        '<input type="number" required class="o-nhap" name="' +
        key +
        '" min="' +
        min +
        '" max="' +
        max +
        '" step="' +
        step +
        '" value="' +
        guide.fx[key] +
        '"/></label>',
    );
  inputs.push(
    '<label>' +
      labels.toc_do_doc +
      '<input type="number" class="o-nhap" name="toc_do_doc" min="0.90" max="1.18" step="0.01" placeholder="Tự động" value="' +
      esc(guide.fx.toc_do_doc ?? '') +
      '"/></label>',
  );
  return inputs.join('');
}

export function stylePanel(root, post, notice, update, navigate) {
  const $ = (s) => root.querySelector(s);
  const learn = $('#clip-learn-form');
  const form = $('#clip-guide-form');
  const importer = $('#clip-guide-import');
  const paste = importer.elements.namedItem('paste');
  const fileInput = importer.elements.namedItem('markdown');
  const preview = $('#clip-guide-preview');
  const select = learn.elements.namedItem('nganh');
  const input = learn.elements.namedItem('mau');
  const drop = $('.clip-sample-drop');
  const note = $('#clip-style-status');
  const submit = learn.querySelector('[type="submit"]');
  const trial = $('#clip-style-trial');
  const guideLink = $('#clip-download-md');
  let selected = '';
  let rows = [];
  let loadedKey = '';
  let guide = null;
  let dirty = false;
  let sending = false;
  const current = () => rows.find((n) => n.id === selected);
  const endpoint = () => 'phong-cach/' + selected;
  function report(message, error = false) {
    note.textContent = message;
    note.dataset.error = String(error);
  }
  function switchTo(id) {
    if (id === selected) return;
    selected = id;
    loadedKey = '';
    dirty = false;
    guide = null;
    form.hidden = true;
    guideLink.hidden = true;
    trial.hidden = true;
    report('');
    input.value = '';
    importer.reset();
    preview.textContent = '';
    learn.elements.namedItem('prompt').value = '';
    $('#clip-sample-list').textContent = '';
  }
  async function loadGuide(key) {
    const id = selected;
    const data = await post(endpoint());
    if (id !== selected || dirty) return;
    guide = data.guide;
    loadedKey = key;
    form.hidden = !guide;
    guideLink.hidden = !guide;
    trial.hidden = !guide;
    $('#clip-guide-empty').hidden = !!guide;
    if (!guide) return;
    guideLink.href = '/api/pc/clip-ai/' + endpoint() + '/md';
    const count = guide.samples.reduce((n, s) => n + s.khung_hinh, 0);
    $('#clip-guide-info').textContent =
      guide.title +
      ' · ' +
      guide.samples.length +
      ' mẫu · ' +
      count +
      ' khung hình · ' +
      guide.version;
    form.elements.namedItem('text').value = guide.text;
    form.elements.namedItem('apply').checked = current().dung_phong_cach !== false;
    setMarkup(
      form.elements.namedItem('renderer'),
      options(
        {
          '': 'Theo ngành hàng · ' + data.nicheRenderer,
          ...data.renderers,
        },
        guide.renderer,
      ),
    );
    setMarkup($('#clip-fx-fields'), fields(guide, data.catalog));
  }
  function refresh(industries) {
    rows = industries;
    $('#clip-style-empty').hidden = !!rows.length;
    $('#clip-style-pane').hidden = !rows.length;
    if (!rows.length) return;
    if (!current()) switchTo(rows[0].id);
    setMarkup(
      select,
      rows.map((n) => '<option value="' + esc(n.id) + '">' + esc(n.ten) + '</option>').join(''),
    );
    select.value = selected;
    const niche = current();
    const status = niche.phong_cach || {};
    $('#clip-learn-ai').textContent =
      (niche.ai === 'chatgpt' ? 'ChatGPT' : 'Claude') +
      ' · ' +
      (niche.dung_phong_cach === false ? 'Tạm ngưng áp dụng sổ tay' : 'Áp dụng cho clip mới');
    submit.disabled = !!status.dang_hoc || sending;
    select.disabled = sending;
    trial.disabled = dirty || status.dang_hoc || sending;
    if (!sending && !dirty) report(status.note || '', status.stage === 'loi');
    const key =
      selected + '-' + (status.cap_nhat || '') + '-' + niche.dung_phong_cach + '-' + niche.skill;
    if (key !== loadedKey && !dirty && (!status.dang_hoc || (!guide && status.co_so_tay))) {
      loadedKey = key;
      loadGuide(key).catch((e) => {
        loadedKey = '';
        report(e.message, true);
      });
    }
  }
  select.addEventListener('change', async () => {
    if (dirty && !(await hoiOk('Chuyển ngành và bỏ các chỉnh sửa chưa lưu?'))) {
      select.value = selected;
      return;
    }
    switchTo(select.value);
    refresh(rows);
  });
  function selectedFiles() {
    const files = [...input.files];
    $('#clip-sample-list').textContent = files
      .map((f) => f.name + ' · ' + (f.size / 1048576).toFixed(1) + ' MB')
      .join('  |  ');
  }
  input.addEventListener('change', selectedFiles);
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('dragging');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('dragging');
    input.files = e.dataTransfer.files;
    selectedFiles();
  });
  learn.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending || !selected) return;
    if (dirty) return report('Lưu chỉnh sửa sổ tay trước khi học thêm.', true);
    const files = [...input.files];
    if (!files.length || files.length > 3) return report('Chọn từ một đến ba video.', true);
    if (files.reduce((sum, f) => sum + f.size, 0) > 1024 ** 3)
      return report('Tổng dung lượng vượt 1 GB.', true);
    const meta = {
      files: files.map((f) => ({ name: f.name, size: f.size })),
      prompt: learn.elements.namedItem('prompt').value,
    };
    sending = true;
    submit.disabled = true;
    select.disabled = true;
    report('Đang chuyển video tới bộ phân tích trên máy.');
    try {
      const req = await fetch('/api/pc/clip-ai/' + endpoint() + '/hoc', {
        method: 'POST',
        headers: {
          'X-LDH': '1',
          'Content-Type': 'application/octet-stream',
          'X-Clip-Samples': encodeURIComponent(JSON.stringify(meta)),
        },
        body: new Blob(files),
      });
      const result = await req.json();
      if (!req.ok) throw new Error(result.loi || 'Không thể nhận video mẫu.');
      input.value = '';
      selectedFiles();
      await update();
    } catch (e) {
      report(e.message, true);
    } finally {
      sending = false;
      select.disabled = false;
      submit.disabled = !!current()?.phong_cach?.dang_hoc;
    }
  });
  form.addEventListener('input', () => {
    dirty = true;
    trial.disabled = true;
    $('#clip-guide-info').textContent = 'Có chỉnh sửa chưa lưu';
  });
  paste.addEventListener('input', () => {
    const text = paste.value.trim();
    const title = /^#\s+(.+)/.exec(text)?.[1]?.trim();
    preview.textContent = title
      ? title + ' · ' + (text.match(/^##\s+/gm) || []).length + ' mục'
      : text
        ? 'Dòng đầu cần có tiêu đề bắt đầu bằng #.'
        : '';
  });
  fileInput.addEventListener('change', () => {
    preview.textContent = fileInput.files[0]?.name || '';
  });
  importer.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!selected || sending || current()?.phong_cach?.dang_hoc) return;
    const file = fileInput.files[0];
    const text = paste.value.trim();
    if (!text && (!file || !/\.(md|markdown|txt)$/i.test(file.name) || file.size > 180000))
      return report('Dán sổ tay hoặc chọn tệp .md, .txt tối đa 180 KB.', true);
    const target = selected;
    const version = guide?.version || '';
    if ((guide || dirty) && !(await hoiOk('Thay sổ tay của ngành này bằng tệp đã chọn?'))) return;
    if (target !== selected || sending) return;
    sending = true;
    select.disabled = true;
    try {
      await post(endpoint() + '/nhap', {
        markdown: text || (await file.text()),
        version,
      });
      dirty = false;
      loadedKey = '';
      importer.reset();
      preview.textContent = '';
      importer.closest('details').open = false;
      notice('Đã nhập sổ tay. Có thể chọn bộ dựng ngay bên dưới.');
    } catch (error) {
      notice(error.message, true);
    } finally {
      sending = false;
      select.disabled = false;
      await update();
    }
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    const niche = current();
    if (!guide || !niche) return;
    const enabled = !!fields.apply;
    const fx = Object.fromEntries(Object.keys(guide.fx).map((key) => [key, fields[key]]));
    fx.toc_do_doc = fields.toc_do_doc;
    fx.nhac_nen = fields.nhac_nen;
    try {
      const saved = await post(endpoint() + '/luu', {
        text: fields.text,
        fx,
        palette: fields.palette,
        renderer: fields.renderer,
        version: guide.version,
      });
      guide.version = saved.version;
      if (enabled !== niche.dung_phong_cach)
        await post('nganh/' + selected + '/luu', { ...niche, dung_phong_cach: enabled });
      dirty = false;
      loadedKey = '';
      await update();
      notice('Đã lưu sổ tay phong cách.');
    } catch (e) {
      report(e.message, true);
    }
  });
  $('#clip-style-reset').addEventListener('click', async () => {
    if (!(await hoiOk('Xóa sổ tay phong cách của ngành này?'))) return;
    try {
      await post(endpoint() + '/xoa', { version: guide.version });
      dirty = false;
      loadedKey = '';
      await update();
      notice('Đã xóa sổ tay.');
    } catch (e) {
      report(e.message, true);
    }
  });
  trial.addEventListener('click', async () => {
    if (current().dung_phong_cach === false)
      return report('Bật Dùng sổ tay khi tạo clip và lưu trước khi làm thử.', true);
    try {
      await post('nganh/' + selected + '/thu', {});
      await update();
      navigate('history');
      notice('Đã gửi một lượt làm thử theo sổ tay. Clip lưu trên máy.');
    } catch (e) {
      report(e.message, true);
    }
  });
  return { refresh, select: switchTo };
}
