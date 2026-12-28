import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // Se queda en GitHub Pages, en la misma dirección de siempre: angel0-0.github.io/portafolio
  site: 'https://angel0-0.github.io',
  base: '/portafolio',
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  build: {
    // El CSS va dentro del HTML, como en el index.html de antes: una petición menos al abrir.
    inlineStylesheets: 'always',
  },
});
