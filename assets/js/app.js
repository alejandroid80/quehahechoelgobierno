/* Tema, año y menú lateral (compartido por todas las páginas). */
(function () {
  'use strict';
  var root = document.documentElement;
  var themeBtn = document.getElementById('themeBtn');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (!themeBtn) return;
    themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
    themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    try { localStorage.setItem('qhg-theme', theme); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem('qhg-theme'); } catch (e) {}
  var initial = saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(initial);
  if (themeBtn) themeBtn.addEventListener('click', function () { applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* Menú móvil */
  var toggle = document.getElementById('menuToggle');
  var nav = document.getElementById('menuNav');
  var body = document.body;
  if (!toggle || !nav) return;
  var desktop = window.matchMedia('(min-width: 1024px)');
  function setOpen(open, restoreFocus) {
    body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (open) { var first = nav.querySelector('a'); if (first) first.focus(); }
    else if (restoreFocus) { toggle.focus(); }
  }
  toggle.addEventListener('click', function () { setOpen(!body.classList.contains('nav-open'), false); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false, false); });
  document.addEventListener('click', function (e) { if (body.classList.contains('nav-open') && !e.target.closest('.topbar')) setOpen(false, false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('nav-open')) setOpen(false, true); });
  function onBreakpoint(e) { if (e.matches) setOpen(false, false); }
  if (desktop.addEventListener) desktop.addEventListener('change', onBreakpoint);
  else if (desktop.addListener) desktop.addListener(onBreakpoint);
})();
