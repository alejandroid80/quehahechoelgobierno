#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const posts = JSON.parse(readFileSync(resolve(raiz, 'data/posts.json'), 'utf8'));
const template = readFileSync(resolve(raiz, 'post.html'), 'utf8');
const salida = resolve(raiz, 'post');
const origen = 'https://alejandroid80.github.io/quehahechoelgobierno';

rmSync(salida, { recursive: true, force: true });
mkdirSync(salida, { recursive: true });

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":"&#39;" })[c]);
}

let generadas = 0;
for (const p of posts) {
  if (p.borrador) continue;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(p.slug)) throw new Error(`Slug inválido: ${p.slug}`);

  const carpeta = resolve(salida, p.slug);
  mkdirSync(carpeta, { recursive: true });
  const url = `${origen}/post/${p.slug}/`;
  let html = template;

  html = html
    .replaceAll('assets/css/fonts.css?v=6', '../../assets/css/fonts.css?v=6')
    .replaceAll('assets/css/style.css?v=6', '../../assets/css/style.css?v=6')
    .replaceAll('assets/js/app.js?v=6', '../../assets/js/app.js?v=6')
    .replaceAll('assets/js/post.js?v=6', '../../assets/js/post.js?v=6')
    .replaceAll('href="index.html"', 'href="../../index.html"')
    .replaceAll('href="metodo.html"', 'href="../../metodo.html"')
    .replace('<title>Publicación — Qué ha hecho el gobierno</title>', `<title>${esc(p.titulo)} — Qué ha hecho el gobierno</title>`)
    .replace('<meta name="description" content="Crónica o resumen del seguimiento al gobierno de España (PP y VOX).">', `<meta name="description" content="${esc(p.resumen || p.titulo)}"><meta name="author" content="Qué ha hecho el gobierno"><link rel="canonical" href="${esc(url)}"><meta property="og:type" content="article"><meta property="og:site_name" content="Qué ha hecho el gobierno"><meta property="og:title" content="${esc(p.titulo)}"><meta property="og:description" content="${esc(p.resumen || p.titulo)}"><meta property="og:url" content="${esc(url)}"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${esc(p.titulo)}"><meta name="twitter:description" content="${esc(p.resumen || p.titulo)}">`);

  html = html
    .replace('<h1 id="post-titulo"></h1>', `<h1 id="post-titulo">${esc(p.titulo)}</h1>`)
    .replace('<p class="lead" id="post-resumen" style="font-size:1.05rem;color:var(--ink-2);max-width:68ch;margin:0;"></p>', `<p class="lead" id="post-resumen" style="font-size:1.05rem;color:var(--ink-2);max-width:68ch;margin:0;">${esc(p.resumen || '')}</p>`)
    .replace('<div class="article-body" id="post-cuerpo"></div>', `<div class="article-body" id="post-cuerpo">${p.cuerpo || ''}</div>`);

  const fuentes = p.fuentes_detalle || [];
  if (fuentes.length) {
    const lis = fuentes.map(f => {
      const nombre = esc(f.nombre || f.url || 'Fuente');
      const enlace = esc(f.url || '#');
      const nota = f.nota ? ` <span style="color:var(--ink-3)">— ${esc(f.nota)}</span>` : '';
      return `<li><a href="${enlace}" target="_blank" rel="noopener noreferrer">${nombre}</a>${nota}</li>`;
    }).join('');
    html = html.replace('<section class="article-sources" id="post-fuentes" hidden', '<section class="article-sources" id="post-fuentes"');
    html = html.replace('<ol id="post-fuentes-lista"></ol>', `<ol id="post-fuentes-lista">${lis}</ol>`);
  }

  writeFileSync(resolve(carpeta, 'index.html'), html, 'utf8');
  generadas++;
}

console.log(`Generadas ${generadas} páginas públicas de publicación.`);
