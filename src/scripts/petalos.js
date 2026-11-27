/* ============================================================
   PÉTALOS DE ROSA
   Tres capas de profundidad que caen con CSS (no cuesta nada al navegador mientras nadie se
   mueve). El JS solo trabaja cuando hay algo que responder:
   - al hacer scroll rápido, una ráfaga empuja las capas (más a las de cerca) y vuelven solas;
   - con ratón, los pétalos se apartan un poco del cursor.
   Con «reducir movimiento» no se crea ninguno.
   ============================================================ */

const CAPAS = {
  //        cuántos (pc / cel)  tamaño        opacidad      caída (s)   vaivén (px)  ráfaga
  lejos: { n: [8, 5], escala: [.45, .65], op: [.22, .38], dur: [22, 30], vaiven: [10, 18], fuerza: .35 },
  medio: { n: [6, 4], escala: [.85, 1.15], op: [.45, .7], dur: [14, 19], vaiven: [18, 30], fuerza: .7 },
  cerca: { n: [3, 2], escala: [1.6, 2.2], op: [.5, .75], dur: [9, 13], vaiven: [30, 46], fuerza: 1.2 },
};
const azar = ([a, b]) => a + Math.random() * (b - a);

export function iniciarPetalos(contenedor) {
  if (!contenedor || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cel = innerWidth <= 760;
  const rafagas = [];

  for (const [nombre, c] of Object.entries(CAPAS)) {
    const capa = document.createElement('div');
    capa.className = 'petalos-capa';
    capa.dataset.capa = nombre;
    const rafaga = document.createElement('div');
    rafaga.className = 'petalos-rafaga';
    capa.append(rafaga);
    rafagas.push({ el: rafaga, fuerza: c.fuerza });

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
      rafaga.append(p);
    }
    contenedor.append(capa);
  }

  // pestaña oculta: todo en pausa
  document.addEventListener('visibilitychange', () => contenedor.classList.toggle('pausado', document.hidden));

  /* ---------- ráfaga al hacer scroll ----------
     Solo corre mientras hay scroll. Mide la velocidad, empuja las capas hacia arriba (se
     quedan atrás de la página) y de lado, y al soltar las deja volver con su transición. */
  let ultimoY = scrollY, ultimoT = performance.now(), pendiente = false, soltar = null, velocidad = 0;
  addEventListener('scroll', () => {
    const t = performance.now();
    const v = (scrollY - ultimoY) / Math.max(16, t - ultimoT);   // px por ms
    ultimoY = scrollY; ultimoT = t;
    velocidad = velocidad * .5 + v * .5;
    if (!pendiente) {
      pendiente = true;
      requestAnimationFrame(() => {
        pendiente = false;
        const empuje = Math.max(-1, Math.min(1, velocidad / 3));   // 3 px/ms ya es ráfaga completa
        for (const r of rafagas) {
          r.el.style.transform = `translate(${Math.abs(empuje) * 46 * r.fuerza}px, ${-empuje * 60 * r.fuerza}px)`;
        }
      });
    }
    clearTimeout(soltar);
    soltar = setTimeout(() => {
      velocidad = 0;
      for (const r of rafagas) r.el.style.transform = '';
    }, 140);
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
