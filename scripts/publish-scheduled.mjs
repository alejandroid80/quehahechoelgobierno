#!/usr/bin/env node
/**
 * Publica automáticamente entradas con borrador:true cuando llega su fecha.
 * Condiciones para publicar:
 *   - borrador === true
 *   - publicar_en (o fecha) <= hoy (Europe/Madrid)
 *   - la entrada parece lista (no contiene marcadores de placeholder)
 *
 * Uso: node scripts/publish-scheduled.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = resolve(RAIZ, 'data/posts.json');

function hoyMadrid() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
}

function parecePlaceholder(p) {
  const texto = `${p.titulo || ''}\n${p.resumen || ''}\n${p.cuerpo || ''}`.toLowerCase();
  return texto.includes('pendiente') || texto.includes('no publicar todavía') || texto.includes('borrador automático');
}

const hoy = hoyMadrid();
const posts = JSON.parse(readFileSync(DATA, 'utf8'));
let cambios = 0;

for (const p of posts) {
  if (!p.borrador) continue;
  const fechaPublicacion = p.publicar_en || p.fecha;
  if (!fechaPublicacion || fechaPublicacion > hoy) continue;
  if (parecePlaceholder(p)) {
    console.log(`OMITIDA (placeholder): ${p.slug} (publicar_en/fecha=${fechaPublicacion})`);
    continue;
  }
  p.borrador = false;
  delete p.publicar_en;
  cambios++;
  console.log(`PUBLICADA: ${p.slug}`);
}

if (cambios === 0) {
  console.log('No hay publicaciones programadas listas para publicar.');
  process.exit(0);
}

writeFileSync(DATA, JSON.stringify(posts, null, 2) + '\n', 'utf8');
console.log(`Total publicadas: ${cambios}`);
