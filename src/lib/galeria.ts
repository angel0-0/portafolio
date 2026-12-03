import { getImage } from 'astro:assets';
import { fotos, type Categoria } from '../datos/fotos';

export type FotoGaleria = { cat: Categoria; ancho: number; alto: number; mini: string; full: string };

// Miniatura (lado mayor de 640 px) y foto completa, las dos en WebP. Las genera Astro
// desde los originales de src/assets/fotos/ al compilar. La usan la galería y las propuestas.
const originales = import.meta.glob<{ default: ImageMetadata }>('../assets/fotos/*.jpg', { eager: true });

export const fotosGaleria = (): Promise<FotoGaleria[]> =>
  Promise.all(fotos.map(async ({ archivo, cat }) => {
    const src = originales[`../assets/fotos/${archivo}`].default;
    const escala = Math.min(1, 640 / Math.max(src.width, src.height));
    const ancho = Math.round(src.width * escala), alto = Math.round(src.height * escala);
    const mini = await getImage({ src, width: ancho, height: alto, format: 'webp', quality: 80 });
    const full = await getImage({ src, format: 'webp', quality: 82 });
    return { cat, ancho, alto, mini: mini.src, full: full.src };
  }));
