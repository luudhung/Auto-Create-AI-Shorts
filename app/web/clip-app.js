import { giaoDienClip } from '/web/clip-ai.js';
import { hoiOk, thongBao } from '/web/shared.js';

const views = {
  industries: ['nganh-hang', 'Ngành hàng'],
  style: ['hoc-phong-cach', 'Học phong cách'],
  orders: ['ra-lenh', 'Ra lệnh'],
  schedule: ['lich-tu-dong', 'Lịch tự động'],
  scripts: ['kich-ban-ai', 'Kịch bản AI'],
  history: ['clip-va-bai-dang', 'Clip và bài đăng'],
  channels: ['tong-hop-kenh', 'Tổng hợp kênh'],
};
const routeAliases = {
  'clip-ai': 'industries',
  'kich-ban': 'scripts',
  lich: 'schedule',
  video: 'history',
};
const nav = document.querySelector('#clip-navigation');
const title = document.querySelector('#page-title');
const root = document.querySelector('#tab-clip-ai');

async function goi(route, body) {
  const response = await fetch(
    '/api/pc/' + route,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-LDH': '1' },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.loi || 'Lỗi ' + response.status);
  return data;
}

const page = giaoDienClip(root, goi, navigate);
function navigate(view) {
  const [fragment, name] = views[view];
  if (location.hash !== '#' + fragment) history.replaceState(null, '', '#' + fragment);
  nav.querySelectorAll('button').forEach((b) => {
    const active = b.dataset.view === view;
    b.classList.toggle('dang-chon', active);
    if (active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  title.textContent = name;
  page.show(view);
  window.scrollTo({ top: 0 });
}

function readRoute() {
  const fragment = location.hash.slice(1);
  const view = Object.keys(views).find((key) => views[key][0] === fragment);
  navigate(view || routeAliases[fragment] || 'industries');
}

nav.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-view]');
  if (button) navigate(button.dataset.view);
});
window.addEventListener('hashchange', readRoute);
document.querySelector('#clip-settings-open').addEventListener('click', page.openSettings);
document.querySelector('#app-exit').addEventListener('click', async () => {
  if (!window.chrome?.webview?.postMessage)
    return thongBao('Dùng nút Thoát trong ứng dụng Windows hoặc ở khay hệ thống.', true);
  if (await hoiOk('Thoát ứng dụng và dừng lịch làm clip tự động?'))
    window.chrome.webview.postMessage({ type: 'ldh-exit-ready' });
});
readRoute();
