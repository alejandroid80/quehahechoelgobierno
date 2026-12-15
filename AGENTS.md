# Reglas del proyecto — quehahechoelgobierno

Blog estático que registra la acción del gobierno de España (PP y VOX).

- Una **crónica semanal** y un **resumen mensual** con leyes, proyectos de ley, reformas y recortes.
- Cada dato relevante enlaza a su fuente (BOE, La Moncloa, Congreso, Senado; medios para contraste).
- Las publicaciones se generan automáticamente desde el sumario del BOE y se publican sin intervención manual.

## Antes de dar por terminado un cambio

```bash
node scripts/check-posts.mjs      # estructura válida de data/posts.json
python3 scripts/check-encoding.py # ningún carácter no latino
```

Verificar en local (servidor en 127.0.0.1:8766) antes de cerrar.

**No hacer `push` ni desplegar sin que lo pida.** Commitear en local está bien; publicar, no. La excepción es cuando el usuario pide expresamente publicar en GitHub Pages: en ese caso, crear/actualizar el repositorio, subir `main` y activar Pages con el workflow.

## Automatización

- `.github/workflows/deploy-pages.yml` despliega en Pages con cada push a `main`.
- `.github/workflows/generar-publicacion.yml` genera y publica automáticamente la crónica semanal (lunes) y el resumen mensual (día 1) a partir del sumario del BOE, hace commit en `main` y eso dispara el despliegue. No requiere intervención manual.
- `.github/workflows/publicar-programadas.yml` (diario) publica entradas reservadas: si una entrada tiene `borrador: true` y `publicar_en` <= hoy, la publica automáticamente **solo si ya no tiene marcadores de placeholder** ("pendiente"/"No publicar todavía"). Para programar una: poner `publicar_en` (YYYY-MM-DD) y completar el contenido antes de la fecha.
- `borrador: true` oculta una entrada en la web. Las entradas automáticas se generan con `borrador: false`.

**Si se cambia `index.html` o `post.html`, bumpear `?v=N`** en los assets.

## Context & Token Efficiency Rules

- Never read entire files if a targeted search (`grep`/`glob`) or reading specific line ranges (`offset` and `limit`) will answer the question.
- Before running shell commands (`npm test`, `git diff`, logs), pipe or filter output (e.g., `head -n 50`, `--silent`) so massive logs do not flood context.
- Avoid re-reading files already inspected in the current session unless you just modified them.
- Keep explanations concise; output code diffs or direct answers without conversational filler.
