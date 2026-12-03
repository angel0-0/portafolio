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
| Menú, galería, carrusel, consola, luna, gatos y pétalos | `src/scripts/sitio.js` |
| CV que se descarga, imagen al compartir, gatos y luna | `public/assets/` |
| Topes de peso | `herramientas/presupuesto.mjs` |

Ningún componente tiene texto escrito dentro: todo vive en `src/datos/`.

Para agregar una foto: `node herramientas/marco.mjs <foto original> <nombre.jpg>` la deja en
`src/assets/fotos/` con el mismo marco blanco que las demás (40 px con el lado largo a 1680);
luego se agrega su línea en `src/datos/fotos.ts`. Al compilar, Astro saca la miniatura y la
foto del visor en WebP.

## Publicar

Cada push a `main` compila y publica solo (`.github/workflows/publicar.yml`). Para que
funcione, en GitHub: **Settings → Pages → Source → GitHub Actions** (una sola vez).
Si el presupuesto de peso no pasa, `npm run build` falla y no se publica nada.
