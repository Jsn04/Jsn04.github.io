// Shared dock + theme toggle for project pages and CV (matches index.html).
(function () {
  var page = location.pathname.split('/').pop() || 'index.html';
  var ic = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    work: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    research: '<path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/>',
    cv: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
    top: '<path d="M12 19V5M5 12l7-7 7 7"/>'
  };
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  function link(href, tip, icon, on) {
    return '<a href="' + href + '" data-tip="' + tip + '" aria-label="' + tip + '"' + (on ? ' class="on"' : '') + '>' + svg(icon) + '</a>';
  }
  var nav = document.createElement('div');
  nav.className = 'dock';
  nav.setAttribute('role', 'navigation'); nav.setAttribute('aria-label', 'Site');
  nav.innerHTML =
    link('index.html', 'Home', ic.home) +
    link('index.html#projects', 'Projects', ic.work) +
    link('index.html#research', 'Research', ic.research) +
    link('cv.html', 'CV', ic.cv, page === 'cv.html') +
    link('#', 'Top', ic.top) +
    '<span class="sep"></span>' +
    '<button type="button" data-tip="Theme" aria-label="Toggle dark mode">' +
      '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
      '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' +
    '</button>';
  document.body.appendChild(nav);

  nav.querySelector('a[data-tip="Top"]').addEventListener('click', function (e) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); });
  nav.querySelector('button').addEventListener('click', function () {
    var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('theme', t);
  });

  var top = document.querySelector('body > nav');
  if (top) addEventListener('scroll', function () { top.classList.toggle('scrolled', scrollY > 8); }, { passive: true });
})();
