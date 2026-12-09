# Qué ha hecho el gobierno

Blog estático de seguimiento de la acción del gobierno de España (PP y VOX).

**Web publicada:** https://alejandroid80.github.io/quehahechoelgobierno/

- **Crónica semanal**: lo ocurrido durante la semana (cuando hay hechos relevantes).
- **Resumen mensual**: balance de leyes, proyectos de ley, reformas y recortes del mes.

Cada publicación enlaza a sus fuentes. Si no hay noticias contrastadas, no se publica una entrada vacía.

## Estructura

```
quehahechoelgobierno/
├── index.html          # Portada: listado de publicaciones
├── post.html           # Plantilla de publicación individual (?slug=...)
├── metodo.html         # Metodología y fuentes consultadas
├── data/
│   ├── posts.json      # Publicaciones (contenido editorial)
│   └── sources.json    # Catálogo de fuentes
├── assets/
│   ├── css/            # Estilos y tipografías locales
│   ├── fonts/          # Inter y Newsreader (SIL OFL 1.1)
│   └── js/             # Render del listado y de la publicación
└── scripts/
    ├── check-posts.mjs    # Valida la estructura de posts.json
    └── check-encoding.py  # Rechaza caracteres de alfabetos no latinos
```

## Añadir una publicación

Cada entrada se añade en `data/posts.json` con esta forma:

```json
{
  "slug": "2026-12-semana-1",
  "tipo": "semanal",
  "fecha": "2026-12-07",
  "titulo": "Título de la crónica",
  "resumen": "Una o dos frases con lo esencial.",
  "tags": ["BOE", "vivienda"],
  "fuentes": 3,
  "cuerpo": "<p>HTML revisado de la crónica...</p>",
  "fuentes_detalle": [
    { "nombre": "BOE", "url": "https://www.boe.es/...", "nota": "Real Decreto ..." }
  ]
}
```

- `tipo`: `semanal` o `mensual`.
- `cuerpo`: HTML editorial revisado (no contenido pegado sin revisar de terceros).
- `fuentes_detalle`: enlaces que respaldan los hechos.

## Fuentes principales

Oficiales: [La Moncloa](https://www.lamoncloa.gob.es/), [BOE](https://www.boe.es/), [Congreso](https://www.congreso.es/), [Senado](https://www.senado.es/).

Contraste: [RTVE](https://www.rtve.es/noticias/), [EFE](https://efe.com/), [Europa Press](https://www.europapress.es/), [El País](https://elpais.com/espana/), [elDiario.es](https://www.eldiario.es/politica/), [El Mundo](https://www.elmundo.es/espana.html).

## Desarrollo local

```bash
python3 -m http.server 8766 --bind 127.0.0.1
# abrir http://127.0.0.1:8766/
```

## Controles

```bash
node scripts/check-posts.mjs
python3 scripts/check-encoding.py
```

## Automatización (GitHub Actions)

El repositorio incluye dos workflows:

- `.github/workflows/deploy-pages.yml`: publica la web en GitHub Pages en cada push a `main`/`master`.
- `.github/workflows/generar-publicacion.yml`: cada lunes crea un **borrador** de crónica semanal y el día 1 de cada mes un **borrador** de resumen mensual. También se puede lanzar a mano (`workflow_dispatch`).

El generador consulta el sumario oficial del BOE y añade enlaces reales a las disposiciones. El borrador queda oculto en la web (`borrador: true`) hasta que se revisa, se contrasta y se cambia a `false`. Así el flujo automático no publica hechos sin verificar.

## Publicación

Web estática, preparada para GitHub Pages. El despliegue lo hace el workflow `deploy-pages.yml` en cada push a `main`. Pages está configurado con **Source: GitHub Actions**.
