/* ============================================================
   GALERÍA FLOTANTE (sección Fotografía)
   Tres capas de cuadros que se recorren de lado: arrastrando, con el touchpad, con
   Shift + rueda o con las flechas. La rueda vertical nunca se detiene: la página sigue.
   - Cada capa es una tira infinita: entre una foto y la siguiente siempre hay el mismo
     espacio, sea vertical u horizontal. Los cuadros que salen de la vista se guardan y se
     reusan para la foto que entra por el otro lado. Suben y bajan en zigzag.
   - A cada lado los cuadros se alejan y se ven de lado (curvatura).
   - Aventada rápida: gira libre como una rueda de ratón de giro libre, y en menos de 3 s
     frena sola. Rápido, los cuadros se estiran e inclinan hacia donde van, aparecen líneas
     de velocidad y todas las capas usan la foto chica (al parar, la de adelante vuelve a la
     buena). Despacio o normal, nada. Con «reducir movimiento», sin inercia ni efectos.
   - Clic o toque en una foto: el visor, con flechas, teclado y deslizar.
   Las fotos salen de la lista #fotos-lista (que sin JS es una cuadrícula simple).

   Dos formas de dibujarla, con el mismo acomodo, mando y visor:
   - en un lienzo WebGL (galeria-gl.js): la que se usa. La curva es real (cada foto se
     dobla) y todo se dibuja en la tarjeta de video; en Firefox fue mucho más fluida.
   - con elementos de la página (pintorDOM, abajo): solo si el navegador no tiene WebGL,
     o con ?dom en la dirección para comparar.
   ============================================================ */

import { encierraFoco } from './foco.js';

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
export const EASE = 'cubic-bezier(.2,.75,.2,1)';
const TOPE = 140;                // px por cuadro: el límite de velocidad, ya muy arriba
const RAPIDO = 16;               // desde aquí empieza el efecto de velocidad
const LIBRE = 28;                // al soltar más rápido que esto, gira libre
const GIRO = 2800;               // ms que dura el giro libre, del arranque hasta parar
const A_30 = .7;                 // el pintor que lo pide dibuja a 30 fps en este primer tramo del giro
// curvatura de los lados: lo de los lados se aleja hasta FONDO px (con U_MAX, la orilla)
export const PERSPECTIVA = 1100, U_MAX = 1.4;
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
  const todas = items.map((li) => {
    const img = li.querySelector('img');
    return { cat: li.dataset.cat, full: li.dataset.full, mini: img.getAttribute('src'), chica: li.dataset.chica, w: +li.dataset.w, h: +li.dataset.h, alt: img.alt };
  });
  if (!new URLSearchParams(location.search).has('dom')) {
    import('./galeria-gl.js')
      .then((m) => motor(tira, todas, m.pintorGL(tira) || pintorDOM(tira)))
      .catch(() => motor(tira, todas, pintorDOM(tira)));
  } else motor(tira, todas, pintorDOM(tira));
}

/* ============================================================
   PINTOR CON ELEMENTOS: un botón con su imagen por cuadro, movido con transform 2D.
   La curvatura se calcula aquí (sin 3D: en Firefox cada cuadro en 3D era una capa aparte
   y la trababa); lo que no se puede en 2D es el trapecio, así que se compensa
   alejando y angostando un poco más los de las orillas.
   ============================================================ */
function pintorDOM(tira) {
  const FONDO = 380, GIRO_Y = 38 * Math.PI / 180;
  return {
    fondo: () => FONDO,
    a30: true,                     // mientras gira rápido, a 30 fps: menos trabajo y parejo
    nuevo(s) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `cuadro ${s.capa.clase}`;
      el.style.zIndex = String(s.capa.z);
      el.innerHTML = '<img alt="" decoding="async" draggable="false">';
      el._s = s;
      s.el = el; s.img = el.firstChild;
      tira.append(el);
    },
    muestra(s, si) { s.el.hidden = !si; },
    pon(s) {
      s.el.style.width = s.w + 'px';
      s.el.style.height = s.h + 'px';
      s.img.src = s.src;
      s.img.alt = s.f.alt;
      s.el.setAttribute('aria-label', s.f.alt);
    },
    cambia(s) { s.img.src = s.src; },
    prepara: (() => {
      const listas = new Map();
      return (src) => {
        if (!listas.has(src)) {
          const im = new Image();
          im.src = src;
          listas.set(src, im.decode().catch(() => {}));
        }
        return listas.get(src);
      };
    })(),
    medida() {},
    dibuja(activas, { W, e, estira, incl }) {
      const centro = W / 2;
      for (const c of activas) for (const s of c.fila) {
        const xc = s.x + s.w / 2;
        const u = Math.max(-U_MAX, Math.min(U_MAX, (xc - centro) / centro));
        // los de los lados se alejan (se achican hacia el centro) y se ven de lado (más angostos)
        const k = PERSPECTIVA / (PERSPECTIVA + u * u * FONDO);
        const px = centro + (xc - centro) * k - s.w / 2, py = s.y * k - s.h / 2;
        s.el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${(k * Math.cos(u * GIRO_Y)).toFixed(3)},${k.toFixed(3)})` +
          (e ? ` skewX(${incl.toFixed(1)}deg) scaleX(${estira.toFixed(3)})` : '');
      }
    },
    caja: (s) => s.el.getBoundingClientRect(),
    visible: (s) => !s.el.hidden,
    toca: (e) => e.target.closest?.('.cuadro')?._s || null,
    teclado: (e) => e.target.closest?.('.cuadro')?._s || null,
    foco: (s) => s.el,
    entrada(lista) { lista.forEach((s, n) => s.el.style.setProperty('--d', Math.min(n, 18) * 45 + 'ms')); },
  };
}

/* ============================================================
   EL MOTOR: acomodo, mando y visor. No sabe cómo se dibuja: se lo pide al pintor.
   ============================================================ */
function motor(tira, todas, pinta) {
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cel = () => innerWidth <= 760;
  let fotos = todas, W = 0, H = 0, margen = 0, rapido = false;
  const capas = CAPAS.map((c) => ({ ...c, o: 0, fila: [], libres: [] }));
  let activas = capas;
  // la foto j de una capa: las capas se reparten la fila, una y una, para no repetir a la vista
  const fotoDe = (c, j) => fotos[mod(j * activas.length + c.o, fotos.length)];
  const hueco = (c) => c.hueco[cel() ? 1 : 0];

  // las fotos que vienen se preparan antes de que les toque, para que el cambio no se coma un cuadro
  const adelanta = (c) => {
    const a = c.fila[0], b = c.fila[c.fila.length - 1];
    if (!a) return;
    for (let k = 1; k <= 3; k++) for (const f of [fotoDe(c, b.j + k), fotoDe(c, a.j - k)]) {
      pinta.prepara(f.chica);
      if (!c.chica) pinta.prepara(f.mini);
    }
  };
  const pon = (s, j) => {
    const c = s.capa, f = fotoDe(c, j);
    s.j = j; s.f = f;
    s.h = c.alto[cel() ? 1 : 0];
    s.w = Math.round(s.h * f.w / f.h);
    s.y = ((mod(j + c.o, 2) ? 1 : -1) * c.amp + VAIVEN[mod(j * 3 + c.o, VAIVEN.length)]) * H;
    s.src = c.chica || rapido ? f.chica : f.mini;
    pinta.pon(s);
  };
  const saca = (c, j) => {
    let s = c.libres.pop();
    if (!s) { s = { capa: c, x: 0, y: 0, w: 0, h: 0, j: 0, f: null, src: '' }; pinta.nuevo(s); }
    pinta.muestra(s, true);
    pon(s, j);
    return s;
  };
  const guarda = (c, s) => { pinta.muestra(s, false); c.libres.push(s); };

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
    // lo más que se acerca al centro un cuadro de la orilla: con eso se sabe cuánto hay que
    // alejarlo para que entre y salga sin que se vea
    const kMin = PERSPECTIVA / (PERSPECTIVA + pinta.fondo(W) * U_MAX * U_MAX);
    margen = Math.round((W / 2 + 60) / kMin - W / 2);
    pinta.medida(W, H);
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
  // al parar, la capa de adelante vuelve a la foto buena (ya preparada, sin parpadeo)
  const mejora = () => {
    for (const s of capas[0].fila) {
      const f = s.f;
      if (s.src === f.mini) continue;
      pinta.prepara(f.mini).then(() => { if (s.f === f && !rapido) { s.src = f.mini; pinta.cambia(s); } });
    }
  };
  function dibuja(vel, velEfecto = vel) {
    const e = reducido ? 0 : fuerza(velEfecto);
    // se estira con la velocidad, y un poco más cuando va muy rápido
    const estira = 1 + e * .28 + Math.max(0, Math.min(1, (Math.abs(velEfecto) - 40) / 100)) * .14;
    const incl = -Math.sign(vel) * e * 9;
    if ((e > 0) !== rapido) { rapido = e > 0; tira.classList.toggle('rapido', rapido); if (!rapido) mejora(); }
    for (const c of activas) {
      for (const s of c.fila) s.x -= vel * c.prof;
      rellena(c);
    }
    pinta.dibuja(activas, { W, H, e, estira, incl });
  }

  /* ---------- el mando: arrastre, rueda horizontal y flechas, con inercia ---------- */
  let vel = 0, arrastrando = false, ultX = 0, ultT = 0, x0 = 0, movio = 0, corriendo = false, tocado = null, libre = null;
  let pendiente = 0, salta = false;
  const cuadro = () => {
    let a30 = false;
    if (libre) {
      const p = (performance.now() - libre.t0) / GIRO;
      vel = p >= 1 ? 0 : libre.v0 * perfil(p);
      a30 = pinta.a30 && p < A_30;
      if (p >= 1) libre = null;
    } else if (!arrastrando) { vel = reducido ? 0 : vel * FRICCION; if (Math.abs(vel) < .05) vel = 0; }
    vel = tope(vel);
    if (!arrastrando) {
      // a 30 fps se dibuja un cuadro sí y uno no, con el recorrido de los dos: misma velocidad
      pendiente += vel;
      salta = a30 && !salta;
      if (!salta) { dibuja(pendiente, vel); pendiente = 0; }
    }
    if (vel !== 0 || arrastrando) requestAnimationFrame(cuadro);
    else { corriendo = false; dibuja(pendiente); pendiente = 0; salta = false; }
  };
  const arranca = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(cuadro); } };
  const gira = () => { if (!reducido && !libre && Math.abs(vel) > LIBRE) libre = { t0: performance.now(), v0: vel }; };
  const empuja = (v) => {
    if (libre) libre.v0 = tope(libre.v0 + v);   // otra pasada mientras gira: lo acelera o lo frena
    else vel += v;
    if (reducido) dibuja(v * 8);
    arranca();
  };
  // el pintor pide un cuadro cuando cambia algo suyo (una foto que terminó de cargar, el hover)
  let pedido = false;
  pinta.conecta?.(() => {
    if (corriendo || pedido) return;
    pedido = true;
    requestAnimationFrame(() => { pedido = false; if (!corriendo) dibuja(0); });
  });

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
    tocado = pinta.toca(e);
    try { tira.setPointerCapture(e.pointerId); } catch {}
    arranca();
  });
  tira.addEventListener('pointermove', (e) => {
    if (!arrastrando) { if (e.pointerType === 'mouse') pinta.flota?.(e); return; }
    const dx = e.clientX - ultX;
    ultX = e.clientX; ultT = performance.now();
    movio = Math.max(movio, Math.abs(e.clientX - x0));
    vel = tope(vel * .5 - dx * .5);
    dibuja(-dx, vel);
  });
  tira.addEventListener('pointerleave', () => pinta.flota?.(null));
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
  // con teclado: Enter abre la foto (la del cuadro con foco, o la del centro)
  tira.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const s = pinta.teclado(e, activas);
    if (s) { e.preventDefault(); abre(s); }
  });
  document.getElementById('tira-prev')?.addEventListener('click', () => empuja(-24));
  document.getElementById('tira-next')?.addEventListener('click', () => empuja(24));

  /* ---------- filtros: cambian la fila de fotos ---------- */
  const filtros = [...document.querySelectorAll('.filtros button')];
  filtros.forEach((b) => b.addEventListener('click', () => {
    filtros.forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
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
    pinta.entrada(activas.flatMap((c) => c.fila).sort((a, b) => a.x - b.x));
    tira.classList.add('lista');
  }, { threshold: .2 }).observe(tira);
  addEventListener('resize', () => { if (Math.abs(tira.clientWidth - W) > 40) acomoda(); }, { passive: true });

  /* ============================================================
     VISOR: crece desde el cuadro, flechas, teclado y deslizar
     ============================================================ */
  const lb = document.getElementById('lightbox'), lbImg = document.getElementById('lb-img'), lbCount = document.getElementById('lb-count');
  encierraFoco(lb);
  let idx = 0, origen = null, cierre = null, volver = null;
  const desde = (de, a) => `translate(${de.left - a.left}px,${de.top - a.top}px) scale(${de.width / a.width},${de.height / a.height})`;
  function medida(f) {
    const r = f.w / f.h;
    let w = Math.min(innerWidth * .92, r >= 1 ? 1680 : 1680 * r), h = w / r;
    if (h > innerHeight * .82) { h = innerHeight * .82; w = h * r; }
    return { w, h };
  }
  // Al pasar de foto, la medida nueva y la foto nueva se ponen juntas, ya decodificada: si la
  // medida cambiaba antes de que llegara la foto, la anterior se veía estirada un instante.
  function muestra(dir) {
    const f = fotos[idx], n = idx;
    lbCount.textContent = (idx + 1) + ' / ' + fotos.length;
    const pon = () => {
      if (idx !== n) return;               // ya se pasó a otra
      const { w, h } = medida(f);
      lbImg.src = f.mini;
      lbImg.alt = f.alt;
      lbImg.style.width = w + 'px';
      lbImg.style.height = h + 'px';
      if (dir && !reducido) lbImg.animate([{ opacity: 0, transform: `translateX(${dir * 46}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE });
      const full = new Image();
      full.src = f.full;
      full.decode().then(() => { if (idx === n && !lb.hidden) lbImg.src = full.src; }).catch(() => {});
    };
    if (!dir) return pon();                // al abrir: la miniatura ya está en pantalla
    const mini = new Image();
    mini.src = f.mini;
    mini.decode().then(pon, pon);
  }
  function abre(s) {
    idx = Math.max(0, fotos.indexOf(s.f));
    origen = s; volver = pinta.foco(s);
    clearTimeout(cierre);
    lbImg.getAnimations().forEach((a) => a.cancel());
    muestra(0);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => lb.classList.add('abierto'));
    if (!reducido) lbImg.animate([{ transform: desde(pinta.caja(s), lbImg.getBoundingClientRect()) }, { transform: 'none' }], { duration: 500, easing: EASE });
    document.getElementById('lb-close').focus();
  }
  function cierra() {
    if (lb.hidden || !lb.classList.contains('abierto')) return;
    lb.classList.remove('abierto');
    document.body.style.overflow = '';
    // regresa a su cuadro si ese cuadro sigue mostrando la misma foto
    if (!reducido && origen && pinta.visible(origen) && origen.f === fotos[idx]) {
      lbImg.animate([{ transform: 'none' }, { transform: desde(pinta.caja(origen), lbImg.getBoundingClientRect()) }], { duration: 380, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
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
