// Shared by every page: day/night switch and the phone menu.
(function () {
  var root = document.documentElement, lights = document.getElementById('lights'), bar = document.querySelector('nav.top'), menu = document.getElementById('menu');
  function dark() { return root.dataset.theme === 'dark'; }
  function label() { lights.textContent = dark() ? 'Light' : 'Dark'; lights.setAttribute('aria-label', dark() ? 'Switch to light mode' : 'Switch to dark mode'); }
  label();
  lights.addEventListener('click', function () { root.dataset.theme = dark() ? 'light' : 'dark'; localStorage.setItem('theme', root.dataset.theme); label(); dispatchEvent(new Event('themechange')); });
  function toggle(v) { bar.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); }
  menu.addEventListener('click', function () { toggle(!bar.classList.contains('open')); });
  bar.addEventListener('click', function (e) { if (e.target.closest('.links a')) toggle(false); });
  addEventListener('pointerdown', function (e) { if (!e.target.closest('nav.top')) toggle(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && bar.classList.contains('open')) { toggle(false); menu.focus(); } });
})();
