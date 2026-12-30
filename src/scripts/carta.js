/* ============================================================
   LA CARTA EN GRANDE (Sistemas)
   Al tocar una tarjeta, se comporta como carta de baraja, en tres tiempos y sin cambiar de
   medida hasta el final:
   1. se levanta de su lugar,
   2. da una vuelta completa hacia la derecha (se ve el dorso con 光 y regresa el frente),
   3. ya de frente, se va al centro de la pantalla y (en pc) se ensancha para que la
      información se lea mejor; en celular conserva su ancho.
   Al cerrar (✕, Esc o tocando fuera) regresa a su lugar y baja.
   La usa el carrusel (carrusel.js): abre(tarjeta, desde, vuelve), donde «desde» es lo que se
   tocó y «vuelve» a dónde regresa el foco al cerrar (si no se dan, la misma tarjeta).
   ============================================================ */
import { encierraFoco } from './foco.js';

const EASE = 'cubic-bezier(.2,.75,.2,1)';
const LEVANTA = 'translateY(-14px) scale(1.04)', QUIETA = 'translateY(0) scale(1)';
const caja = (r) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });

export function prepararCarta() {
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visor = document.getElementById('carta-visor');
  const carta = visor?.querySelector('.carta-grande');
  const cara = visor?.querySelector('.carta-cara');
  let origen = null, foco = null, inicio = null, descanso = null, vuelta = 0;
  if (visor) encierraFoco(visor);
  const detiene = () => carta.getAnimations().forEach((a) => a.cancel());

  // a dónde se abre: centrada en la pantalla, más ancha que la tarjeta y con la altura que
  // pida su contenido (hasta el 86 % de la pantalla; si no cabe, se desplaza por dentro)
  function destino(r) {
    const m = 16, libre = innerWidth - 2 * m;
    // en celular conserva su ancho: la tarjeta ya ocupa casi toda la pantalla
    const w = innerWidth <= 760 ? Math.min(r.width, libre) : Math.min(libre, 640, Math.max(r.width * 1.75, Math.min(540, libre)));
    Object.assign(carta.style, { width: w + 'px', height: 'auto' });
    const h = Math.min(carta.offsetHeight, innerHeight * .86);
    return { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2, width: w, height: h };
  }

  async function abre(c, de = c, vuelve = de) {
    if (!visor) return;
    clearTimeout(descanso);
    detiene();
    if (origen) origen.style.visibility = '';
    const n = ++vuelta;
    origen = de; foco = vuelve;
    const k = c.cloneNode(true);
    k.classList.remove('rev', 'vis');
    k.removeAttribute('aria-hidden');
    k.removeAttribute('tabindex');
    k.removeAttribute('id');
    k.querySelectorAll('a,button').forEach((el) => el.removeAttribute('tabindex'));
    cara.replaceChildren(k);
    visor.setAttribute('aria-label', k.querySelector('h3')?.textContent || '');
    visor.hidden = false;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('en-carta');      // pétalos y estrellas en pausa: competían con la animación
    const r = de.getBoundingClientRect();
    inicio = { left: r.left, top: r.top, width: r.width, height: r.height };
    const fin = destino(inicio);
    if (carta.offsetHeight > fin.height) k.tabIndex = 0;   // no cabe completa: con teclado se puede recorrer
    Object.assign(carta.style, caja(reducido ? fin : inicio));
    de.style.visibility = 'hidden';               // la carta sale de su lugar en el carrusel
    requestAnimationFrame(() => visor.classList.add('abierto'));
    document.getElementById('carta-cerrar')?.focus({ preventScroll: true });
    if (reducido) return;
    try {
      // 1. se levanta
      await carta.animate([{ transform: `perspective(1100px) ${QUIETA}` }, { transform: `perspective(1100px) ${LEVANTA}` }],
        { duration: 240, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }).finished;
      if (n !== vuelta) return;
      // 2. una vuelta completa a la derecha, con la misma medida
      await carta.animate([
        { transform: `perspective(1100px) ${LEVANTA} rotateY(0deg)` },
        { transform: `perspective(1100px) ${LEVANTA} rotateY(360deg)` },
      ], { duration: 780, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' }).finished;
      if (n !== vuelta) return;
      // 3. de frente: se va al centro, se ensancha y se asienta
      await carta.animate([
        { ...caja(inicio), transform: `perspective(1100px) ${LEVANTA}` },
        { ...caja(fin), transform: `perspective(1100px) ${QUIETA}` },
      ], { duration: 440, easing: EASE, fill: 'forwards' }).finished;
      if (n !== vuelta) return;
      Object.assign(carta.style, caja(fin));
      detiene();
    } catch { /* se cerró a medio camino */ }
  }

  async function cierra() {
    if (!visor || visor.hidden || !visor.classList.contains('abierto')) return;
    const n = ++vuelta;
    visor.classList.remove('abierto');
    document.body.style.overflow = '';
    const de = origen;
    if (!reducido && inicio) {
      // regresa a su lugar y baja
      const r = carta.getBoundingClientRect();
      detiene();
      Object.assign(carta.style, caja(r));
      try {
        await carta.animate([{ ...caja(r) }, { ...caja(inicio) }], { duration: 340, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished;
      } catch { return; }
      if (n !== vuelta) return;
    }
    visor.hidden = true;
    // el fondo se vuelve a mover cuando la tarjeta ya aterrizó: arrancar a la vez trababa el final
    descanso = setTimeout(() => document.body.classList.remove('en-carta'), 350);
    detiene();
    if (de) de.style.visibility = '';
    foco?.focus({ preventScroll: true });
    origen = null;
  }
  document.getElementById('carta-cerrar')?.addEventListener('click', cierra);
  visor?.addEventListener('click', (e) => { if (e.target === visor) cierra(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
  return abre;
}
