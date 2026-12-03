/* ============================================================
   LA CARTA EN GRANDE (Sistemas)
   La tarjeta tocada sale de donde estaba, da una vuelta sobre sí misma como carta de
   baraja (cara y dorso) y se acomoda en grande. Se cierra con ✕, Esc o tocando fuera.
   La usan el carrusel (carrusel.js) y los renglones (renglones.js): abre(tarjeta, desde),
   donde «desde» es lo que se tocó (si no se da, la misma tarjeta).
   ============================================================ */

const EASE = 'cubic-bezier(.2,.75,.2,1)';

export function prepararCarta() {
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visor = document.getElementById('carta-visor');
  const carta = visor?.querySelector('.carta-grande');
  const cara = visor?.querySelector('.carta-cara');
  let origen = null, cierre = null;
  const desde = (de, a) => `translate(${de.left - a.left}px,${de.top - a.top}px) scale(${de.width / a.width},${de.height / a.height})`;

  function abre(c, de = c) {
    if (!visor) return;
    clearTimeout(cierre);
    origen = de;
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
      const ini = desde(de.getBoundingClientRect(), carta.getBoundingClientRect());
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
  return abre;
}
