/* ============================================================
   GALERÍA FLOTANTE (sección Fotografía)
   Tres capas de cuadros que se recorren de lado: arrastrando, con el touchpad, con
   Shift + rueda o con las flechas. La rueda vertical nunca se detiene: la página sigue.
   - A cada lado los cuadros giran y se alejan (curvatura) y hay un desenfoque fijo.
   - Cuando un cuadro sale por un lado entra por el otro con la siguiente foto de la fila:
     nunca queda vacío y, capa por capa, van pasando todas.
   - Solo al arrastrar o aventar rápido: los cuadros se estiran e inclinan hacia donde van y
     aparecen líneas de velocidad. Despacio o normal, nada. Todo con transform y opacity: el
     desenfoque que hubo antes trababa la galería. Con «reducir movimiento», sin inercia ni efectos.
   - Clic o toque en una foto: el visor, con flechas, teclado y deslizar.
   Las fotos salen de la lista #fotos-lista (que sin JS es una cuadrícula simple).
   ============================================================ */

const CAPAS = [
  // prof: cuánto se mueve con el arrastre (las de atrás, menos); alto: alto de la foto (pc / cel)
  // chica: usa la versión de 280 px de alto (las de atrás y en medio nunca se ven más grandes)
  { clase: 'lejos', n: [7, 5], prof: .55, alto: [128, 100], op: .7, z: 1, chica: true },
  { clase: 'medio', n: [7, 4], prof: .8, alto: [182, 140], op: .9, z: 2, chica: true },
  { clase: 'cerca', n: [6, 4], prof: 1.1, alto: [240, 185], op: 1, z: 3, chica: false },
];
// alturas de cada cuadro dentro de su capa (fijas, para que no cambien en cada visita)
const ALTURAS = [-.34, .22, -.08, .36, -.26, .1, -.4, .3, 0, -.18];
const FRICCION = .94;
const EASE = 'cubic-bezier(.2,.75,.2,1)';
const TOPE = 55;                 // px por cuadro: más rápido no se ve mejor y cambia muchas fotos de golpe
const RAPIDO = 16;               // desde aquí empieza el efecto de velocidad
// cuánto efecto de velocidad: 0 hasta RAPIDO, 1 a partir de 40 px por cuadro
const fuerza = (v) => Math.max(0, Math.min(1, (Math.abs(v) - RAPIDO) / 24));

export function iniciarGaleria() {
  const tira = document.getElementById('tira');
  const items = [...document.querySelectorAll('#fotos-lista li')];
  if (!tira || !items.length) return;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const todas = items.map((li) => {
    const img = li.querySelector('img');
    return { cat: li.dataset.cat, full: li.dataset.full, mini: img.getAttribute('src'), chica: li.dataset.chica, w: +li.dataset.w, h: +li.dataset.h, alt: img.alt };
  });

  /* ---------- la fila de fotos (filtrada) y sus dos puntas ---------- */
  let fotos = todas, sigue = 0, previa = 0;
  const siguiente = () => { const f = fotos[sigue]; sigue = (sigue + 1) % fotos.length; return f; };
  const anterior = () => { previa = (previa - 1 + fotos.length) % fotos.length; return fotos[previa]; };

  /* ---------- los cuadros ---------- */
  const cel = () => innerWidth <= 760;
  let W = tira.clientWidth, H = tira.clientHeight, margen = 320, largo = W + 2 * margen;
  const cuadros = [];
  CAPAS.forEach((c, k) => {
    for (let i = 0; i < c.n[cel() ? 1 : 0]; i++) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `cuadro ${c.clase}`;
      el.style.zIndex = String(c.z);
      el.style.setProperty('--op', c.op);
      el.innerHTML = '<img alt="" decoding="async" draggable="false">';
      tira.append(el);
      cuadros.push({ el, img: el.firstChild, capa: c, k, i, x: 0, y: 0, w: 0, h: 0, f: null });
    }
  });

  // las miniaturas que vienen en la fila se decodifican antes de que les toque, para que el
  // cambio de foto no se coma un cuadro
  const listas = new Set();
  const prepara = (f) => {
    if (!f) return;
    for (const src of [f.chica, f.mini]) {          // no se sabe en qué capa le tocará
      if (listas.has(src)) continue;
      listas.add(src);
      const im = new Image();
      im.src = src;
      im.decode().catch(() => {});
    }
  };
  const adelanta = () => { for (let k = 0; k < 4; k++) { prepara(fotos[(sigue + k) % fotos.length]); prepara(fotos[(previa - 1 - k + fotos.length * 2) % fotos.length]); } };
  const pon = (s, f) => {
    s.f = f;
    s.h = s.capa.alto[cel() ? 1 : 0];
    s.w = Math.round(s.h * f.w / f.h);
    s.el.style.width = s.w + 'px';
    s.el.style.height = s.h + 'px';
    s.img.src = s.capa.chica ? f.chica : f.mini;
    s.img.alt = f.alt;
    s.el.setAttribute('aria-label', f.alt);
    adelanta();
  };

  // reparte cada capa parejo a lo ancho y le da fotos de la fila, de izquierda a derecha
  function acomoda() {
    W = tira.clientWidth; H = tira.clientHeight; largo = W + 2 * margen;
    sigue = 0;
    // con pocas fotos (un filtro chico) se usan menos cuadros, primero los de adelante,
    // para no repetir fotos a la vista
    const activos = [...cuadros].sort((a, b) => b.capa.z - a.capa.z).slice(0, Math.min(cuadros.length, fotos.length));
    cuadros.forEach((s) => { s.el.hidden = !activos.includes(s); });
    for (const c of CAPAS) {
      const deCapa = activos.filter((s) => s.capa === c);
      const paso = largo / Math.max(1, deCapa.length);
      deCapa.forEach((s, n) => {
        // un cuadro por franja, en un punto fijo dentro de ella (las capas no quedan alineadas)
        s.x = -margen + (n + .1 + .6 * (((n * 7 + CAPAS.indexOf(c) * 3) % 10) / 10)) * paso;
        s.y = ALTURAS[(s.i + CAPAS.indexOf(c) * 3) % ALTURAS.length] * H * .78;
      });
    }
    [...activos].sort((a, b) => a.x - b.x).forEach((s) => pon(s, siguiente()));
    previa = 0;
    dibuja(0);
  }

  const lineas = document.createElement('div');
  lineas.className = 'tira-lineas';
  lineas.setAttribute('aria-hidden', 'true');
  tira.append(lineas);
  let rapido = false;
  function dibuja(vel, velEfecto = vel) {
    const centro = W / 2;
    const e = reducido ? 0 : fuerza(velEfecto);
    const estira = 1 + e * .28, incl = -Math.sign(vel) * e * 9;
    if ((e > 0) !== rapido) { rapido = e > 0; tira.classList.toggle('rapido', rapido); }
    for (const s of cuadros) {
      if (s.el.hidden) continue;
      s.x -= vel * s.capa.prof;
      // sale por un lado, entra por el otro con otra foto (siempre fuera de la vista)
      if (s.x < -margen - s.w) { s.x += largo + s.w; pon(s, siguiente()); }
      else if (s.x > W + margen) { s.x -= largo + s.w; pon(s, anterior()); }
      const u = Math.max(-1.4, Math.min(1.4, (s.x + s.w / 2 - centro) / centro));
      const z = -(u * u) * 300;          // los de los lados se alejan
      s.el.style.transform = `translate3d(${s.x.toFixed(1)}px,${(s.y - s.h / 2).toFixed(1)}px,${z.toFixed(0)}px) rotateY(${(u * 32).toFixed(1)}deg)` +
        (e ? ` skewX(${incl.toFixed(1)}deg) scaleX(${estira.toFixed(3)})` : '');
    }
  }

  /* ---------- el mando: arrastre, rueda horizontal y flechas, con inercia ---------- */
  let vel = 0, arrastrando = false, ultX = 0, x0 = 0, movio = 0, corriendo = false, tocado = null;
  const cuadro = () => {
    if (!arrastrando) { vel = reducido ? 0 : vel * FRICCION; if (Math.abs(vel) < .05) vel = 0; }
    vel = Math.max(-TOPE, Math.min(TOPE, vel));
    if (!arrastrando) dibuja(vel);
    if (vel !== 0 || arrastrando) requestAnimationFrame(cuadro);
    else { corriendo = false; dibuja(0); }
  };
  const arranca = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(cuadro); } };
  const empuja = (v) => { vel += v; if (reducido) dibuja(v * 8); arranca(); };

  tira.addEventListener('wheel', (e) => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx) return;                 // rueda vertical: la página sigue bajando
    e.preventDefault();
    empuja(dx * .09);
  }, { passive: false });
  tira.addEventListener('pointerdown', (e) => {
    arrastrando = true; ultX = x0 = e.clientX; movio = 0; vel = 0;
    tocado = e.target.closest('.cuadro');
    try { tira.setPointerCapture(e.pointerId); } catch {}
    arranca();
  });
  tira.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    const dx = e.clientX - ultX;
    ultX = e.clientX;
    movio = Math.max(movio, Math.abs(e.clientX - x0));
    vel = Math.max(-TOPE, Math.min(TOPE, vel * .5 - dx * .5));
    dibuja(-dx, vel);
  });
  const soltar = () => {
    if (!arrastrando) return;
    arrastrando = false;
    if (movio < 6 && tocado) { vel = 0; abre(tocado); }
    arranca();
  };
  tira.addEventListener('pointerup', soltar);
  tira.addEventListener('pointercancel', () => { tocado = null; soltar(); });
  // con teclado: Enter sobre un cuadro lo abre
  tira.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('.cuadro')) { e.preventDefault(); abre(e.target.closest('.cuadro')); } });
  document.getElementById('tira-prev')?.addEventListener('click', () => empuja(-24));
  document.getElementById('tira-next')?.addEventListener('click', () => empuja(24));

  /* ---------- filtros: cambian la fila de fotos ---------- */
  const filtros = [...document.querySelectorAll('.filtros button')];
  filtros.forEach((b) => b.addEventListener('click', () => {
    filtros.forEach((x) => x.classList.toggle('active', x === b));
    const cat = b.dataset.cat;
    tira.classList.add('cambia');
    setTimeout(() => {
      fotos = cat === 'todo' ? todas : todas.filter((f) => f.cat === cat);
      acomoda();
      tira.classList.remove('cambia');
    }, reducido ? 0 : 220);
  }));

  /* ---------- entrada: los cuadros aparecen de izquierda a derecha ---------- */
  acomoda();
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    [...cuadros].sort((a, b) => a.x - b.x).forEach((s, n) => s.el.style.setProperty('--d', Math.min(n, 18) * 45 + 'ms'));
    tira.classList.add('lista');
  }, { threshold: .2 }).observe(tira);
  addEventListener('resize', () => { const antes = W; W = tira.clientWidth; if (Math.abs(W - antes) > 40) acomoda(); }, { passive: true });

  /* ============================================================
     VISOR: crece desde el cuadro, flechas, teclado y deslizar
     ============================================================ */
  const lb = document.getElementById('lightbox'), lbImg = document.getElementById('lb-img'), lbCount = document.getElementById('lb-count');
  let idx = 0, origen = null, cierre = null, volver = null;
  const desde = (de, a) => `translate(${de.left - a.left}px,${de.top - a.top}px) scale(${de.width / a.width},${de.height / a.height})`;
  function medida(f) {
    const r = f.w / f.h;
    let w = Math.min(innerWidth * .92, r >= 1 ? 1680 : 1680 * r), h = w / r;
    if (h > innerHeight * .82) { h = innerHeight * .82; w = h * r; }
    return { w, h };
  }
  function muestra(dir) {
    const f = fotos[idx], n = idx, { w, h } = medida(f);
    lbImg.style.width = w + 'px';
    lbImg.style.height = h + 'px';
    lbImg.src = f.mini;                  // la miniatura ya está en caché: se ve al instante
    lbImg.alt = f.alt;
    lbCount.textContent = (idx + 1) + ' / ' + fotos.length;
    if (dir && !reducido) lbImg.animate([{ opacity: 0, transform: `translateX(${dir * 46}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE });
    const full = new Image();
    full.src = f.full;
    full.decode().then(() => { if (idx === n && !lb.hidden) lbImg.src = full.src; }).catch(() => {});
  }
  function abre(el) {
    const s = cuadros.find((c) => c.el === el);
    if (!s) return;
    idx = Math.max(0, fotos.indexOf(s.f));
    origen = s; volver = el;
    clearTimeout(cierre);
    lbImg.getAnimations().forEach((a) => a.cancel());
    muestra(0);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => lb.classList.add('abierto'));
    if (!reducido) lbImg.animate([{ transform: desde(el.getBoundingClientRect(), lbImg.getBoundingClientRect()) }, { transform: 'none' }], { duration: 500, easing: EASE });
    document.getElementById('lb-close').focus();
  }
  function cierra() {
    if (lb.hidden || !lb.classList.contains('abierto')) return;
    lb.classList.remove('abierto');
    document.body.style.overflow = '';
    // regresa a su cuadro si ese cuadro sigue mostrando la misma foto
    if (!reducido && origen && origen.f === fotos[idx]) {
      lbImg.animate([{ transform: 'none' }, { transform: desde(origen.el.getBoundingClientRect(), lbImg.getBoundingClientRect()) }], { duration: 380, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    }
    cierre = setTimeout(() => {
      lb.hidden = true;
      lbImg.getAnimations().forEach((a) => a.cancel());
      if (volver) volver.focus({ preventScroll: true });
    }, reducido ? 0 : 380);
  }
  const paso = (d) => { idx = (idx + d + fotos.length) % fotos.length; muestra(d); };
  document.getElementById('lb-close').addEventListener('click', cierra);
  document.getElementById('lb-prev').addEventListener('click', () => paso(-1));
  document.getElementById('lb-next').addEventListener('click', () => paso(1));
  lb.addEventListener('click', (e) => { if (e.target === lb) cierra(); });
  addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') cierra();
    if (e.key === 'ArrowLeft') paso(-1);
    if (e.key === 'ArrowRight') paso(1);
  });
  // deslizar en el visor: de lado pasa de foto
  let lx = null;
  lbImg.addEventListener('pointerdown', (e) => { lx = e.clientX; });
  lbImg.addEventListener('pointerup', (e) => {
    if (lx === null) return;
    const dx = e.clientX - lx;
    lx = null;
    if (Math.abs(dx) > 50) paso(dx < 0 ? 1 : -1);
  });
  lbImg.style.touchAction = 'pan-y';
  lbImg.draggable = false;
}
