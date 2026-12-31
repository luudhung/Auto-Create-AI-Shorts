import { esc, hoiOk } from '/web/shared.js';
import { setMarkup } from '/web/ui-render.js';

const readPhoto = async (file) => {
  if (!['image/png', 'image/webp', 'image/jpeg'].includes(file.type))
    throw new Error('Chọn ảnh PNG, JPG hoặc WebP.');
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.88);
};

export function ordersPanel(root, post, update) {
  const $ = (selector) => root.querySelector(selector);
  const form = $('#clip-order-form');
  const select = form.elements.namedItem('nganh');
  const notice = $('#clip-order-note');
  const send = form.querySelector('button[type="submit"]');
  let active = '',
    busy = false;
  function report(text, error = false) {
    notice.textContent = text;
    notice.dataset.error = String(error);
  }
  function refresh(state) {
    const niches = state.nganh;
    setMarkup(
      select,
      niches.map((n) => '<option value="' + esc(n.id) + '">' + esc(n.ten) + '</option>').join(''),
    );
    const current = niches.find((n) => n.id === active) || niches[0];
    active = current?.id || '';
    select.value = active;
    select.disabled = busy;
    send.disabled = busy || !current?.bat;
    $('#clip-order-times').textContent = current?.bat
      ? (current.ai === 'chatgpt' ? 'ChatGPT' : 'Claude') +
        ' · ' +
        state.gio_dia_phuong.date +
        ' · ' +
        current.gio.join(', ')
      : 'Bật lịch trong Ngành hàng để gửi lệnh.';
    const now = state.gio_dia_phuong.date + ' ' + state.gio_dia_phuong.time;
    const orders = state.lenh.filter((o) => o.nganh_id === active);
    setMarkup(
      $('#clip-order-list'),
      orders
        .map((o) => {
          const open = o.slots.some(
            (slot) =>
              slot >= now &&
              !state.lich_su.some((r) => !r.thu && r.nganh_id === active && r.slot === slot),
          );
          const status = o.cancelled ? 'Đã hủy' : open ? 'Đã đặt lệnh' : 'Đã qua lịch';
          const times = o.slots
            .map(
              (slot) =>
                '<time ' +
                (o.ads.includes(slot) ? 'data-ad' : '') +
                '>' +
                esc(slot) +
                (o.ads.includes(slot) ? ' · Sản phẩm' : '') +
                '</time>',
            )
            .join('');
          const name = o.product
            ? '<p class="clip-muted">' +
              esc(o.product.name) +
              ' · ' +
              o.ads.length +
              ' bài có sản phẩm</p>'
            : '';
          const action =
            open && !o.cancelled
              ? '<button class="nut nho" type="button" data-cancel-order="' +
                esc(o.id) +
                '">Hủy lệnh</button>'
              : '';
          return (
            '<article class="clip-card"><div class="clip-section-head"><strong>' +
            esc(status) +
            '</strong>' +
            action +
            '</div>' +
            '<p class="clip-preline">' +
            esc(o.text) +
            '</p>' +
            name +
            '<div class="clip-times">' +
            times +
            '</div></article>'
          );
        })
        .join('') ||
        '<p class="clip-empty">Gửi lệnh để chọn nội dung cho các khung giờ sắp tới.</p>',
    );
  }
  select.addEventListener('change', () => {
    active = select.value;
    report('');
    update().catch((e) => report(e.message, true));
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || !active) return;
    const fields = new FormData(form);
    const photos = [...form.elements.namedItem('images').files];
    if (photos.length > 3) return report('Chọn tối đa ba ảnh sản phẩm.', true);
    busy = true;
    send.disabled = select.disabled = true;
    report('AI đang đọc lệnh và chọn khung giờ.');
    try {
      const images = await Promise.all(photos.map(readPhoto));
      const { order } = await post('lenh/' + active + '/tao', {
        text: fields.get('text'),
        details: fields.get('details'),
        links: fields.get('links'),
        images,
      });
      form.reset();
      report(
        'Đã nhận lệnh cho ' +
          order.slots.length +
          ' lượt.' +
          (order.ads.length ? ' Bài có sản phẩm vào ' + order.ads.join(', ') + '.' : ''),
      );
      await update();
    } catch (error) {
      report(error.message, true);
    } finally {
      busy = false;
      select.disabled = false;
      send.disabled = false;
    }
  });
  $('#clip-order-list').addEventListener('click', async (event) => {
    const id = event.target.closest('[data-cancel-order]')?.dataset.cancelOrder;
    if (!id || !(await hoiOk('Hủy lệnh cho các lượt chưa bắt đầu?'))) return;
    try {
      await post('lenh/' + id + '/huy', {});
      await update();
      report('Đã hủy lệnh cho các khung giờ còn lại.');
    } catch (e) {
      report(e.message, true);
    }
  });
  return {
    refresh,
    select(id) {
      active = id;
      report('');
    },
  };
}
