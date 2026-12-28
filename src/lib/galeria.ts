import { getImage } from 'astro:assets';
import { fotos, type Categoria } from '../datos/fotos';

export type FotoGaleria = { cat: Categoria; alt: { es: string; en: string }; ancho: number; alto: number; mini: string; chica: string; full: string };

// Miniatura (lado mayor de 640 px), versión chica (280 px de alto, para las capas de atrás de
// la galería: decodificar y subir a la tarjeta de video una foto chica cuesta mucho menos) y
// foto completa, todas en WebP. Las genera Astro desde src/assets/fotos/ al compilar.
const originales = import.meta.glob<{ default: ImageMetadata }>('../assets/fotos/*.jpg', { eager: true });

export const fotosGaleria = (): Promise<FotoGaleria[]> =>
  Promise.all(fotos.map(async ({ archivo, cat, alt }) => {
    const src = originales[`../assets/fotos/${archivo}`].default;
    const escala = Math.min(1, 640 / Math.max(src.width, src.height));
    const ancho = Math.round(src.width * escala), alto = Math.round(src.height * escala);
    const mini = await getImage({ src, width: ancho, height: alto, format: 'webp', quality: 80 });
    const altoChica = Math.min(280, src.height), anchoChica = Math.round(src.width * altoChica / src.height);
    const chica = await getImage({ src, width: anchoChica, height: altoChica, format: 'webp', quality: 78 });
    const full = await getImage({ src, format: 'webp', quality: 82 });
    return { cat, alt, ancho, alto, mini: mini.src, chica: chica.src, full: full.src };
  }));
