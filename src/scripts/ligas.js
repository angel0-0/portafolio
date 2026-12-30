/* ============================================================
   LINKS DIRECTOS
   La dirección del navegador sigue a la sección que se está viendo (…/portafolio/#fotografia),
   para copiarla o compartirla tal cual. Cada tarjeta de Sistemas tiene la suya (el «id» de
   proyectos.ts): se pone al abrirla en grande, y al entrar con ella se abre sola (carrusel.js).
   Se usa replaceState para no llenar el botón de «atrás».
   ============================================================ */
export const ponLiga = (id) => history.replaceState(history.state, '', id ? '#' + id : location.pathname + location.search);

/** El elemento al que apunta la dirección con la que se entró, si existe. */
export const destinoLiga = () => {
  try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return null; }
};

const GESTOS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

export function seguirSecciones() {
  let toco = false, espera = null;
  // hasta que la visita se mueve no se toca la dirección: así no se pierde la sección con la que
  // se entró. La espera junta los cambios de un desplazamiento largo en uno solo
  const alMoverse = () => {
    toco = true;
    document.documentElement.classList.add('suave');
    GESTOS.forEach((g) => removeEventListener(g, alMoverse, true));
    const obs = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (!document.getElementById('carta-visor')?.hidden) return;   // manda la tarjeta abierta
        ponLiga(e.target.id === 'sobre-mi' ? '' : e.target.id);
      }, 250);
    }), { rootMargin: '-45% 0px -55% 0px' });
    document.querySelectorAll('main > section[id]').forEach((s) => obs.observe(s));
  };
  GESTOS.forEach((g) => addEventListener(g, alMoverse, { capture: true, passive: true }));

  // al llegar las tipografías los textos cambian un poco de alto: se vuelve a cuadrar la sección
  const d = destinoLiga();
  if (d && !d.classList.contains('case')) document.fonts.ready.then(() => { if (!toco) d.scrollIntoView({ behavior: 'instant' }); });
}
