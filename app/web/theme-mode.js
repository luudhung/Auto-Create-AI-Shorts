(() => {
  const key = 'ldh-ui-theme';
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Private browsing may block storage. */ }

  function activeTheme() {
    return saved === 'dark' || saved === 'light' ? saved : (media.matches ? 'dark' : 'light');
  }

  function applyTheme() {
    const dark = activeTheme() === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const button = document.querySelector('.theme-switch');
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối');
      button.title = dark ? 'Chế độ sáng' : 'Chế độ tối';
      button.querySelector('.theme-switch-icon').textContent = dark ? '☀' : '☾';
      button.querySelector('.theme-switch-label').textContent = dark ? 'Chế độ sáng' : 'Chế độ tối';
    }
  }

  applyTheme();
  media.addEventListener?.('change', () => { if (!saved) applyTheme(); });
  window.addEventListener('storage', (event) => {
    if (event.key === key) { saved = event.newValue; applyTheme(); }
  });
  document.addEventListener('DOMContentLoaded', () => {
    const host = document.querySelector('.dau-phai, .top-actions, .dau-dt');
    if (!host) return;
    const button = document.createElement('button');
    button.className = 'theme-switch';
    button.type = 'button';
    button.innerHTML = '<span class="theme-switch-icon" aria-hidden="true"></span><span class="theme-switch-label"></span>';
    button.addEventListener('click', () => {
      saved = activeTheme() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, saved); } catch { /* The choice still works for this page. */ }
      applyTheme();
    });
    host.prepend(button);
    applyTheme();
  });
})();
