/* Propuestas de galería horizontal (src/pages/propuestas/galeria.astro).
   Un «mando» común lleva la posición y la velocidad con inercia; cada propuesta solo dibuja.
   La rueda vertical nunca se detiene: solo se toma la rueda horizontal (touchpad) o Shift +
   rueda. En táctil, el gesto vertical es del navegador (touch-action: pan-y). */

const REDUCIDO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FRICCION = .94;

// escalón de desenfoque según la velocidad (px por cuadro)
const nivel = (v) => { const a = Math.abs(v); return a < 7 ? '0' : a < 15 ? '1' : a < 28 ? '2' : '3'; };

function mando(escena, dibuja) {
  let pos = 0, vel = 0, arrastrando = false, ultX = 0, corriendo = false;
  const cuadro = () => {
    if (!arrastrando) {
      pos += vel;
      vel = REDUCIDO ? 0 : vel * FRICCION;
      if (Math.abs(vel) < .05) vel = 0;
    }
    escena.dataset.vel = REDUCIDO ? '0' : nivel(vel);
    dibuja(pos, vel);
    if (vel !== 0 || arrastrando) requestAnimationFrame(cuadro);
    else { corriendo = false; escena.dataset.vel = '0'; dibuja(pos, 0); }
  };
  const arranca = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(cuadro); } };

  escena.addEventListener('wheel', (e) => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx) return;                 // rueda vertical: la página sigue bajando
    e.preventDefault();
    vel += dx * .09;
    arranca();
  }, { passive: false });

  escena.addEventListener('pointerdown', (e) => {
    arrastrando = true; ultX = e.clientX; vel = 0;
    try { escena.setPointerCapture(e.pointerId); } catch {}
    arranca();
  });
  escena.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    const dx = e.clientX - ultX;
    ultX = e.clientX;
    pos -= dx;
    vel = vel * .5 - dx * .5;        // la velocidad con que se suelta
  });
  const soltar = () => { arrastrando = false; arranca(); };
  escena.addEventListener('pointerup', soltar);
  escena.addEventListener('pointercancel', soltar);

  dibuja(0, 0);
  return { empuja: (v) => { vel += v; arranca(); } };
}

/* ---------- A · tambor: un cilindro de tres filas ---------- */
const tambor = document.getElementById('tambor');
if (tambor) {
  const cil = tambor.querySelector('.cilindro');
  const cuadros = [...cil.children];
  const porFila = Math.ceil(cuadros.length / 3);
  const r = (porFila * 240) / (2 * Math.PI);           // radio para que no se encimen
  cuadros.forEach((c) => {
    const ang = c.style.getPropertyValue('--ang'), fila = Number(c.style.getPropertyValue('--fila'));
    c.style.transform = `rotateY(${ang}) translateZ(${r}px) translateY(${fila * 172}px)`;
  });
  const m = mando(tambor, (pos) => {
    cil.style.transform = `translateZ(${-r}px) rotateY(${(-pos * .11).toFixed(2)}deg)`;
  });
  document.querySelectorAll('[data-mueve="tambor"]').forEach((b) => b.addEventListener('click', () => m.empuja(Number(b.dataset.dir) * 22)));
}

/* ---------- B · cuadros flotantes: una tira sin fin con profundidad ---------- */
const flot = document.getElementById('flotantes');
if (flot) {
  const pista = flot.querySelector('.pista');
  const cuadros = [...pista.children].map((el) => ({
    el,
    w: parseFloat(el.style.getPropertyValue('--w')),
    y: parseFloat(el.style.getPropertyValue('--y')),
    prof: parseFloat(el.style.getPropertyValue('--prof')),
  }));
  // cada cuadro en su lugar de la tira, con aire entre uno y otro
  let x = 0;
  for (const c of cuadros) { c.x = x; x += c.w * .42 + 12; }   // juntos: se enciman por profundidad
  const largo = x;                                     // el largo de la tira antes de repetirse
  const m = mando(flot, (pos, vel) => {
    const margen = 400;
    for (const c of cuadros) {
      let cx = (c.x - pos * c.prof) % largo;
      if (cx < -margen) cx += largo;
      if (cx > largo - margen) cx -= largo;
      c.el.style.transform = `translate(${cx.toFixed(1)}px, ${c.y}px)`;
    }
    const incl = Math.max(-10, Math.min(10, -vel * .35));
    pista.style.transform = incl ? `skewX(${incl.toFixed(1)}deg)` : '';
  });
  document.querySelectorAll('[data-mueve="flotantes"]').forEach((b) => b.addEventListener('click', () => m.empuja(Number(b.dataset.dir) * 26)));
}
