/* ============================================================
   FICHAS REVUELTAS («cuando no estoy con algo tecnológico…»)
   Las tarjetas están apiladas en desorden, como fichas sobre una mesa: cada una con su
   giro y su desplazamiento fijos (--rot, --dx, --dy, puestos en SobreMi.astro).
   Con un clic, un arrastre o la flecha ›, la de arriba sale volando hacia un lado y se va
   al fondo de la pila; con ‹ regresa la última. Solo se mueve transform.
   ============================================================ */

const POSE = (escala) => `translate(var(--dx),var(--dy)) rotate(var(--rot)) scale(${escala})`;
const fuera = (dir) => `translate(calc(var(--dx) + ${dir * 125}%), calc(var(--dy) - 6%)) rotate(calc(var(--rot) + ${dir * 24}deg)) scale(1)`;

export function iniciarFichas() {
  const mesa = document.getElementById('fichas');
  if (!mesa) return;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ms = (n) => (reducido ? 1 : n);
  let orden = [...mesa.querySelectorAll('.ficha')];   // orden[0] es la de arriba
  let ocupado = false;

  const pinta = () => orden.forEach((f, k) => {
    f.style.zIndex = String(orden.length - k);
    f.classList.toggle('arriba', k === 0);
  });
  pinta();

  // la de arriba sale hacia un lado y se acomoda al fondo
  function siguiente(dir = 1, desde) {
    if (ocupado) return;
    ocupado = true;
    const f = orden[0];
    const sale = f.animate([{ transform: desde || POSE(1) }, { transform: fuera(dir) }],
      { duration: ms(300), easing: 'cubic-bezier(.45,0,.7,.4)', fill: 'forwards' });
    sale.onfinish = () => {
      orden.push(orden.shift());
      f.style.transform = '';
      pinta();
      // regresa al fondo invisible y solo aparece ya detrás de la pila (antes se veía un
      // instante a un lado, al regresar)
      const vuelve = f.animate([
        { transform: fuera(dir), opacity: 0 },
        { transform: `translate(calc(var(--dx) + ${dir * 30}%), var(--dy)) rotate(var(--rot)) scale(.97)`, opacity: 0, offset: .45 },
        { transform: POSE(.97), opacity: 1 },
      ], { duration: ms(520), easing: 'cubic-bezier(.2,.75,.2,1)' });
      sale.cancel();
      vuelve.onfinish = () => { ocupado = false; };
    };
  }

  // la del fondo regresa arriba entrando desde la izquierda
  function anterior() {
    if (ocupado) return;
    ocupado = true;
    const f = orden.pop();
    orden.unshift(f);
    pinta();
    f.animate([{ transform: fuera(-1) }, { transform: POSE(1) }],
      { duration: ms(460), easing: 'cubic-bezier(.2,.75,.2,1)' }).onfinish = () => { ocupado = false; };
  }

  // con clic o flecha salen una a la izquierda y otra a la derecha; arrastrando, hacia donde se suelte
  let lado = 1;                                        // la primera sale a la izquierda
  const alterna = () => { lado = -lado; return lado; };
  document.getElementById('ficha-next')?.addEventListener('click', () => siguiente(alterna()));
  document.getElementById('ficha-prev')?.addEventListener('click', anterior);

  /* arrastre: la ficha de arriba sigue al dedo o al ratón; si se suelta lejos, sale hacia
     ese lado; si apenas se movió, cuenta como clic; si no, regresa a su lugar */
  let x0 = 0, dx = 0, arrastrando = null;
  mesa.addEventListener('pointerdown', (e) => {
    const f = e.target.closest('.ficha');
    if (!f || f !== orden[0] || ocupado) return;
    arrastrando = f; x0 = e.clientX; dx = 0;
    try { f.setPointerCapture(e.pointerId); } catch { /* sin captura, el arrastre sigue funcionando dentro de la mesa */ }
    f.style.transition = 'none';
  });
  mesa.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    dx = e.clientX - x0;
    arrastrando.style.transform = `translate(calc(var(--dx) + ${dx}px), var(--dy)) rotate(calc(var(--rot) + ${dx / 16}deg)) scale(1)`;
  });
  const soltar = () => {
    if (!arrastrando) return;
    const f = arrastrando;
    arrastrando = null;
    f.style.transition = '';
    if (Math.abs(dx) > 90) {
      const desde = f.style.transform;
      f.style.transform = '';
      siguiente(Math.sign(dx), desde);
    } else if (Math.abs(dx) < 6) {
      f.style.transform = '';
      siguiente(alterna());
    } else {
      f.style.transform = '';   // regresa a su pose con la transición de CSS
    }
  };
  mesa.addEventListener('pointerup', soltar);
  mesa.addEventListener('pointercancel', soltar);
}
