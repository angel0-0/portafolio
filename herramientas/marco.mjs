// Prepara una foto nueva para la galería con el mismo marco blanco que las demás: la reduce a
// 1600 px de lado largo, le pone 40 px de blanco por lado (queda en 1680) y la guarda en JPG
// en src/assets/fotos/. Después hay que agregar su línea en src/datos/fotos.ts.
//
// Uso:  node herramientas/marco.mjs <foto original> <nombre-en-el-sitio.jpg>
// Ej.:  node herramientas/marco.mjs ~/Descargas/IMG_1036.JPG cascos.jpg
import sharp from 'sharp';
import { basename } from 'node:path';

const MARCO = 40;            // px por lado, con el lado largo a 1680 (como casi todas las fotos)
const LADO = 1680 - MARCO * 2;

const [, , origen, nombre] = process.argv;
if (!origen || !nombre) {
  console.error('Uso: node herramientas/marco.mjs <foto original> <nombre-en-el-sitio.jpg>');
  process.exit(1);
}

const info = await sharp(origen)
  .rotate()                                                     // respeta la orientación de la cámara
  .resize(LADO, LADO, { fit: 'inside', withoutEnlargement: true })
  .extend({ top: MARCO, bottom: MARCO, left: MARCO, right: MARCO, background: '#ffffff' })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(`src/assets/fotos/${nombre}`);

console.log(`${basename(origen)} → src/assets/fotos/${nombre}  ${info.width}×${info.height}  ${Math.round(info.size / 1024)} KB`);
