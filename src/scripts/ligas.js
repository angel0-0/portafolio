/* ============================================================
   LINKS DIRECTOS
   Cada sección y cada tarjeta de Sistemas (el «id» de proyectos.ts) tienen su dirección
   (…/portafolio/#fotografia, …/portafolio/#erp). La del navegador solo cambia al elegir una
   sección en el menú: seguir a cada deslizada era trabajo de más.
   ============================================================ */

/** El elemento al que apunta la dirección con la que se entró, si existe. */
export const destinoLiga = () => {
  try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return null; }
};

const GESTOS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

export function cuadraLiga() {
  let toco = false;
  const alMoverse = () => {
    toco = true;
    document.documentElement.classList.add('suave');
    GESTOS.forEach((g) => removeEventListener(g, alMoverse, true));
  };
  GESTOS.forEach((g) => addEventListener(g, alMoverse, { capture: true, passive: true }));

  // al llegar las tipografías los textos cambian un poco de alto: se vuelve a cuadrar la sección
  const d = destinoLiga();
  if (d && !d.classList.contains('case')) document.fonts.ready.then(() => { if (!toco) d.scrollIntoView({ behavior: 'instant' }); });
}
