#!/usr/bin/env node
/**
 * Genera un borrador semanal o mensual en data/posts.json.
 *   node scripts/generate-post.mjs
 *
 * Consulta el sumario oficial del BOE y crea una plantilla con enlaces reales.
 * La web no muestra los borradores (blog.js y post.js filtran `borrador: true`).
 * Para publicar: revisar, completar el texto y cambiar `borrador` a false.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = resolve(RAIZ, 'data/posts.json');
const EVENT_NAME = process.env.EVENT_NAME || '';
const EVENT_SCHEDULE = process.env.EVENT_SCHEDULE || '';
const TIPO_INPUT = process.env.TIPO_INPUT || '';
const BOE_RSS = 'https://www.boe.es/rss/boe.php';
const TIMEOUT = 20000;

function hoyMadrid() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
}
function fechaLarga(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function tipoAutomatico() {
  if (TIPO_INPUT === 'semanal' || TIPO_INPUT === 'mensual') return TIPO_INPUT;
  if (EVENT_NAME === 'workflow_dispatch') return 'semanal';
  // El cron mensual termina en "1 * *"; el semanal lleva el 1 al final.
  return EVENT_SCHEDULE.includes('1 * *') ? 'mensual' : 'semanal';
}

async function leerBoe() {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const r = await fetch(BOE_RSS, {
      signal: ctrl.signal,
      headers: { 'user-agent': 'quehahechoelgobierno/1.0 (+https://github.com/alejandroid80/quehahechoelgobierno)' }
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const buf = await r.arrayBuffer();
    const xml = new TextDecoder('iso-8859-1').decode(buf);
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
    const out = [];
    for (const item of items) {
      const titulo = (item.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
      const enlace = (item.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '';
      const desc = (item.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || '';
      const cats = [...item.matchAll(/<category>([\s\S]*?)<\/category>/g)].map((m) => m[1]);
      if (!titulo || !enlace) continue;
      if (/^Sumario$/i.test(titulo.trim())) continue;
      // Solo disposiciones generales y otras disposiciones; fuera personal, justicia y anuncios.
      if (!cats.some((c) => /Disposiciones generales|Otras disposiciones/i.test(c))) continue;
      out.push({
        titulo: titulo.replace(/<[^>]+>/g, '').trim(),
        enlace: enlace.trim(),
        descripcion: desc.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
        categoria: (cats[0] || '').trim()
      });
      if (out.length >= 12) break;
    }
    return out;
  } finally {
    clearTimeout(t);
  }
}

function textoBusqueda(tipo, fecha) {
  if (tipo === 'mensual') {
    const d = new Date(fecha + 'T12:00:00');
    const mes = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    return `Resumen mensual de ${mes}: leyes, proyectos de ley, reformas y recortes del Gobierno (PP y VOX)`;
  }
  return 'Crónica semanal de la acción del Gobierno (PP y VOX): leyes, acuerdos y medidas de esta semana';
}

function construirCuerpo(tipo, fecha, items) {
  const intro = tipo === 'mensual'
    ? `<p><strong>Borrador automático del resumen mensual.</strong> Fecha de referencia: ${esc(fechaLarga(fecha))}.</p>`
    : `<p><strong>Borrador automático de la crónica semanal.</strong> Fecha de referencia: ${esc(fechaLarga(fecha))}.</p>`;

  let html = intro + '\n\n<p>Selección automática del sumario del BOE de las disposiciones generales y otras disposiciones. Revisar cada entrada, descartar lo que no sea relevante y completar con el contexto y las fuentes de contraste antes de publicar.</p>\n';

  if (items.length) {
    html += '\n<h2>Disposiciones publicadas en el BOE</h2>\n<ul>\n';
    for (const it of items) {
      html += `  <li><a href="${esc(it.enlace)}" target="_blank" rel="noopener noreferrer">${esc(it.titulo)}</a>`;
      if (it.descripcion) html += `<br><small>${esc(it.descripcion)}</small>`;
      html += '</li>\n';
    }
    html += '</ul>\n';
  } else {
    html += '\n<p>No se han podido leer disposiciones del BOE en este momento. Revisar el enlace oficial antes de publicar.</p>\n';
  }

  html += '\n<div class="hecho">\n  <b>No publicar todavía</b>\n  Cambiar <code>borrador</code> a <code>false</code> solo después de revisar y contrastar los hechos. Si la semana no tiene noticias relevantes, eliminar este borrador.\n  <span class="fuente">Fuente primaria: BOE.</span>\n</div>';
  return html;
}

const tipo = tipoAutomatico();
const hoy = hoyMadrid();
const slug = `${hoy}-${tipo}-pendiente`;
let posts = [];
try {
  const parsed = JSON.parse(readFileSync(DATA, 'utf8'));
  posts = Array.isArray(parsed) ? parsed : (parsed.posts || []);
} catch (e) {
  console.error('No se puede leer data/posts.json:', e.message);
  process.exit(1);
}

if (posts.some((p) => p.slug === slug)) {
  console.log(`Ya existe el borrador ${slug}. No se escribe nada.`);
  process.exit(0);
}

let items = [];
try {
  items = await leerBoe();
  console.log(`BOE: ${items.length} disposiciones seleccionadas.`);
} catch (e) {
  console.warn('No se ha podido consultar el BOE:', e.message);
}

const fechaHoyLarga = fechaLarga(hoy);
const fuentes = [
  { nombre: 'BOE - Sumario del día', url: 'https://www.boe.es/diario_boe/', nota: 'Fuente primaria de las disposiciones publicadas.' },
  { nombre: 'La Moncloa - Presidencia del Gobierno', url: 'https://www.lamoncloa.gob.es/', nota: 'Comunicación oficial y acuerdos del Consejo de Ministros.' }
];

posts.push({
  slug,
  tipo,
  fecha: hoy,
  titulo: tipo === 'mensual'
    ? `Resumen mensual pendiente — ${fechaHoyLarga}`
    : `Crónica semanal pendiente — ${fechaHoyLarga}`,
  resumen: `${textoBusqueda(tipo, hoy)}. Borrador automático generado con el sumario del BOE: revisar y contrastar antes de publicar.`,
  tags: ['Pendiente', 'BOE', tipo === 'mensual' ? 'Resumen mensual' : 'Crónica semanal'],
  borrador: true,
  fuentes: fuentes.length,
  cuerpo: construirCuerpo(tipo, hoy, items),
  fuentes_detalle: fuentes
});

writeFileSync(DATA, JSON.stringify(posts, null, 2) + '\n', 'utf8');
console.log(`Creado borrador ${slug} (oculto en la web).`);
