# Reglas del proyecto — quehahechoelgobierno

Blog estático que registra la acción del gobierno de España (PP y VOX).

- Una **crónica semanal** y un **resumen mensual** con leyes, proyectos de ley, reformas y recortes.
- Solo se publica cuando hay hechos contrastados. Si no hay noticia relevante, no se crea una entrada.
- Cada dato relevante enlaza a su fuente (BOE, La Moncloa, Congreso, Senado; medios para contraste).

## Antes de dar por terminado un cambio

```bash
node scripts/check-posts.mjs      # estructura válida de data/posts.json
python3 scripts/check-encoding.py # ningún carácter no latino
```

Verificar en local (servidor en 127.0.0.1:8766) antes de cerrar.

**No hacer `push` ni desplegar sin que lo pida.** Commitear en local está bien; publicar, no. La excepción es cuando el usuario pide expresamente publicar en GitHub Pages: en ese caso, crear/actualizar el repositorio, subir `main` y activar Pages con el workflow.

## Automatización

- `.github/workflows/deploy-pages.yml` despliega en Pages con cada push a `main`.
- `.github/workflows/generar-publicacion.yml` crea borradores semanales (lunes) y mensuales (día 1) a partir del sumario del BOE.
- Los borradores llevan `borrador: true` y no se muestran en la web. Solo se publican tras revisarlos y contrastarlos, cambiando `borrador` a `false`.

**Si se cambia `index.html` o `post.html`, bumpear `?v=N`** en los assets.

## Context & Token Efficiency Rules

- Never read entire files if a targeted search (`grep`/`glob`) or reading specific line ranges (`offset` and `limit`) will answer the question.
- Before running shell commands (`npm test`, `git diff`, logs), pipe or filter output (e.g., `head -n 50`, `--silent`) so massive logs do not flood context.
- Avoid re-reading files already inspected in the current session unless you just modified them.
- Keep explanations concise; output code diffs or direct answers without conversational filler.
