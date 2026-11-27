/* ============================================================
   PÉTALOS DE ROSA
   Tres capas de profundidad que caen con CSS. Las de lejos y en medio van detrás del
   contenido; la de cerca, al frente. El JS solo trabaja cuando hay algo que responder:
   - al hacer scroll, la página «pasa» junto a los pétalos: al bajar dejan de caer y suben,
     al subir caen más rápido, estirados y desenfocados según la velocidad;
   - con ratón, los pétalos se apartan un poco del cursor.
   En cada cuadro solo se mueven posiciones (transform): nada se redibuja.
   Con «reducir movimiento» no se crea ninguno.
   ============================================================ */

const CAPAS = {
  // arrastre: qué tanto se mueven con el scroll (1 = como si estuvieran pegados a la página).
  // Los de cerca se arrastran más que la página y los de lejos casi nada: eso da la profundidad.
  //        cuántos (pc/cel) tamaño        opacidad      caída (s)   vaivén (px)  arrastre   plano
  lejos: { n: [9, 6], escala: [.35, .5], op: [.18, .3], dur: [26, 36], vaiven: [8, 14], arrastre: .25, frente: false },
  medio: { n: [6, 4], escala: [.8, 1.1], op: [.45, .7], dur: [15, 20], vaiven: [18, 30], arrastre: .6, frente: false },
  cerca: { n: [4, 2], escala: [2.6, 3.4], op: [.5, .7], dur: [8, 11], vaiven: [36, 56], arrastre: 1.3, frente: true },
};
const azar = ([a, b]) => a + Math.random() * (b - a);
const HOJA = '<span class="petalo-hoja"></span>';

export function iniciarPetalos(fondo, frente) {
  if (!fondo || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cel = innerWidth <= 760;
  const capas = [];
  const petalos = [];   // { el: .petalo-arrastre, arrastre, y: desplazamiento actual }

  for (const [nombre, c] of Object.entries(CAPAS)) {
    const capa = document.createElement('div');
    capa.className = 'petalos-capa';
    capa.dataset.capa = nombre;
    capas.push({ el: capa, arrastre: c.arrastre, estira: 1 });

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
      p.innerHTML = `<span class="petalo-arrastre"><span class="petalo-vaiven"><span class="petalo-esquiva">${HOJA}<span class="petalo-estela">${HOJA}</span></span></span></span>`;
      capa.append(p);
      petalos.push({ el: p.firstElementChild, arrastre: c.arrastre, y: 0 });
    }
    (c.frente && frente ? frente : fondo).append(capa);
  }
  const planos = [fondo, frente].filter(Boolean);

  // pestaña oculta: todo en pausa
  document.addEventListener('visibilitychange', () => planos.forEach((p) => p.classList.toggle('pausado', document.hidden)));

  /* ---------- el scroll arrastra los pétalos ----------
     Cada pétalo se desplaza v × arrastre por cada ms de scroll (al bajar, hacia arriba).
     El que sale por arriba salta abajo, y al revés, siempre fuera de la vista: así siguen
     entrando sin cortes. Solo corre mientras hay scroll y un instante después. */
  let ultimoY = scrollY, ultimoT = performance.now(), objetivo = 0, velocidad = 0;
  let corriendo = false, quieto = null, tCuadro = 0, veloz = false;

  const cuadro = (t) => {
    const dt = Math.min(50, t - (tCuadro || t));
    tCuadro = t;
    velocidad += (objetivo - velocidad) * .25;          // suaviza: ni arranca ni frena en seco
    if (Math.abs(velocidad) < .01 && objetivo === 0) velocidad = 0;

    const alto = innerHeight, vuelta = alto * 1.18;
    // primero se leen todas las posiciones y luego se escriben: un solo cálculo por cuadro
    const tops = petalos.map((p) => p.el.getBoundingClientRect().top);
    petalos.forEach((p, i) => {
      p.y -= velocidad * p.arrastre * dt;
      if (tops[i] < -80) p.y += vuelta;                  // salió por arriba: entra por abajo
      else if (tops[i] > alto + 80) p.y -= vuelta;       // salió por abajo: vuelve arriba
      p.el.style.transform = `translateY(${p.y.toFixed(1)}px)`;
    });

    // estela: se estiran a lo largo (más los de cerca) y cambian a su copia desenfocada
    const rapidez = Math.min(1, Math.abs(velocidad) / 2.5);   // 2.5 px/ms ya es estela completa
    for (const c of capas) {
      const e = Math.round((1 + rapidez * 1.8 * c.arrastre) * 10) / 10;
      if (e !== c.estira) { c.estira = e; c.el.style.setProperty('--estira', e); }
    }
    const ahora = rapidez > .25;
    if (ahora !== veloz) { veloz = ahora; planos.forEach((p) => p.classList.toggle('veloz', veloz)); }

    if (velocidad !== 0 || objetivo !== 0) requestAnimationFrame(cuadro);
    else { corriendo = false; tCuadro = 0; }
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
  const esquivas = planos.flatMap((p) => [...p.querySelectorAll('.petalo-esquiva')]).map((el) => ({ el, movido: false }));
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
