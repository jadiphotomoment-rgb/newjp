// ── SORTIR FOTO — Theme Manager ────────────────────────────────
// Dijalankan di <head> untuk mencegah FOUC (Flash of Unstyled Content)
(function () {
  var t = localStorage.getItem('sf_theme');
  var isLight = t === 'light';
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
  if (isLight) document.documentElement.classList.add('light');
  else document.documentElement.classList.remove('light');
})();

// Sync semua theme-toggle icons (SVG atau legacy text)
function _syncThemeIcons(isLight) {
  document.querySelectorAll('.theme-icon').forEach(function (el) {
    el.textContent = isLight ? '🌙' : '☀️';
  });
  var iconName = isLight ? 'dark_mode' : 'light_mode';
  document.querySelectorAll('[data-theme-icon]').forEach(function (el) {
    if (el.tagName && el.tagName.toLowerCase() === 'svg' && window.ADMIN_ICONS && window.ADMIN_ICONS[iconName]) {
      el.innerHTML = window.ADMIN_ICONS[iconName];
      el.setAttribute('data-icon', iconName);
    } else if (window.renderAdminIcon) {
      el.outerHTML = window.renderAdminIcon(iconName, el.className, 'data-theme-icon');
    } else {
      el.textContent = iconName;
    }
  });
}

function toggleTheme() {
  var isLight = document.documentElement.classList.toggle('light');
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
  localStorage.setItem('sf_theme', isLight ? 'light' : 'dark');
  _syncThemeIcons(isLight);
}

document.addEventListener('DOMContentLoaded', function () {
  var isLight = document.documentElement.classList.contains('light');
  _syncThemeIcons(isLight);
});
