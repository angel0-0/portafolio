/* ============================================================
   EL LEMA SE ESCRIBE EN VIVO
   Letra por letra, con pausas que varían como al teclear de verdad (más largas después de un
   espacio), y un error en la palabra más larga: se le va el dedo a la tecla de al lado,
   escribe una más, se da cuenta, borra y corrige («fall» → «fallsr» → «fallar»).
   El cursor va justo detrás de la última letra. El texto completo ya está en el HTML para
   lectores de pantalla y Google; sin JS, o con «reducir movimiento», se ve completo.
   ============================================================ */

// teclas vecinas en un teclado QWERTY, para equivocarse con algo creíble
const VECINAS = {
  a: 'sq', b: 'vn', c: 'xv', d: 'sf', e: 'wr', f: 'dg', g: 'fh', h: 'gj', i: 'uo', j: 'hk', k: 'jl',
  l: 'kñ', m: 'n', n: 'bm', o: 'ip', p: 'o', q: 'w', r: 'et', s: 'ad', t: 'ry', u: 'yi', v: 'cb',
  w: 'qe', x: 'zc', y: 'tu', z: 'x', ñ: 'l',
};
const azar = (a, b) => a + Math.random() * (b - a);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/* El guion de teclas: cada paso escribe una letra o borra una. El error va en la palabra más
   larga, como a dos tercios de ella: en vez de la letra que toca, la de al lado, luego la
   correcta siguiente; pausa, dos borrados y sigue bien. */
function guion(texto) {
  const pasos = [];
  const palabras = texto.split(' ');
  let larga = 0;
  palabras.forEach((p, i) => { if (p.length > palabras[larga].length) larga = i; });
  palabras.forEach((p, i) => {
    if (i > 0) pasos.push({ tecla: ' ' });
    const k = i === larga && p.length >= 4 ? Math.min(p.length - 2, Math.max(1, Math.round(p.length * .66))) : -1;
    for (let j = 0; j < p.length; j++) {
      const letra = p[j], vecina = VECINAS[letra.toLowerCase()];
      if (j === k && vecina && j + 1 < p.length) {
        pasos.push({ tecla: vecina[0] }, { tecla: p[j + 1] }, { pausa: azar(260, 380) }, { borra: 1 }, { borra: 1 });
      }
      pasos.push({ tecla: letra });
    }
  });
  return pasos;
}

export async function escribirLema() {
  const caja = document.querySelector('.h-escribe');
  if (!caja) return;
  const texto = caja.dataset.texto;
  const lema = caja.closest('.hero-tagline');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { caja.textContent = texto; lema.classList.add('escrito'); return; }

  caja.textContent = '';
  lema.classList.add('escribiendo');
  await espera(1050);                         // después de que entra el nombre
  let actual = '';
  for (const p of guion(texto)) {
    if (p.pausa) { await espera(p.pausa); continue; }
    if (p.borra) { actual = actual.slice(0, -1); caja.textContent = actual; await espera(azar(70, 110)); continue; }
    actual += p.tecla;
    caja.textContent = actual;
    // pausa de cada tecla: casi siempre rápida, a veces una duda; más larga después de espacio
    let ms = azar(45, 95);
    if (p.tecla === ' ') ms += azar(60, 140);
    if (Math.random() < .08) ms += azar(120, 260);
    await espera(ms);
  }
  lema.classList.remove('escribiendo');
  lema.classList.add('escrito');
}
