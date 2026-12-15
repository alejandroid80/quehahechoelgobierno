#!/usr/bin/env node
/**
 * Genera una publicación semanal o mensual en data/posts.json.
 *   node scripts/generate-post.mjs
 *
 * Consulta el sumario oficial del BOE y crea la entrada con enlaces reales.
 * La publicación se despliega automáticamente al llegar a main.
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
// Mientras no se constituya el nuevo Gobierno, las publicaciones corresponden al Ejecutivo en funciones.
const GOBIERNO_EN_FUNCIONES = true;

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
  const contexto = GOBIERNO_EN_FUNCIONES
    ? 'del Gobierno en funciones (antes de la constitución del nuevo Gobierno PP y VOX)'
    : 'del Gobierno (PP y VOX)';
  if (tipo === 'mensual') {
    const d = new Date(fecha + 'T12:00:00');
    const mes = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    return `Resumen mensual de ${mes}: leyes, proyectos de ley, reformas y recortes ${contexto}`;
  }
  return `Crónica semanal de la acción ${contexto}: leyes, acuerdos y medidas de esta semana`;
}

function construirCuerpo(tipo, fecha, items) {
  const notaFunciones = GOBIERNO_EN_FUNCIONES
    ? ' El nuevo Gobierno (PP y VOX) aún no se ha constituido; hasta entonces, las disposiciones corresponden al Ejecutivo en funciones.'
    : '';
  const intro = tipo === 'mensual'
    ? `<p>Resumen mensual de la acción del <strong>${GOBIERNO_EN_FUNCIONES ? 'Gobierno en funciones' : 'Gobierno'}</strong> a partir de las disposiciones publicadas en el BOE. Fecha de referencia: ${esc(fechaLarga(fecha))}.${notaFunciones}</p>`
    : `<p>Crónica semanal de la acción del <strong>${GOBIERNO_EN_FUNCIONES ? 'Gobierno en funciones' : 'Gobierno'}</strong> a partir de las disposiciones publicadas en el BOE. Fecha de referencia: ${esc(fechaLarga(fecha))}.${notaFunciones}</p>`;

  let html = intro + '\n\n<p>Selección automática del sumario oficial del BOE (disposiciones generales y otras disposiciones). Cada enlace lleva a la fuente primaria. Se amplía cuando haya más hechos contrastados.</p>\n';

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

  html += '\n<div class="hecho">\n  <b>Seguimiento en curso</b>\n  Esta entrada recoge las disposiciones publicadas en el BOE en el periodo indicado. Se actualiza si se confirman hechos relevantes con fuente oficial.\n  <span class="fuente">Fuente primaria: <a href="https://www.boe.es/diario_boe/" target="_blank" rel="noopener noreferrer">BOE - Sumario</a>.</span>\n</div>';
  return html;
}

const tipo = tipoAutomatico();
const hoy = hoyMadrid();
const slug = `${hoy}-${tipo}`;
let posts = [];
try {
  const parsed = JSON.parse(readFileSync(DATA, 'utf8'));
  posts = Array.isArray(parsed) ? parsed : (parsed.posts || []);
} catch (e) {
  console.error('No se puede leer data/posts.json:', e.message);
  process.exit(1);
}

if (posts.some((p) => p.slug === slug)) {
  console.log(`Ya existe la publicación ${slug}. No se escribe nada.`);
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
    ? `Resumen mensual${GOBIERNO_EN_FUNCIONES ? ' (Gobierno en funciones)' : ''} — ${fechaHoyLarga}`
    : `Crónica semanal${GOBIERNO_EN_FUNCIONES ? ' (Gobierno en funciones)' : ''} — ${fechaHoyLarga}`,
  resumen: `${textoBusqueda(tipo, hoy)}. Selección automática a partir del sumario oficial del BOE.`,
  tags: ['BOE', tipo === 'mensual' ? 'Resumen mensual' : 'Crónica semanal', GOBIERNO_EN_FUNCIONES ? 'Gobierno en funciones' : 'Gobierno'],
  borrador: false,
  fuentes: fuentes.length,
  cuerpo: construirCuerpo(tipo, hoy, items),
  fuentes_detalle: fuentes
});

writeFileSync(DATA, JSON.stringify(posts, null, 2) + '\n', 'utf8');
console.log(`Creada publicación ${slug}.`);
