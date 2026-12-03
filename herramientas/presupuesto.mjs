// Portero de rendimiento (el mismo de Kuroi, ajustado a este sitio). Corre después de
// `astro build` y revienta la compilación si el sitio se pasa de lo que se prometió.
// Sin esto el peso crece de a poco, nadie lo nota, y un día la página tarda en un teléfono.
//
// Los topes están puestos sobre lo que el sitio mide hoy, con un poco de aire. Si hay que
// subir alguno, se sube aquí a propósito y queda escrito en el historial.
import { readdir, readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join, extname } from 'node:path';

const DIST = 'dist';
const BASE = '/portafolio';

const PRESUPUESTO = {
  // Hoy es solo el script de la página (menú, galería, carrusel, consola…), sin librerías.
  'JS de la portada (gzip)': 8 * 1024,
  // Lleva el CSS dentro, como el index.html de antes.
  'HTML de la portada (gzip)': 22 * 1024,
  // Las miniaturas de la galería sumadas (las versiones chicas para la galería). Subido de
  // 1000 a 1300 KB el 3 dic 2026, con las fotos nuevas, para dejar lugar a las que vienen.
  // Al abrir la página solo se piden las que caben en la zona visible.
  // Con los JPG de antes eran 1442 KB; en WebP, 841 KB.
  'Miniaturas (todas)': 1300 * 1024,
  // Una sola variante no debería pasar de esto. Si pasa, es que entró un original sin
  // encoger o un formato equivocado.
  // Hoy la más pesada es una foto completa del visor (pbocho, 280 KB; el JPG era de 359 KB).
  'La variante más pesada': 330 * 1024,
};

// Lo primero que se lee no puede depender de un script: si estos textos dejan de venir
// escritos en el HTML (en los dos idiomas), la compilación falla.
const DEBE_ESTAR = {
  'index.html': ['Angel', 'Herrera', 'el arte de fallar y no parar', 'Soy Angel.'],
  'en/index.html': ['Angel', 'Herrera', "I'm Angel", 'Portfolio'],
};

async function archivos(dir) {
  const salida = [];
  for (const entrada of await readdir(dir, { withFileTypes: true })) {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) salida.push(...(await archivos(ruta)));
    else salida.push(ruta);
  }
  return salida;
}

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const web = (f) => BASE + '/' + f.replace(/\\/g, '/').slice(DIST.length + 1);
const todos = await archivos(DIST);
const html = await readFile(join(DIST, 'index.html'), 'utf8');

// Lo que index.html pide de entrada (scripts y modulepreload). Lo diferido no aparece aquí.
const pedidos = new Set([...html.matchAll(/(?:src|href)="(\/portafolio\/_astro\/[^"]+)"/g)].map((m) => m[1]));
let js = 0;
for (const f of todos) {
  if (pedidos.has(web(f)) && extname(f) === '.js') js += gzipSync(await readFile(f)).length;
}

// Miniaturas: las de la lista de la galería (data-mini). Se piden conforme entran a la tira.
let mini = 0;
for (const m of html.matchAll(/data-mini src="(\/portafolio\/_astro\/[^"]+)"/g)) {
  mini += (await stat(join(DIST, m[1].slice(BASE.length + 1)))).size;
}

let mayor = 0, nombreMayor = '';
for (const f of todos) {
  if (!['.avif', '.webp', '.png', '.jpg', '.jpeg'].includes(extname(f).toLowerCase())) continue;
  if (!f.replace(/\\/g, '/').includes('/_astro/')) continue;   // solo lo que genera Astro
  const peso = (await stat(f)).size;
  if (peso > mayor) { mayor = peso; nombreMayor = web(f); }
}

const medidas = {
  'JS de la portada (gzip)': js,
  'HTML de la portada (gzip)': gzipSync(Buffer.from(html)).length,
  'Miniaturas (todas)': mini,
  'La variante más pesada': mayor,
};

console.log('\n  Presupuesto de la portada');
console.log('  ' + '─'.repeat(52));
let falla = false;
for (const [nombre, tope] of Object.entries(PRESUPUESTO)) {
  const valor = medidas[nombre];
  const ok = valor <= tope;
  if (!ok) falla = true;
  const cola = nombre === 'La variante más pesada' ? `  (${nombreMayor})` : '';
  console.log(`  ${ok ? '✓' : '✗'} ${nombre.padEnd(28)} ${kb(valor).padStart(9)} / ${kb(tope)}${cola}`);
}

for (const [pagina, frases] of Object.entries(DEBE_ESTAR)) {
  const texto = (await readFile(join(DIST, pagina), 'utf8'))
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/\s+/g, ' ');
  const faltan = frases.filter((f) => !texto.includes(f));
  if (faltan.length) { falla = true; console.log(`  ✗ ${('Texto en ' + pagina).padEnd(28)} falta: ${faltan.join(', ')}`); }
  else console.log(`  ✓ ${('Texto en ' + pagina).padEnd(28)} no espera a ningún script`);
}

const pesoTotal = (await Promise.all(todos.map(async (f) => (await stat(f)).size))).reduce((a, b) => a + b, 0);
console.log(`\n  dist/ completo: ${kb(pesoTotal)} en ${todos.length} archivos\n`);

if (falla) {
  console.error('  El sitio se pasó del presupuesto. Adelgázalo, o sube el tope en herramientas/presupuesto.mjs a sabiendas.\n');
  process.exit(1);
}
