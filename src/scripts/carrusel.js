/* ============================================================
   CARRUSEL DE SISTEMAS
   - Infinito a los dos lados: copias de las tarjetas antes y después, y un salto invisible
     cuando se llega a una copia. Ocupa todo el ancho de la pantalla, así que se ven tarjetas
     a la izquierda y a la derecha, que se funden con el fondo.
   - Se desliza con el dedo, con el touchpad, con las flechas y arrastrando con el ratón.
   - Al tocar una tarjeta, da una vuelta sobre sí misma como carta de baraja y se abre en
     grande (src/scripts/carta.js).
   ============================================================ */

import { prepararCarta } from './carta.js';
import { destinoLiga } from './ligas.js';

export function iniciarCarrusel() {
  const cg = document.getElementById('case-grid');
  if (!cg) return;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GAP = 18;
  const originales = [...cg.children];
  const N = originales.length;
  const copias = () => originales.map((c) => {
    const k = c.cloneNode(true);
    k.classList.remove('vis');
    k.setAttribute('aria-hidden', 'true');
    k.removeAttribute('tabindex');
    k.removeAttribute('id');
    k.querySelectorAll('a,button').forEach((el) => { el.tabIndex = -1; });
    return k;
  });
  // con teclado: Tab llega a cada tarjeta y Enter la abre (las copias no cuentan)
  originales.forEach((c) => { c.tabIndex = 0; });
  copias().reverse().forEach((k) => cg.prepend(k));
  copias().forEach((k) => cg.append(k));
  // el carrusel aparece completo de una vez (antes cada tarjeta aparecía por su cuenta y la
  // segunda, asomada a medias en celular, parpadeaba al entrar); la cifra de todas sale junta
  const muestra = () => cg.querySelectorAll('.case').forEach((c) => c.classList.add('vis'));
  if (cg.classList.contains('vis')) muestra();
  else new IntersectionObserver(([e], obs) => { if (e.isIntersecting) { obs.disconnect(); muestra(); } }, { threshold: .12 }).observe(cg);

  const paso = () => (cg.children[0].getBoundingClientRect().width || 300) + GAP;
  const bloque = () => paso() * N;
  requestAnimationFrame(() => { cg.scrollLeft = bloque(); });

  let espera = null, arrastrando = false;
  // El salto usa un margen de media tarjeta: en celular el ancho de tarjeta sale con decimales
  // (78vw) y el imán la deja medio píxel antes o después del borde exacto; sin margen, el salto
  // y el imán se regresaban uno al otro cada 90 ms y la tarjeta se quedaba temblando.
  const normaliza = () => {
    if (arrastrando) return;
    const b = bloque(), m = paso() / 2, sl = cg.scrollLeft;
    if (sl < b - m) cg.scrollLeft = sl + b;
    else if (sl >= 2 * b - m) cg.scrollLeft = sl - b;
  };
  const programa = () => { clearTimeout(espera); espera = setTimeout(normaliza, 90); };
  cg.addEventListener('scroll', programa, { passive: true });
  document.getElementById('case-prev')?.addEventListener('click', () => cg.scrollBy({ left: -paso(), behavior: reducido ? 'auto' : 'smooth' }));
  document.getElementById('case-next')?.addEventListener('click', () => cg.scrollBy({ left: paso(), behavior: reducido ? 'auto' : 'smooth' }));

  /* ---------- arrastrar con el ratón (en táctil el navegador ya lo hace solo) ---------- */
  // El puntero se «captura» hasta que de verdad se arrastra: con la captura puesta desde el
  // inicio, Firefox y Chrome mandan el clic al carrusel y no a la tarjeta, y no abría.
  let x0 = 0, sl0 = 0, movio = 0, pid = null, tocada = null;
  cg.addEventListener('pointerdown', (e) => {
    movio = 0; tocada = e.target.closest('.case');
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    arrastrando = true; pid = e.pointerId;
    x0 = e.clientX; sl0 = cg.scrollLeft;
  });
  cg.addEventListener('pointermove', (e) => {
    if (!arrastrando || e.pointerId !== pid) return;
    const dx = e.clientX - x0;
    movio = Math.max(movio, Math.abs(dx));
    if (movio < 6) return;                       // todavía es un clic
    if (!cg.classList.contains('arrastrando')) {
      cg.classList.add('arrastrando');          // sin imán mientras se arrastra
      try { cg.setPointerCapture(pid); } catch {}
    }
    cg.scrollLeft = sl0 - dx;
  });
  const suelta = () => {
    if (!arrastrando) return;
    arrastrando = false;
    cg.classList.remove('arrastrando');        // el imán vuelve y acomoda la tarjeta más cercana
    programa();
  };
  cg.addEventListener('pointerup', suelta);
  cg.addEventListener('pointercancel', suelta);
  // un arrastre no cuenta como clic; un clic en una tarjeta la abre (las ligas siguen siendo ligas)
  cg.addEventListener('click', (e) => {
    if (movio > 6) { movio = 0; e.preventDefault(); e.stopPropagation(); return; }
    if (e.target.closest('a')) return;
    const c = e.target.closest('.case') || tocada;
    tocada = null;
    if (c) abre(c, c, originales[[...cg.children].indexOf(c) % N]);
  }, true);
  cg.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && originales.includes(e.target)) abre(e.target);
  });

  const abre = prepararCarta();

  /* ---------- link directo a una tarjeta: la centra y la abre ---------- */
  const porLiga = () => {
    const c = destinoLiga();
    if (!originales.includes(c)) return;
    cg.scrollIntoView({ block: 'center', behavior: 'instant' });
    cg.scrollTo({ left: bloque() + originales.indexOf(c) * paso(), behavior: 'instant' });
    // un respiro para que el carrusel aparezca y se vea de dónde sale la carta; y se abre cuando el
    // navegador queda libre, para que la vuelta no compita con la carga de la página
    const libre = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 200));
    setTimeout(() => libre(() => abre(c)), reducido ? 0 : 500);
  };
  addEventListener('hashchange', porLiga);
  // con las tipografías puestas, para que nada se mueva después (y sin esperarlas de más)
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => requestAnimationFrame(porLiga));
}
