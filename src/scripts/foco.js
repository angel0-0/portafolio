/* El foco del teclado se queda dentro de una ventana abierta (el visor de fotos y la carta de
   Sistemas): con Tab da la vuelta entre sus botones y ligas en vez de irse a la página de atrás. */
export function encierraFoco(ventana) {
  addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || ventana.hidden) return;
    const f = [...ventana.querySelectorAll('button,a[href],[tabindex="0"]')];
    if (!f.length) return;
    const n = f.indexOf(document.activeElement);
    const sigue = n < 0 ? 0 : (n + (e.shiftKey ? -1 : 1) + f.length) % f.length;
    e.preventDefault();
    f[sigue].focus();
  });
}
