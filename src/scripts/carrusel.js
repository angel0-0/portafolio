/* ============================================================
   CARRUSEL DE SISTEMAS
   - Infinito a los dos lados: copias de las tarjetas antes y después, y un salto invisible
     cuando se llega a una copia. Ocupa todo el ancho de la pantalla, así que se ven tarjetas
     a la izquierda y a la derecha, que se funden con el fondo.
   - Se desliza con el dedo, con el touchpad, con las flechas y arrastrando con el ratón.
   - Al tocar una tarjeta, da una vuelta sobre sí misma como carta de baraja y se abre en
     grande. Se cierra con ✕, Esc o tocando fuera.
   ============================================================ */

const EASE = 'cubic-bezier(.2,.75,.2,1)';

export function iniciarCarrusel() {
  const cg = document.getElementById('case-grid');
  if (!cg) return;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GAP = 18;
  const originales = [...cg.children];
  const N = originales.length;
  const copias = () => originales.map((c) => {
    const k = c.cloneNode(true);
    k.classList.remove('rev', 'vis');
    k.setAttribute('aria-hidden', 'true');
    k.querySelectorAll('a,button').forEach((el) => { el.tabIndex = -1; });
    return k;
  });
  copias().reverse().forEach((k) => cg.prepend(k));
  copias().forEach((k) => cg.append(k));

  const paso = () => (cg.children[0].getBoundingClientRect().width || 300) + GAP;
  const bloque = () => paso() * N;
  requestAnimationFrame(() => { cg.scrollLeft = bloque(); });

  let espera = null, arrastrando = false;
  const normaliza = () => {
    if (arrastrando) return;
    const b = bloque(), sl = cg.scrollLeft;
    if (sl < b) cg.scrollLeft = sl + b;
    else if (sl >= 2 * b) cg.scrollLeft = sl - b;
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
    if (c) abre(c);
  }, true);

  /* ---------- la carta en grande ---------- */
  const visor = document.getElementById('carta-visor');
  const carta = visor?.querySelector('.carta-grande');
  const cara = visor?.querySelector('.carta-cara');
  let origen = null, cierre = null;
  const desde = (de, a) => `translate(${de.left - a.left}px,${de.top - a.top}px) scale(${de.width / a.width},${de.height / a.height})`;

  function abre(c) {
    if (!visor) return;
    clearTimeout(cierre);
    origen = c;
    const k = c.cloneNode(true);
    k.classList.remove('rev', 'vis');
    k.removeAttribute('aria-hidden');
    k.querySelectorAll('a,button').forEach((el) => el.removeAttribute('tabindex'));
    cara.replaceChildren(k);
    visor.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => visor.classList.add('abierto'));
    if (!reducido) {
      // sale de donde estaba la tarjeta, da una vuelta completa y se acomoda en grande
      const ini = desde(c.getBoundingClientRect(), carta.getBoundingClientRect());
      carta.animate([
        { transform: `${ini} rotateY(0deg)` },
        { transform: 'translate(0,0) scale(.82) rotateY(180deg)', offset: .5 },
        { transform: 'translate(0,0) scale(1) rotateY(360deg)' },
      ], { duration: 820, easing: EASE });
    }
    document.getElementById('carta-cerrar')?.focus();
  }
  function cierra() {
    if (!visor || visor.hidden || !visor.classList.contains('abierto')) return;
    visor.classList.remove('abierto');
    document.body.style.overflow = '';
    if (!reducido) carta.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.9)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    cierre = setTimeout(() => {
      visor.hidden = true;
      carta.getAnimations().forEach((a) => a.cancel());
      origen?.focus?.({ preventScroll: true });
    }, reducido ? 0 : 280);
  }
  document.getElementById('carta-cerrar')?.addEventListener('click', cierra);
  visor?.addEventListener('click', (e) => { if (e.target === visor) cierra(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
}
