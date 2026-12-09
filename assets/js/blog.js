/* Render del listado de publicaciones a partir de data/posts.json. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var posts = [];
  var filtro = 'todos';
  var busqueda = '';

  function fmtFecha(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
  }

  function tipoLabel(t) { return t === 'mensual' ? 'Resumen mensual' : 'Crónica semanal'; }
  function tipoClase(t) { return t === 'mensual' ? 'mensual' : 'semanal'; }

  function renderChips() {
    var wrap = $('#filtros');
    if (!wrap) return;
    var chips = wrap.querySelectorAll('.chip');
    chips.forEach(function (c) {
      c.setAttribute('aria-pressed', c.getAttribute('data-filtro') === filtro ? 'true' : 'false');
      c.addEventListener('click', function () {
        filtro = c.getAttribute('data-filtro') || 'todos';
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-filtro') === filtro ? 'true' : 'false'); });
        render();
      });
    });
  }

  function coincide(p) {
    if (filtro !== 'todos' && p.tipo !== filtro) return false;
    if (!busqueda) return true;
    var q = busqueda.toLowerCase();
    var hay = [p.titulo, p.resumen, p.tipo, (p.tags || []).join(' ')].join(' ').toLowerCase();
    return q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function render() {
    var cont = $('#posts');
    var vacio = $('#vacio');
    var cuenta = $('#cuenta-posts');
    if (!cont) return;
    var lista = posts.slice().sort(function (a, b) { return String(b.fecha || '').localeCompare(String(a.fecha || '')); }).filter(coincide);
    if (cuenta) cuenta.textContent = String(lista.length);
    if (!lista.length) {
      cont.innerHTML = '';
      if (vacio) vacio.hidden = false;
      renderSidebar([]);
      return;
    }
    if (vacio) vacio.hidden = true;
    cont.innerHTML = lista.map(function (p) {
      var tags = (p.tags || []).slice(0, 4).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
      return '<article class="post-card">' +
        '<div class="post-meta">' +
          '<span class="tag ' + tipoClase(p.tipo) + '">' + esc(tipoLabel(p.tipo)) + '</span>' +
          '<span class="dot" aria-hidden="true"></span>' +
          '<time datetime="' + esc(p.fecha) + '">' + esc(fmtFecha(p.fecha)) + '</time>' +
          (p.fuentes ? '<span class="dot" aria-hidden="true"></span><span>' + esc(String(p.fuentes)) + ' fuentes</span>' : '') +
        '</div>' +
        '<h2><a href="post.html?slug=' + encodeURIComponent(p.slug) + '">' + esc(p.titulo) + '</a></h2>' +
        '<p class="excerpt">' + esc(p.resumen) + '</p>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
          '<div class="tags">' + tags + '</div>' +
          '<a class="read-more" href="post.html?slug=' + encodeURIComponent(p.slug) + '">Leer →</a>' +
        '</div>' +
      '</article>';
    }).join('');
    renderSidebar(lista);
  }

  function renderSidebar(lista) {
    var ul = $('#ultimas');
    if (!ul) return;
    var ult = posts.slice().sort(function (a, b) { return String(b.fecha || '').localeCompare(String(a.fecha || '')); }).slice(0, 5);
    if (!ult.length) { ul.innerHTML = '<li><span>Todavía no hay publicaciones.</span></li>'; return; }
    ul.innerHTML = ult.map(function (p) {
      return '<li><span class="mini-fecha">' + esc(fmtFecha(p.fecha)) + '</span><a href="post.html?slug=' + encodeURIComponent(p.slug) + '">' + esc(p.titulo) + '</a></li>';
    }).join('');

    var st = $('#stat-total'); if (st) st.textContent = String(posts.length);
    var ss = $('#stat-semanal'); if (ss) ss.textContent = String(posts.filter(function (p) { return p.tipo === 'semanal'; }).length);
    var sm = $('#stat-mensual'); if (sm) sm.textContent = String(posts.filter(function (p) { return p.tipo === 'mensual'; }).length);
  }

  function init() {
    var buscador = $('#buscar');
    if (buscador) buscador.addEventListener('input', function () { busqueda = buscador.value.trim(); render(); });
    renderChips();
    fetch('data/posts.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) { posts = (Array.isArray(data) ? data : (data.posts || [])).filter(function (p) { return !p.borrador; }); render(); })
      .catch(function () { posts = []; render(); var v = $('#vacio'); if (v) { v.hidden = false; v.querySelector('p').textContent = 'No se ha podido cargar el listado de publicaciones.'; } });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
