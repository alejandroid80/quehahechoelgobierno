#!/usr/bin/env node
/**
 * Valida data/posts.json.
 *   node scripts/check-posts.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = resolve(RAIZ, 'data/posts.json');

const errors = [];
const fail = (m) => errors.push(m);

let raw;
try {
  raw = readFileSync(DATA, 'utf8');
} catch (e) {
  console.error('✗ No se puede leer data/posts.json: ' + e.message);
  process.exit(1);
}

let posts;
try {
  posts = JSON.parse(raw);
} catch (e) {
  console.error('✗ JSON inválido en data/posts.json: ' + e.message);
  process.exit(1);
}

if (!Array.isArray(posts)) {
  console.error('✗ data/posts.json debe ser un array de publicaciones.');
  process.exit(1);
}

const slugs = new Set();
const tipos = new Set(['semanal', 'mensual']);
const fechaRe = /^\d{4}-\d{2}-\d{2}$/;

for (let i = 0; i < posts.length; i++) {
  const p = posts[i];
  const donde = `post[${i}] (${p && p.slug ? p.slug : 'sin slug'})`;
  if (!p || typeof p !== 'object') { fail(`${donde}: debe ser un objeto`); continue; }

  for (const campo of ['slug', 'tipo', 'fecha', 'titulo', 'resumen', 'cuerpo']) {
    if (typeof p[campo] !== 'string' || !p[campo].trim()) fail(`${donde}: falta "${campo}"`);
  }
  if (typeof p.slug === 'string') {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(p.slug)) fail(`${donde}: slug inválido (usa minúsculas, números y guiones)`);
    if (slugs.has(p.slug)) fail(`${donde}: slug duplicado "${p.slug}"`);
    slugs.add(p.slug);
  }
  if (typeof p.tipo === 'string' && !tipos.has(p.tipo)) fail(`${donde}: tipo debe ser "semanal" o "mensual"`);
  if (typeof p.fecha === 'string' && !fechaRe.test(p.fecha)) fail(`${donde}: fecha debe ser YYYY-MM-DD`);
  if (p.fecha && fechaRe.test(p.fecha) && isNaN(new Date(p.fecha + 'T12:00:00').getTime())) fail(`${donde}: fecha no válida`);

  if (!Array.isArray(p.tags)) fail(`${donde}: "tags" debe ser un array`);
  else p.tags.forEach((t, j) => { if (typeof t !== 'string' || !t.trim()) fail(`${donde}: tag[${j}] inválido`); });

  if (typeof p.borrador !== 'undefined' && typeof p.borrador !== 'boolean') fail(`${donde}: "borrador" debe ser booleano`);
  if (typeof p.publicar_en !== 'undefined') {
    if (typeof p.publicar_en !== 'string' || !fechaRe.test(p.publicar_en)) fail(`${donde}: "publicar_en" debe ser YYYY-MM-DD`);
    else if (isNaN(new Date(p.publicar_en + 'T12:00:00').getTime())) fail(`${donde}: "publicar_en" no es una fecha válida`);
  }

  if (!Array.isArray(p.fuentes_detalle)) fail(`${donde}: "fuentes_detalle" debe ser un array`);
  else {
    p.fuentes_detalle.forEach((f, j) => {
      const fd = `${donde}.fuentes_detalle[${j}]`;
      if (!f || typeof f !== 'object') { fail(`${fd}: debe ser un objeto`); return; }
      if (typeof f.nombre !== 'string' || !f.nombre.trim()) fail(`${fd}: falta "nombre"`);
      if (typeof f.url !== 'string' || !/^https?:\/\//.test(f.url)) fail(`${fd}: "url" debe ser http/https`);
    });
    if (typeof p.fuentes === 'number' && p.fuentes !== p.fuentes_detalle.length) {
      fail(`${donde}: "fuentes" (${p.fuentes}) no coincide con fuentes_detalle.length (${p.fuentes_detalle.length})`);
    }
    if (p.borrador !== true && p.fuentes_detalle.length === 0) {
      fail(`${donde}: una publicación publicada debe tener al menos una fuente en "fuentes_detalle"`);
    }
  }

  // Aviso suave: el cuerpo debe parecer HTML revisado, no vacío.
  if (typeof p.cuerpo === 'string' && !/<[a-z][\s\S]*>/i.test(p.cuerpo)) {
    fail(`${donde}: "cuerpo" debe contener HTML`);
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} problema(s) en data/posts.json:\n`);
  errors.forEach((e) => console.error(' - ' + e));
  process.exit(1);
}

console.log(`✓ posts.json OK (${posts.length} publicaciones)`);
