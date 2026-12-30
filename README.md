# portafolio

Portafolio de Angel Herrera en [angel0-0.github.io/portafolio](https://angel0-0.github.io/portafolio/).
Hecho con [Astro](https://astro.build): español en `/` e inglés en `/en/`.

```bash
npm install
npm run dev        # http://localhost:4321/portafolio/
npm run build      # compila en dist/ y revisa el presupuesto de peso
npm run preview    # sirve lo compilado
```

## Dónde se cambia qué

| Quiero cambiar | Archivo |
|---|---|
| Cualquier texto de la página (español e inglés, siempre en pareja) | `src/datos/textos.ts` |
| Un proyecto del carrusel de «Sistemas», o agregar uno | `src/datos/proyectos.ts` |
| Las fotos de la galería, o agregar una | `src/datos/fotos.ts` y el `.jpg` en `src/assets/fotos/` |
| Una sección de la página | `src/components/secciones/` |
| Colores, tipografías y estilos | `src/estilos/global.css` |
| Menú, consola, luna, estrellas, gatos y terminal | `src/scripts/sitio.js` |
| Galería y visor de fotos | `src/scripts/galeria.js` (acomodo y mando) y `galeria-gl.js` (dibujo en WebGL) |
| Carrusel de «Sistemas» y la tarjeta en grande | `src/scripts/carrusel.js` y `carta.js` |
| Fichas de «Sobre mí», pétalos, lema del inicio y barra de experiencia | `src/scripts/fichas.js`, `petalos.js`, `lema.js` y `xp.js` |
| CV que se descarga, imagen al compartir (`og.jpg` y `og-en.jpg`), gatos y luna | `public/assets/` |
| Topes de peso | `herramientas/presupuesto.mjs` |

Ningún componente tiene texto escrito dentro: todo vive en `src/datos/`.

Para agregar una foto: `node herramientas/marco.mjs <foto original> <nombre.jpg>` la deja en
`src/assets/fotos/` con el mismo marco blanco que las demás (40 px con el lado largo a 1680);
luego se agrega su línea en `src/datos/fotos.ts`, con qué se ve en ella en los dos idiomas. Al compilar, Astro saca la miniatura y la
foto del visor en WebP.

## Links directos

Se arman con la dirección del sitio más lo de abajo (`…/portafolio/#fotografia`); en inglés, con
`/portafolio/en/`. La dirección del navegador cambia sola al elegir una sección en el menú.

- Secciones: `#sistemas`, `#servicios`, `#fotografia`, `#rumbo` y `#contacto`.
- Tarjetas de «Sistemas» (se abren solas en grande): `#` y el `id` de cada una en `src/datos/proyectos.ts`.

## Publicar

Cada push a `main` compila y publica solo (`.github/workflows/publicar.yml`). Para que
funcione, en GitHub: **Settings → Pages → Source → GitHub Actions** (una sola vez).
Si el presupuesto de peso no pasa, `npm run build` falla y no se publica nada.
