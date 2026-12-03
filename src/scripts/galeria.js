/* ============================================================
   GALERÍA FLOTANTE (sección Fotografía)
   Tres capas de cuadros que se recorren de lado: arrastrando, con el touchpad, con
   Shift + rueda o con las flechas. La rueda vertical nunca se detiene: la página sigue.
   - Cada capa es una tira infinita: entre una foto y la siguiente siempre hay el mismo
     espacio, sea vertical u horizontal. Los cuadros que salen de la vista se guardan y se
     reusan para la foto que entra por el otro lado. Suben y bajan en zigzag.
   - A cada lado los cuadros giran y se alejan (curvatura).
   - Aventada rápida: gira libre como una rueda de ratón de giro libre, y en menos de 3 s
     frena sola. Rápido, los cuadros se estiran e inclinan hacia donde van, aparecen líneas
     de velocidad y todas las capas usan la foto chica (al parar, la de adelante vuelve a la
     buena). Despacio o normal, nada. Con «reducir movimiento», sin inercia ni efectos.
   - Clic o toque en una foto: el visor, con flechas, teclado y deslizar.
   Las fotos salen de la lista #fotos-lista (que sin JS es una cuadrícula simple).
   ============================================================ */

const CAPAS = [
  // de adelante hacia atrás. prof: cuánto se mueve con el arrastre (las de atrás, menos);
  // alto: alto de la foto y hueco: espacio entre fotos (pc / cel); amp: cuánto sube y baja
  // el zigzag, en fracción del alto de la galería; chica: usa siempre la versión de 280 px
  { clase: 'cerca', prof: 1.1, alto: [240, 185], hueco: [56, 40], amp: .17, z: 3, chica: false },
  { clase: 'medio', prof: .8, alto: [182, 140], hueco: [64, 46], amp: .24, z: 2, chica: true },
  { clase: 'lejos', prof: .55, alto: [128, 100], hueco: [84, 58], amp: .28, z: 1, chica: true },
];
// un poco de variación para que el zigzag no se vea de regla (fija: igual en cada visita)
const VAIVEN = [0, .06, -.04, .09, -.07, .03, -.09, .05];
const FRICCION = .94;
const EASE = 'cubic-bezier(.2,.75,.2,1)';
const TOPE = 140;                // px por cuadro: el límite de velocidad, ya muy arriba
const RAPIDO = 16;               // desde aquí empieza el efecto de velocidad
const LIBRE = 28;                // al soltar más rápido que esto, gira libre
const GIRO = 2800;               // ms que dura el giro libre, del arranque hasta parar
// curvatura de los lados. Se calcula aquí y se dibuja con transformaciones 2D (traslado y
// escala): con 3D cada cuadro es una capa aparte y en Firefox eso la trababa
const PERSPECTIVA = 1100, FONDO = 300, U_MAX = 1.4, GIRO_Y = 32 * Math.PI / 180;
// lo más que se acerca al centro un cuadro de la orilla: con eso se sabe cuánto hay que
// alejarlo para que entre y salga sin que se vea
const K_MIN = PERSPECTIVA / (PERSPECTIVA + FONDO * U_MAX * U_MAX);
// cuánto efecto de velocidad: 0 hasta RAPIDO, 1 a partir de 40 px por cuadro
const fuerza = (v) => Math.max(0, Math.min(1, (Math.abs(v) - RAPIDO) / 24));
// giro libre: casi parejo la primera parte, luego frena suave hasta cero
const perfil = (p) => (p < .4 ? 1 - .08 * p / .4 : .92 * (1 - (p - .4) / .6) ** 2);
const mod = (a, n) => ((a % n) + n) % n;
const tope = (v) => Math.max(-TOPE, Math.min(TOPE, v));

export function iniciarGaleria() {
  const tira = document.getElementById('tira');
  const items = [...document.querySelectorAll('#fotos-lista li')];
  if (!tira || !items.length) return;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const todas = items.map((li) => {
    const img = li.querySelector('img');
    return { cat: li.dataset.cat, full: li.dataset.full, mini: img.getAttribute('src'), chica: li.dataset.chica, w: +li.dataset.w, h: +li.dataset.h, alt: img.alt };
  });

  /* ---------- las capas y sus cuadros ---------- */
  const cel = () => innerWidth <= 760;
  let fotos = todas, W = 0, H = 0, margen = 0, rapido = false;
  const capas = CAPAS.map((c) => ({ ...c, o: 0, fila: [], libres: [] }));
  let activas = capas;
  const todos = [];
  // la foto j de una capa: las capas se reparten la fila, una y una, para no repetir a la vista
  const fotoDe = (c, j) => fotos[mod(j * activas.length + c.o, fotos.length)];
  const hueco = (c) => c.hueco[cel() ? 1 : 0];

  // las fotos que vienen se decodifican antes de que les toque, para que el cambio no se
  // coma un cuadro
  const listas = new Set();
  const prepara = (src) => {
    if (listas.has(src)) return;
    listas.add(src);
    const im = new Image();
    im.src = src;
    im.decode().catch(() => {});
  };
  const adelanta = (c) => {
    const a = c.fila[0], b = c.fila[c.fila.length - 1];
    if (!a) return;
    for (let k = 1; k <= 3; k++) for (const f of [fotoDe(c, b.j + k), fotoDe(c, a.j - k)]) {
      prepara(f.chica);
      if (!c.chica) prepara(f.mini);
    }
  };
  const pon = (s, j) => {
    const c = s.capa, f = fotoDe(c, j);
    s.j = j; s.f = f;
    s.h = c.alto[cel() ? 1 : 0];
    s.w = Math.round(s.h * f.w / f.h);
    s.y = ((mod(j + c.o, 2) ? 1 : -1) * c.amp + VAIVEN[mod(j * 3 + c.o, VAIVEN.length)]) * H;
    s.el.style.width = s.w + 'px';
    s.el.style.height = s.h + 'px';
    s.img.src = c.chica || rapido ? f.chica : f.mini;
    s.img.alt = f.alt;
    s.el.setAttribute('aria-label', f.alt);
  };
  const nuevo = (c) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `cuadro ${c.clase}`;
    el.style.zIndex = String(c.z);
    el.innerHTML = '<img alt="" decoding="async" draggable="false">';
    tira.append(el);
    const s = { el, img: el.firstChild, capa: c, x: 0, y: 0, w: 0, h: 0, j: 0, f: null };
    todos.push(s);
    return s;
  };
  const saca = (c, j) => { const s = c.libres.pop() || nuevo(c); s.el.hidden = false; pon(s, j); return s; };
  const guarda = (c, s) => { s.el.hidden = true; c.libres.push(s); };

  // las dos puntas de una capa: lo que salió de la vista se guarda y lo que falta entra,
  // siempre a un hueco parejo de su vecino
  function rellena(c) {
    const fila = c.fila, g = hueco(c);
    while (fila.length > 1 && fila[0].x + fila[0].w < -margen) guarda(c, fila.shift());
    while (fila.length > 1 && fila[fila.length - 1].x > W + margen) guarda(c, fila.pop());
    let u = fila[fila.length - 1], p = fila[0], nuevos = false;
    while (u.x + u.w + g < W + margen) { const s = saca(c, u.j + 1); s.x = u.x + u.w + g; fila.push(s); u = s; nuevos = true; }
    while (p.x - g > -margen) { const s = saca(c, p.j - 1); s.x = p.x - g - s.w; fila.unshift(s); p = s; nuevos = true; }
    if (nuevos) adelanta(c);
  }

  function acomoda() {
    W = tira.clientWidth; H = tira.clientHeight;
    margen = Math.round((W / 2 + 60) / K_MIN - W / 2);
    // con pocas fotos (un filtro chico) se usan menos capas, primero las de adelante
    const n = fotos.length;
    activas = capas.slice(0, n >= 18 ? 3 : n >= 8 ? 2 : 1);
    capas.forEach((c) => { c.fila.forEach((s) => guarda(c, s)); c.fila = []; });
    activas.forEach((c, o) => {
      c.o = o;
      // cada capa arranca en otro punto, para que no queden alineadas
      const s = saca(c, 0);
      s.x = W * (.04 + .13 * o);
      c.fila.push(s);
      rellena(c);
    });
    dibuja(0);
  }

  const lineas = document.createElement('div');
  lineas.className = 'tira-lineas';
  lineas.setAttribute('aria-hidden', 'true');
  tira.append(lineas);
  // al parar, la capa de adelante vuelve a la foto buena (ya decodificada, sin parpadeo)
  const mejora = () => {
    for (const s of capas[0].fila) {
      const f = s.f;
      if (s.img.getAttribute('src') === f.mini) continue;
      const im = new Image();
      im.src = f.mini;
      im.decode().then(() => { if (s.f === f && !rapido) s.img.src = f.mini; }).catch(() => {});
    }
  };
  function dibuja(vel, velEfecto = vel) {
    const centro = W / 2;
    const e = reducido ? 0 : fuerza(velEfecto);
    // se estira con la velocidad, y un poco más cuando va muy rápido
    const estira = 1 + e * .28 + Math.max(0, Math.min(1, (Math.abs(velEfecto) - 40) / 100)) * .14;
    const incl = -Math.sign(vel) * e * 9;
    if ((e > 0) !== rapido) { rapido = e > 0; tira.classList.toggle('rapido', rapido); if (!rapido) mejora(); }
    for (const c of activas) {
      for (const s of c.fila) s.x -= vel * c.prof;
      rellena(c);
      for (const s of c.fila) {
        const xc = s.x + s.w / 2;
        const u = Math.max(-U_MAX, Math.min(U_MAX, (xc - centro) / centro));
        // los de los lados se alejan (se achican hacia el centro) y se ven de lado (más angostos)
        const k = PERSPECTIVA / (PERSPECTIVA + u * u * FONDO);
        const px = centro + (xc - centro) * k - s.w / 2, py = s.y * k - s.h / 2;
        s.el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${(k * Math.cos(u * GIRO_Y)).toFixed(3)},${k.toFixed(3)})` +
          (e ? ` skewX(${incl.toFixed(1)}deg) scaleX(${estira.toFixed(3)})` : '');
      }
    }
  }

  /* ---------- el mando: arrastre, rueda horizontal y flechas, con inercia ---------- */
  let vel = 0, arrastrando = false, ultX = 0, ultT = 0, x0 = 0, movio = 0, corriendo = false, tocado = null, libre = null;
  const cuadro = () => {
    if (libre) {
      const p = (performance.now() - libre.t0) / GIRO;
      vel = p >= 1 ? 0 : libre.v0 * perfil(p);
      if (p >= 1) libre = null;
    } else if (!arrastrando) { vel = reducido ? 0 : vel * FRICCION; if (Math.abs(vel) < .05) vel = 0; }
    vel = tope(vel);
    if (!arrastrando) dibuja(vel);
    if (vel !== 0 || arrastrando) requestAnimationFrame(cuadro);
    else { corriendo = false; dibuja(0); }
  };
  const arranca = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(cuadro); } };
  const gira = () => { if (!reducido && !libre && Math.abs(vel) > LIBRE) libre = { t0: performance.now(), v0: vel }; };
  const empuja = (v) => {
    if (libre) libre.v0 = tope(libre.v0 + v);   // otra pasada mientras gira: lo acelera o lo frena
    else vel += v;
    if (reducido) dibuja(v * 8);
    arranca();
  };

  tira.addEventListener('wheel', (e) => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx) return;                 // rueda vertical: la página sigue bajando
    e.preventDefault();
    empuja(dx * .09);
    if (Math.abs(vel) > LIBRE * 1.5) gira();
  }, { passive: false });
  tira.addEventListener('pointerdown', (e) => {
    // agarrarla la detiene, también si va girando libre
    arrastrando = true; ultX = x0 = e.clientX; ultT = performance.now(); movio = 0; vel = 0; libre = null;
    tocado = e.target.closest('.cuadro');
    try { tira.setPointerCapture(e.pointerId); } catch {}
    arranca();
  });
  tira.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    const dx = e.clientX - ultX;
    ultX = e.clientX; ultT = performance.now();
    movio = Math.max(movio, Math.abs(e.clientX - x0));
    vel = tope(vel * .5 - dx * .5);
    dibuja(-dx, vel);
  });
  const soltar = () => {
    if (!arrastrando) return;
    arrastrando = false;
    if (performance.now() - ultT > 90) vel = 0;   // se detuvo antes de soltar: no sale aventada
    if (movio < 6 && tocado) { vel = 0; abre(tocado); }
    gira();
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
      vel = 0; libre = null;
      acomoda();
      tira.classList.remove('cambia');
    }, reducido ? 0 : 220);
  }));

  /* ---------- entrada: los cuadros aparecen de izquierda a derecha ---------- */
  acomoda();
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    activas.flatMap((c) => c.fila).sort((a, b) => a.x - b.x).forEach((s, n) => s.el.style.setProperty('--d', Math.min(n, 18) * 45 + 'ms'));
    tira.classList.add('lista');
  }, { threshold: .2 }).observe(tira);
  addEventListener('resize', () => { if (Math.abs(tira.clientWidth - W) > 40) acomoda(); }, { passive: true });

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
    const s = todos.find((c) => c.el === el);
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
    if (!reducido && origen && !origen.el.hidden && origen.f === fotos[idx]) {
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
