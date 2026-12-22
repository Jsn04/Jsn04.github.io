// Shared by every page: the phone menu, and links and buttons whose words roll over.
(function () {
  var bar = document.querySelector('nav.top'), menu = document.getElementById('menu');
  function toggle(v) { bar.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); }
  menu.addEventListener('click', function () { toggle(!bar.classList.contains('open')); });
  bar.addEventListener('click', function (e) { if (e.target.closest('.links a')) toggle(false); });
  addEventListener('pointerdown', function (e) { if (!e.target.closest('nav.top')) toggle(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && bar.classList.contains('open')) { toggle(false); menu.focus(); } });

  if (matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.top .links a, .btn').forEach(function (a) { if (a.children.length) return; var o = document.createElement('span'), i = document.createElement('span'); o.className = 'rl'; i.textContent = a.textContent; o.dataset.t = a.textContent; o.append(i); a.textContent = ''; a.append(o); });
    // buttons lean a little towards the mouse
    document.querySelectorAll('.btn').forEach(function (b) { b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left) / r.width - .5) * 10 + 'px ' + ((e.clientY - r.top) / r.height - .5) * 8 + 'px'; }); b.addEventListener('pointerleave', function () { b.style.translate = ''; }); });
  }
})();

// Slow frames: try drawing fewer pixels. If that doesn't help, the browser itself is holding the
// frame rate down (a laptop saving battery, say), so go back to full sharpness and leave it there.
window.Pace = function (patience, lower, restore) {
  var slow = 0, avg = 16, trial = null, off = false;
  return function (gap) {
    if (off || gap > 250) return;
    if (trial) {
      if (++trial.n > 3) trial.sum += gap;
      if (trial.n === 13) { if (trial.sum / 10 > trial.was * .85) { off = window.capped = true; restore(); } trial = null; slow = 0; }
      return;
    }
    if (window.capped) { off = true; return; }
    avg += (gap - avg) * .3; slow = gap > 27 ? slow + 1 : Math.max(0, slow - .25);
    if (slow > patience) { slow = 0; if (lower()) trial = { n: 0, sum: 0, was: avg }; }
  };
};
