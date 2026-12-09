/* Render de una publicación individual (post.html?slug=...). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function fmtFecha(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
  }
  function tipoLabel(t) { return t === 'mensual' ? 'Resumen mensual' : 'Crónica semanal'; }
  function tipoClase(t) { return t === 'mensual' ? 'mensual' : 'semanal'; }

  function copiarConSeleccion(texto) {
    try {
      var ta = document.createElement('textarea');
      ta.value = texto;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copiarAlPortapapeles(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      return new Promise(function (resolve) {
        var hecho = false;
        var terminar = function (ok) { if (hecho) return; hecho = true; resolve(ok); };
        var t = setTimeout(function () { terminar(copiarConSeleccion(texto)); }, 1200);
        navigator.clipboard.writeText(texto).then(function () {
          clearTimeout(t); terminar(true);
        }, function () {
          clearTimeout(t); terminar(copiarConSeleccion(texto));
        });
      });
    }
    return Promise.resolve(copiarConSeleccion(texto));
  }

  function renderShare(p) {
    var seccion = $('#post-share');
    var cont = $('#share-row');
    if (!seccion || !cont) return;

    var base = new URL('../../', location.href);
    var url = new URL('post/' + encodeURIComponent(p.slug) + '/', base).toString();
    var titulo = p.titulo || '';
    var texto = titulo + ' — ' + url;
    var enc = encodeURIComponent;

    var redes = [
      { nombre: 'WhatsApp', href: 'https://wa.me/?text=' + enc(texto), externo: true },
      { nombre: 'X', href: 'https://twitter.com/intent/tweet?text=' + enc(titulo) + '&url=' + enc(url), externo: true },
      { nombre: 'Bluesky', href: 'https://bsky.app/intent/compose?text=' + enc(texto), externo: true },
      { nombre: 'Facebook', href: 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url), externo: true },
      { nombre: 'LinkedIn', href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(url), externo: true },
      { nombre: 'Telegram', href: 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(titulo), externo: true },
      { nombre: 'Correo', href: 'mailto:?subject=' + enc(titulo) + '&body=' + enc(texto), externo: false }
    ];

    var html = '';
    if (navigator.share) {
      html += '<button type="button" class="share-btn share-native" data-compartir>Compartir…</button>';
    }
    html += redes.map(function (r) {
      var attrs = r.externo ? ' target="_blank" rel="noopener noreferrer"' : '';
      return '<a class="share-btn" href="' + r.href + '"' + attrs + '>' + r.nombre + '</a>';
    }).join('');
    html += '<button type="button" class="share-btn" data-copiar>Copiar enlace</button>';
    cont.innerHTML = html;
    seccion.hidden = false;

    var nativo = cont.querySelector('[data-compartir]');
    if (nativo) {
      nativo.addEventListener('click', function () {
        navigator.share({ title: titulo, text: p.resumen || '', url: url }).catch(function () {});
      });
    }

    var botonCopiar = cont.querySelector('[data-copiar]');
    botonCopiar.addEventListener('click', function () {
      copiarAlPortapapeles(url).then(function (ok) {
        botonCopiar.textContent = ok ? 'Enlace copiado' : 'No se pudo copiar';
        if (ok) botonCopiar.classList.add('copiado');
        setTimeout(function () {
          botonCopiar.textContent = 'Copiar enlace';
          botonCopiar.classList.remove('copiado');
        }, 2200);
      });
    });
  }

  function renderPost(p) {
    document.title = p.titulo + ' — Qué ha hecho el gobierno';
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', p.resumen || p.titulo);
    var base = new URL('../../', location.href);
    var url = new URL('post/' + encodeURIComponent(p.slug) + '/', base).toString();
    var metas = {
      'og:title': p.titulo,
      'og:description': p.resumen || p.titulo,
      'og:url': url,
      'twitter:title': p.titulo,
      'twitter:description': p.resumen || p.titulo
    };
    Object.keys(metas).forEach(function (key) {
      var attr = key.indexOf('og:') === 0 ? 'property' : 'name';
      var m = document.querySelector('meta[' + attr + '="' + key + '"]');
      if (m) m.setAttribute('content', metas[key]);
    });

    $('#post-loading').hidden = true;
    $('#post-error').hidden = true;
    var art = $('#post');
    art.hidden = false;

    $('#post-tipo').textContent = tipoLabel(p.tipo);
    $('#post-tipo').className = 'tag ' + tipoClase(p.tipo);
    $('#post-fecha').textContent = fmtFecha(p.fecha);
    $('#post-fecha').setAttribute('datetime', p.fecha || '');
    $('#post-titulo').textContent = p.titulo;
    $('#post-resumen').textContent = p.resumen || '';

    var tags = $('#post-tags');
    tags.innerHTML = (p.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');

    // El cuerpo viene como HTML ya revisado en el JSON (contenido editorial, no de terceros).
    $('#post-cuerpo').innerHTML = p.cuerpo || '<p>Sin contenido.</p>';

    var fuentes = $('#post-fuentes');
    var lista = p.fuentes_detalle || [];
    if (lista.length) {
      fuentes.hidden = false;
      $('#post-fuentes-lista').innerHTML = lista.map(function (f) {
        var nombre = esc(f.nombre || f.url || 'Fuente');
        var url = esc(f.url || '#');
        var nota = f.nota ? ' <span style="color:var(--ink-3)">— ' + esc(f.nota) + '</span>' : '';
        return '<li><a href="' + url + '" target="_blank" rel="noopener noreferrer">' + nombre + '</a>' + nota + '</li>';
      }).join('');
    } else {
      fuentes.hidden = true;
    }

    renderShare(p);
  }

  function mostrarError(msg) {
    $('#post-loading').hidden = true;
    var e = $('#post-error');
    e.hidden = false;
    $('#post-error-msg').textContent = msg;
  }

  function init() {
    var params = new URLSearchParams(location.search);
    var slug = params.get('slug');
    var partes = location.pathname.split('/').filter(Boolean);
    var posPost = partes.lastIndexOf('post');
    if (!slug && posPost >= 0 && partes[posPost + 1]) slug = decodeURIComponent(partes[posPost + 1]);
    if (!slug) { mostrarError('No se ha indicado ninguna publicación.'); return; }
    var dataUrl = posPost >= 0 ? '../../data/posts.json?t=' : 'data/posts.json?t=';
    fetch(dataUrl + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        var posts = Array.isArray(data) ? data : (data.posts || []);
        var p = posts.find(function (x) { return x.slug === slug; });
        if (!p || p.borrador) { mostrarError('No existe ninguna publicación con ese identificador.'); return; }
        renderPost(p);
      })
      .catch(function () { mostrarError('No se ha podido cargar la publicación.'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
