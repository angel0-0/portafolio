/* ============================================================
   PÉTALOS DE ROSA
   Tres capas de profundidad que caen con CSS (no cuesta nada al navegador mientras nadie se
   mueve). El JS solo trabaja cuando hay algo que responder:
   - al hacer scroll, la página «pasa» junto a los pétalos: al bajar dejan de caer y suben,
     al subir caen más rápido, estirados y desenfocados según la velocidad;
   - con ratón, los pétalos se apartan un poco del cursor.
   Con «reducir movimiento» no se crea ninguno.
   ============================================================ */

const CAPAS = {
  // arrastre: qué tanto se mueven con el scroll (1 = como si estuvieran pegados a la página).
  // Los de cerca se arrastran más que los de lejos: eso da la profundidad.
  //        cuántos (pc / cel)  tamaño        opacidad      caída (s)   vaivén (px)  arrastre
  lejos: { n: [8, 5], escala: [.45, .65], op: [.22, .38], dur: [22, 30], vaiven: [10, 18], arrastre: .3 },
  medio: { n: [6, 4], escala: [.85, 1.15], op: [.45, .7], dur: [14, 19], vaiven: [18, 30], arrastre: .6 },
  cerca: { n: [3, 2], escala: [1.6, 2.2], op: [.5, .75], dur: [9, 13], vaiven: [30, 46], arrastre: 1 },
};
const azar = ([a, b]) => a + Math.random() * (b - a);

export function iniciarPetalos(contenedor) {
  if (!contenedor || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cel = innerWidth <= 760;
  const capas = [];
  const caidas = [];   // { anim, dur (ms), arrastre } de cada pétalo
  const giros = [];    // animaciones del giro y el brillo

  for (const [nombre, c] of Object.entries(CAPAS)) {
    const capa = document.createElement('div');
    capa.className = 'petalos-capa';
    capa.dataset.capa = nombre;
    capas.push({ el: capa, arrastre: c.arrastre });

    for (let i = 0; i < c.n[cel ? 1 : 0]; i++) {
      const p = document.createElement('span');
      p.className = 'petal';
      const dur = azar(c.dur);
      // eje de giro inclinado al azar: cada pétalo se voltea distinto
      const ang = Math.random() * Math.PI * 2;
      p.style.cssText = [
        `--x:${Math.random() * 100}%`,
        `--dur:${dur}s`,
        `--delay:${-Math.random() * dur}s`,
        `--vaiven:${azar(c.vaiven)}px`,
        `--vaiven-dur:${azar([3.5, 6.5])}s`,
        `--giro-dur:${azar([2.8, 5.5])}s`,
        `--escala:${azar(c.escala)}`,
        `--op:${azar(c.op)}`,
        `--ex:${Math.cos(ang).toFixed(2)}`,
        `--ey:${Math.sin(ang).toFixed(2)}`,
      ].join(';');
      p.innerHTML = '<span class="petalo-vaiven"><span class="petalo-esquiva"><span class="petalo-hoja"></span></span></span>';
      capa.append(p);
    }
    contenedor.append(capa);
  }
  // las animaciones CSS ya creadas, para cambiarles la velocidad con el scroll
  for (const p of contenedor.querySelectorAll('.petal')) {
    const capa = capas.find((c) => c.el.contains(p));
    for (const a of p.getAnimations({ subtree: true })) {
      if (a.animationName === 'fall') {
        const dur = parseFloat(p.style.getPropertyValue('--dur')) * 1000;
        // Al correr hacia atrás, una animación que llega a su inicio se da por terminada y el
        // pétalo se congela. Se adelanta mil vueltas completas: se ve igual y nunca llega.
        a.currentTime = (a.currentTime ?? 0) + dur * 1000;
        caidas.push({ anim: a, dur, arrastre: capa.arrastre });
      }
      else if (a.animationName === 'giro' || a.animationName === 'brillo') giros.push(a);
    }
  }

  // pestaña oculta: todo en pausa
  document.addEventListener('visibilitychange', () => contenedor.classList.toggle('pausado', document.hidden));

  /* ---------- el scroll arrastra los pétalos ----------
     Cada pétalo recorre 118vh en lo que dura su caída. Al hacer scroll a v px/ms, su
     velocidad en pantalla pasa a ser la suya menos v × arrastre; eso se logra cambiando la
     velocidad de su animación (playbackRate), que puede ser negativa: entonces sube. Como
     la animación es infinita, el pétalo que sale por arriba vuelve a entrar por abajo.
     El cálculo solo corre mientras hay scroll y unos instantes después, hasta asentarse. */
  let ultimoY = scrollY, ultimoT = performance.now(), objetivo = 0, velocidad = 0, corriendo = false, quieto = null;
  const recorrido = () => innerHeight * 1.18;

  const cuadro = () => {
    velocidad += (objetivo - velocidad) * .22;          // suaviza: ni arranca ni frena en seco
    if (Math.abs(velocidad) < .004 && objetivo === 0) velocidad = 0;
    const r = recorrido();
    for (const c of caidas) {
      c.anim.playbackRate = Math.max(-30, Math.min(30, 1 - velocidad * c.arrastre * c.dur / r));
    }
    // giran más rápido en el remolino
    const giro = 1 + Math.min(4, Math.abs(velocidad) * 1.5);
    for (const g of giros) g.playbackRate = giro;
    // estela: se estiran a lo largo y se desenfocan, más los de cerca
    const rapidez = Math.min(1, Math.abs(velocidad) / 3);   // 3 px/ms ya es estela completa
    for (const c of capas) {
      c.el.style.setProperty('--estira', (1 + rapidez * 2.2 * c.arrastre).toFixed(2));
      c.el.style.setProperty('--desenfoque', (rapidez * 3 * c.arrastre).toFixed(2) + 'px');
    }
    contenedor.classList.toggle('veloz', rapidez > .05);
    if (velocidad !== 0 || objetivo !== 0) requestAnimationFrame(cuadro);
    else corriendo = false;
  };

  addEventListener('scroll', () => {
    const t = performance.now();
    const v = (scrollY - ultimoY) / Math.max(8, t - ultimoT);   // px por ms; + al bajar
    ultimoY = scrollY; ultimoT = t;
    objetivo = Math.max(-6, Math.min(6, v));
    if (!corriendo) { corriendo = true; requestAnimationFrame(cuadro); }
    clearTimeout(quieto);
    quieto = setTimeout(() => { objetivo = 0; }, 90);         // al soltar, vuelven a caer solos
  }, { passive: true });

  /* ---------- se apartan del cursor ----------
     Solo con ratón, y solo mientras se mueve. Cada pétalo a menos de RADIO px se aleja
     del puntero; los demás regresan a su lugar. */
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const RADIO = 120, MAX = 42;
  const esquivas = [...contenedor.querySelectorAll('.petalo-esquiva')].map((el) => ({ el, movido: false }));
  let mx = 0, my = 0, esperando = false;
  addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (esperando) return;
    esperando = true;
    requestAnimationFrame(() => {
      esperando = false;
      for (const s of esquivas) {
        // se mide la caja de afuera: no incluye el desvío, así no rebota al apartarse
        const r = s.el.parentElement.getBoundingClientRect();
        const dx = r.left + r.width / 2 - mx, dy = r.top + r.height / 2 - my;
        const d = Math.hypot(dx, dy);
        if (d < RADIO && d > 0) {
          const f = (1 - d / RADIO) * MAX;
          s.el.style.transform = `translate(${(dx / d) * f}px, ${(dy / d) * f}px)`;
          s.movido = true;
        } else if (s.movido) {
          s.el.style.transform = '';
          s.movido = false;
        }
      }
    });
  }, { passive: true });
}
