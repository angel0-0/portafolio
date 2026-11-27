import { textos, type Idioma } from '../datos/textos';

export type { Idioma };

/** Los textos del idioma pedido. */
export const t = (lang: Idioma) => textos[lang];

/** Ruta dentro del sitio, con la base de GitHub Pages (/portafolio). */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const ruta = (p = '') => `${BASE}/${p.replace(/^\//, '')}`;

/** Portada de cada idioma. */
export const portada = (lang: Idioma) => (lang === 'en' ? ruta('en/') : ruta(''));

/** El CV que se descarga sigue al idioma de la página. */
export const cv = (lang: Idioma) => ruta(`assets/cv/CV_Angel_Herrera_${lang === 'en' ? 'EN' : 'ES'}.pdf`);
