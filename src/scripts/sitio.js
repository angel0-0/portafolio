/* Comportamiento de la página. Es el mismo script del index.html de antes, menos el cambio
   de idioma: ahora cada idioma tiene su propia dirección (/ y /en/) y los textos ya vienen
   escritos en el HTML. */

import { iniciarPetalos } from './petalos.js';

/* ============================================================
   UTILIDADES
   ============================================================ */
const $  = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LANG = document.documentElement.lang === 'en' ? 'en' : 'es';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const deco = archivo => `${BASE}/assets/deco/${archivo}`;

/* ============================================================
   MENÚ HAMBURGUESA
   ============================================================ */
const burger = $('#burger');
function toggleMenu(force){
  const open = force !== undefined ? force : !document.body.classList.contains('menu-open');
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', open);
}
burger.addEventListener('click', ()=>toggleMenu());
$$('.menu a').forEach(a=>a.addEventListener('click', ()=>toggleMenu(false)));
addEventListener('keydown', e=>{ if(e.key==='Escape'){ toggleMenu(false); closeLB(); }});

/* ============================================================
   REVELADOS AL HACER SCROLL
   ============================================================ */
const revObs = new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting){ e.target.classList.add('vis'); revObs.unobserve(e.target); }
}),{threshold:.12});
$$('.rev, .revela').forEach(el=>revObs.observe(el));

/* ============================================================
   CIELO NOCTURNO — estrellas en secciones oscuras
   ============================================================ */
$$('.stars').forEach(c=>{
  for(let i=0;i<42;i++){
    const s = document.createElement('span');
    s.className = 'star';
    s.style.left = Math.random()*100 + '%';
    s.style.top  = Math.random()*100 + '%';
    let sz = 1 + Math.random()*1.6;
    if(i % 13 === 0){ s.style.borderRadius = '0'; sz = 2.6 + Math.random()*1.6; } // estrellas Minecraft
    s.style.width = s.style.height = sz + 'px';
    s.style.animationDuration = (2 + Math.random()*3.5) + 's';
    s.style.animationDelay = (-Math.random()*4) + 's';
    c.appendChild(s);
  }
});

/* luna: click → luna cuadrada de Minecraft por unos segundos */
const moonEl = $('img.moon');
if(moonEl){
  let mcBusy = false;
  const moonSwap = toPixel => new Promise(res=>{
    moonEl.classList.add('moon-fading');
    setTimeout(()=>{
      moonEl.classList.toggle('moon-px', toPixel);
      moonEl.src = toPixel ? deco('luna_pixel.png') : deco('luna.webp');
      moonEl.classList.remove('moon-fading');
      setTimeout(res, REDUCED ? 0 : 440);
    }, REDUCED ? 0 : 440);
  });
  moonEl.addEventListener('click', async ()=>{
    if(mcBusy) return;
    mcBusy = true;
    await moonSwap(true);
    setTimeout(async ()=>{ await moonSwap(false); mcBusy = false; }, 3800);
  });
}

/* ============================================================
   PÉTALOS DE ROSA (src/scripts/petalos.js)
   ============================================================ */
iniciarPetalos($('#petals'));

/* ?fps en la dirección enciende el medidor de cuadros por segundo */
if(new URLSearchParams(location.search).has('fps')) import('../motion/medidor').then(m=>m.iniciarMedidor());

/* ============================================================
   GATOS — Kami y Orión
   ============================================================ */
const CAT_IMG = (name, flip)=>`<img src="${deco(name + '.webp')}" width="110" alt="" loading="lazy" decoding="async" ${flip?'class="flip"':''}>`;
const catSpots = [
  {sec:'#sistemas', name:'orion', x:'87%', y:'4%', flip:true } // Orión vigilando
];
const cats = [];
if(!REDUCED){
  catSpots.forEach(c=>{
    const sec = $(c.sec); if(!sec) return;
    const el = document.createElement('div');
    el.className = 'cat-float';
    el.style.left = c.x; el.style.top = c.y;
    el.innerHTML = CAT_IMG(c.name, c.flip);
    sec.appendChild(el);
    cats.push({el, sec});
  });
  let ticking = false;
  addEventListener('scroll', ()=>{
    if(ticking) return; ticking = true;
    requestAnimationFrame(()=>{
      const vh = innerHeight;
      cats.forEach(({el,sec})=>{
        const r = sec.getBoundingClientRect();
        const prog = Math.min(1, Math.max(0,(vh - r.top)/(vh + r.height)));
        el.style.transform = `translateY(${(prog-.5)*46}px) rotate(${(prog-.5)*8}deg)`;
      });
      ticking = false;
    });
  },{passive:true});
}

/* fichas revueltas de «cuando no estoy con algo tecnológico…» (src/scripts/fichas.js) */
if($('#fichas')) import('./fichas.js').then(m=>m.iniciarFichas());

/* ============================================================
   KAMI CAMINA SOBRE LA LÍNEA DEL HERO
   Conforme bajas, avanza por la línea hasta su lugar (a la derecha), con el balanceo de
   cada paso; si subes, se voltea y regresa. Solo se calcula mientras hay scroll. Usa las
   propiedades translate, rotate y scale sueltas, para no pisar el agrandado del :hover.
   ============================================================ */
const kami = $('.cat-walk');
if(kami && !REDUCED){
  const linea = kami.parentElement;
  let ultimoX = null, mirando = 1, pendienteK = false;
  const caminar = ()=>{
    pendienteK = false;
    const r = linea.getBoundingClientRect(), vh = innerHeight;
    // 0 cuando la línea asoma por abajo de la pantalla, 1 cuando llega al 35 % de arriba
    const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * .65)));
    const recorrido = r.width * .6;
    const x = -(1 - p) * recorrido;
    if(ultimoX !== null && Math.abs(x - ultimoX) > .5) mirando = x > ultimoX ? 1 : -1;
    ultimoX = x;
    const paso = Math.sin(p * Math.PI * 14);           // siete pasos en todo el recorrido
    kami.style.translate = `${x.toFixed(1)}px ${(-Math.abs(paso) * 5).toFixed(1)}px`;
    kami.style.rotate = `${(paso * 2.5).toFixed(2)}deg`;
    kami.style.scale = mirando === 1 ? '' : '-1 1';
  };
  caminar();
  addEventListener('scroll', ()=>{ if(!pendienteK){ pendienteK = true; requestAnimationFrame(caminar); } }, {passive:true});
  addEventListener('resize', caminar, {passive:true});
}

/* ============================================================
   GALERÍA — filtros + lightbox + lazy
   ============================================================ */
$$('.filtros button').forEach(b=>b.addEventListener('click', ()=>{
  $$('.filtros button').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
  const cat = b.dataset.cat;
  $$('.g-item').forEach(it=>it.classList.toggle('hide', cat!=='todo' && it.dataset.cat!==cat));
  masonry();
  updateGal();
  loadThumbs();
  // las fotos que quedan vuelven a entrar, escalonadas: se esconden sin transición y el
  // observador las destapa conforme se ven (las de debajo de «ver más», cuando se abra)
  if(!REDUCED){
    const visibles = $$('.g-item:not(.hide)');
    visibles.forEach(it=>{ it.style.transition = 'none'; it.classList.remove('in'); });
    void gal.offsetHeight;
    visibles.forEach(it=>{ it.style.transition = ''; gObs.observe(it); });
  }
}));

/* masonry por filas: cada item calcula su alto con width/height del img */
function masonry(){
  const gal = document.getElementById('gallery');
  if(!gal) return;
  const rowH = parseFloat(getComputedStyle(gal).gridAutoRows) || 2;
  const gap  = parseFloat(getComputedStyle(gal).rowGap) || 0;
  $$('.g-item').forEach(it=>{
    if(it.classList.contains('hide')){ it.style.gridRowEnd = ''; return; }
    const im = it.querySelector('img');
    const w = it.getBoundingClientRect().width;
    if(!w) return;
    const mb = parseFloat(getComputedStyle(it).marginBottom) || 0;
    const h = w * im.getAttribute('height') / im.getAttribute('width');
    it.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((h + mb + gap) / (rowH + gap)));
  });
}
let mzT = null;
function scheduleMasonry(){ clearTimeout(mzT); mzT = setTimeout(()=>{ masonry(); updateGal(); }, 60); }
// recalcular en cada momento en que el layout puede cambiar
requestAnimationFrame(()=>requestAnimationFrame(()=>{ masonry(); updateGal(); }));
addEventListener('load', scheduleMasonry);
addEventListener('resize', scheduleMasonry);
if(document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleMasonry);
$$('.g-item img').forEach(im=>{
  if(!im.complete) im.addEventListener('load', scheduleMasonry, {once:true});
});
masonry();

/* carga diferida de miniaturas: el loading="lazy" nativo pedía casi todas de golpe,
   así que solo se piden las que caben en la zona visible de la galería;
   el resto, al abrir "ver más" o al cambiar de filtro */
function loadThumbs(all){
  const wrap = document.getElementById('gal-wrap');
  const open = all || wrap.classList.contains('open');
  const limit = wrap.getBoundingClientRect().bottom + 200;
  $$('.g-item:not(.hide) img[data-src]').forEach(im=>{
    if(open || im.getBoundingClientRect().top < limit){ im.src = im.dataset.src; im.removeAttribute('data-src'); }
  });
}
const thumbObs = new IntersectionObserver(es=>{
  if(es.some(e=>e.isIntersecting)){ loadThumbs(); thumbObs.disconnect(); }
},{rootMargin:'400px 0px'});
thumbObs.observe(document.getElementById('fotografia'));

/* revelación de la galería: las fotos que aparecen juntas entran una tras otra */
const gObs = new IntersectionObserver(es=>{
  es.filter(e=>e.isIntersecting).forEach((e, n)=>{
    e.target.style.setProperty('--d', Math.min(n, 11) * 70 + 'ms');
    e.target.classList.add('in');
    gObs.unobserve(e.target);
  });
},{threshold:.05});
$$('.g-item').forEach(it=>{
  gObs.observe(it);
  const im = it.querySelector('img');
  const ok = ()=>im.classList.add('ok');
  if(im.complete && im.naturalWidth) ok();
  else { im.addEventListener('load', ok); im.addEventListener('error', ok); }
});

/* ver más / ver menos de la galería (los dos textos vienen en el botón) */
const gw = $('#gal-wrap'), gmBtn = $('#gal-more'), gmLabel = $('#gal-more-label'), gal = $('#gallery');
const baseH = ()=> innerWidth <= 760 ? 640 : 780;
function updateGalLabel(){ if(gmLabel && gw) gmLabel.textContent = gw.classList.contains('open') ? gmBtn.dataset.menos : gmBtn.dataset.mas; }
function updateGal(){
  if(!gw) return;
  const open = gw.classList.contains('open');
  const overflowing = gal.scrollHeight > baseH() + 2;
  gmBtn.hidden = !open && !overflowing;
  gw.classList.toggle('no-overflow', !open && !overflowing);
  updateGalLabel();
}
gmBtn.addEventListener('click', ()=>{
  const opening = !gw.classList.contains('open');
  gw.classList.toggle('open', opening);
  if(opening){
    loadThumbs(true);
    gw.style.maxHeight = gw.scrollHeight + 'px';
    const end = e=>{
      if(e.propertyName !== 'max-height') return;
      if(gw.classList.contains('open')) gw.style.maxHeight = 'none';
      gw.removeEventListener('transitionend', end);
    };
    gw.addEventListener('transitionend', end);
  } else {
    gw.style.maxHeight = gw.scrollHeight + 'px';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{ gw.style.maxHeight = baseH() + 'px'; }));
    gw.scrollIntoView({behavior: REDUCED ? 'auto' : 'smooth', block: 'start'});
  }
  updateGal();
});
updateGal();

const lb = $('#lightbox'), lbImg = $('#lb-img'), lbCount = $('#lb-count');
let lbList = [], lbIdx = 0, lbReturnFocus = null, lbCierre = null;
function visibleItems(){ return $$('.g-item:not(.hide) .g-btn'); }
const EASE = 'cubic-bezier(.2,.75,.2,1)';
const miniDe = b=>{ const im = b.querySelector('img'); return im.currentSrc || im.getAttribute('src') || im.dataset.src; };
/* medida de la foto en el visor: cabe en 92vw × 82vh con su proporción, sin pasar de los
   1680 px de la foto completa. Se fija de antemano para que la miniatura y la foto completa
   ocupen lo mismo y no brinque al cambiar una por otra. */
function medidaLB(b){
  const im = b.querySelector('img'), r = im.getAttribute('width') / im.getAttribute('height');
  let w = Math.min(innerWidth * .92, r >= 1 ? 1680 : 1680 * r), h = w / r;
  if(h > innerHeight * .82){ h = innerHeight * .82; w = h * r; }
  return {w, h};
}
/* de la caja «a» a la caja «de»: lo que hay que mover y escalar la foto del visor */
const desde = (de, a)=>`translate(${de.left - a.left}px,${de.top - a.top}px) scale(${de.width / a.width},${de.height / a.height})`;
function openLB(btn){
  lbList = visibleItems();
  lbIdx = lbList.indexOf(btn);
  lbReturnFocus = btn;
  clearTimeout(lbCierre);
  lbImg.getAnimations().forEach(a=>a.cancel());
  showLB(0);
  lb.hidden = false;
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(()=>lb.classList.add('abierto'));
  // la foto crece desde su miniatura hasta su lugar en el visor
  if(!REDUCED) lbImg.animate([{transform: desde(btn.getBoundingClientRect(), lbImg.getBoundingClientRect())}, {transform:'none'}], {duration:500, easing:EASE});
  $('#lb-close').focus();
}
function showLB(dir){
  const b = lbList[lbIdx], n = lbIdx, {w, h} = medidaLB(b);
  lbImg.style.width = w + 'px';
  lbImg.style.height = h + 'px';
  lbImg.src = miniDe(b);                 // la miniatura ya está en caché: se ve al instante
  lbImg.alt = b.querySelector('img').alt;
  lbCount.textContent = (lbIdx+1) + ' / ' + lbList.length;
  // al pasar a la siguiente o la anterior, entra deslizándose desde ese lado
  if(dir && !REDUCED) lbImg.animate([{opacity:0, transform:`translateX(${dir * 46}px)`}, {opacity:1, transform:'none'}], {duration:340, easing:EASE});
  // y cuando llega la foto completa, toma su lugar
  const full = new Image();
  full.src = b.dataset.full;
  full.decode().then(()=>{ if(lbIdx === n && !lb.hidden) lbImg.src = full.src; }).catch(()=>{});
}
function closeLB(){
  if(lb.hidden || !lb.classList.contains('abierto')) return;
  lb.classList.remove('abierto');
  document.body.style.overflow = '';
  // regresa a su miniatura si está a la vista; si no, solo se desvanece
  const b = lbList[lbIdx], de = b && b.getBoundingClientRect();
  if(!REDUCED && de && de.bottom > 0 && de.top < innerHeight){
    lbImg.animate([{transform:'none'}, {transform: desde(de, lbImg.getBoundingClientRect())}], {duration:380, easing:'cubic-bezier(.5,0,.75,0)', fill:'forwards'});
  }
  lbCierre = setTimeout(()=>{
    lb.hidden = true;
    lbImg.getAnimations().forEach(a=>a.cancel());
    if(lbReturnFocus) lbReturnFocus.focus({preventScroll:true});
  }, REDUCED ? 0 : 380);
}
function stepLB(d){ lbIdx = (lbIdx + d + lbList.length) % lbList.length; showLB(d); }
document.addEventListener('click', e=>{
  const btn = e.target.closest('.g-btn');
  if(btn) openLB(btn);
});
$('#lb-close').addEventListener('click', closeLB);
$('#lb-prev').addEventListener('click', ()=>stepLB(-1));
$('#lb-next').addEventListener('click', ()=>stepLB(1));
lb.addEventListener('click', e=>{ if(e.target===lb) closeLB(); });
addEventListener('keydown', e=>{
  if(lb.hidden) return;
  if(e.key==='ArrowLeft') stepLB(-1);
  if(e.key==='ArrowRight') stepLB(1);
});

/* carrusel de casos — infinito (clones a ambos lados + salto invisible) */
const cg = $('#case-grid');
if(cg){
  const GAP = 18;
  const originals = [...cg.children];
  const N = originals.length;
  const clones = ()=>originals.map(c=>{
    const k = c.cloneNode(true);
    k.classList.remove('rev','vis');
    k.setAttribute('aria-hidden','true');
    k.querySelectorAll('a,button').forEach(el=>el.tabIndex=-1);
    return k;
  });
  clones().reverse().forEach(k=>cg.prepend(k));
  clones().forEach(k=>cg.append(k));
  const step  = ()=>((cg.children[0].getBoundingClientRect().width || 300) + GAP);
  const block = ()=>step()*N;
  requestAnimationFrame(()=>{ cg.scrollLeft = block(); });
  let idleT = null, dragging = false;
  const normalize = ()=>{
    if(dragging) return;
    const b = block(), sl = cg.scrollLeft;
    if(sl < b)            cg.scrollLeft = sl + b;
    else if(sl >= 2 * b)  cg.scrollLeft = sl - b;
  };
  const queueNorm = ()=>{ clearTimeout(idleT); idleT = setTimeout(normalize, 90); };
  cg.addEventListener('scroll', queueNorm, {passive:true});
  cg.addEventListener('pointerdown', ()=>{ dragging = true; }, {passive:true});
  addEventListener('pointerup', ()=>{ dragging = false; queueNorm(); }, {passive:true});
  $('#case-prev').addEventListener('click', ()=>cg.scrollBy({left:-step(), behavior:REDUCED?'auto':'smooth'}));
  $('#case-next').addEventListener('click', ()=>cg.scrollBy({left: step(), behavior:REDUCED?'auto':'smooth'}));
}

/* ============================================================
   TERMINAL "HACIA DÓNDE VOY" — tipeo al entrar en vista
   (el texto ya viene escrito en el HTML; se reescribe al verse)
   ============================================================ */
let termTyped = false, termTimer = null;
function typeTerminal(){
  const el = $('#term-text'); if(!el) return;
  const full = el.dataset.texto;
  clearInterval(termTimer);
  if(REDUCED){ el.textContent = full; return; }
  el.textContent = '';
  let i = 0;
  termTimer = setInterval(()=>{
    el.textContent = full.slice(0, ++i);
    if(i >= full.length){
      clearInterval(termTimer);
      document.dispatchEvent(new CustomEvent('terminal-listo'));   // la barra de experiencia espera esto
    }
  }, 18);
}
const termObs = new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting && !termTyped){
    termTyped = true; typeTerminal(); termObs.disconnect();
  }
}),{threshold:.35});
if($('#rumbo')) termObs.observe($('#rumbo'));

/* barra de experiencia (src/scripts/xp.js): se descarga solo al acercarse a la sección */
if($('.xp')){
  const xpObs = new IntersectionObserver(es=>{
    if(es.some(e=>e.isIntersecting)){ xpObs.disconnect(); import('./xp.js').then(m=>m.iniciarXP()); }
  },{rootMargin:'700px 0px'});
  xpObs.observe($('.xp'));
  // si el módulo no llegara, la barra se destapa igual en su estado final
  setTimeout(()=>$('.xp').classList.add('xp-listo'), 8000);
}

/* ============================================================
   CONSOLA SECRETA — 100% cliente, sin eval, input escapado
   ============================================================ */
const cOut = $('#c-out'), cIn = $('#c-in');
function cPrint(txt, cls){
  const d = document.createElement('div');
  if(cls) d.className = cls;
  d.textContent = txt;                 // ← escapado: nunca innerHTML con input
  cOut.appendChild(d);
  cOut.scrollTop = cOut.scrollHeight;
}
const CATS_ART = String.raw`  /\_/\     /\_/\
 ( o.o )   ( -.- )
  > ^ <     > ^ <
  KAMI      ORION`;
const CMD = {
  es:{
    help:'comandos: whoami · skills · cat gatos · sudo contratar · gg · lang en · clear\n(¿y más?)',
    whoami:'angel ..¿?',
    skills:'python · sql · power bi · excel avanzado · google workspace · github · desarrollo web · ia aplicada\nfotografía: retratos · eventos · productos · urbano',
    'cat gatos': CATS_ART + '\nkami: supervisa todo desde el punto más alto.\norión: atención al cliente (te ve y corre).',
    'sudo contratar':'[sudo] contraseña: ********\npermiso concedido ✔ redirigiendo a contacto…',
    gg:'gg wp',
    luna:'el ojo en el cielo. nos mira.',
    neko:'にゃー。curios@. kami aprueba (orión sigue dormido).',
    miau:'miau',
    lambda:'la función identidad.',
    hack:'iniciando hackeo… error 403: mejor velo aprendiendo en «hacia dónde voy» ↑',
    angel:'天使 — mensajero del cielo.',
    notfound:c=>`comando no encontrado: «${c}». escribe help.`
  },
  en:{
    help:'commands: whoami · skills · cat cats · sudo hire · gg · lang es · clear\n(and more?)',
    whoami:'angel ..¿?',
    skills:'python · sql · power bi · advanced excel · google workspace · github · web development · applied ai\nphotography: portraits · events · products · urban',
    'cat cats': CATS_ART + '\nkami: supervises everything from the highest point.\norion: customer service — sees you, then runs.',
    'sudo hire':'[sudo] password: ********\npermission granted ✔ redirecting to contact…',
    gg:'gg wp',
    luna:'the eye in the sky. it\'s watching.',
    neko:'にゃー。curious. kami approves (orion is still asleep).',
    miau:'meow',
    lambda:'the identity function.',
    hack:'initiating hack… error 403: better learn it for real in "where i\'m headed" ↑',
    angel:'天使 — heaven\'s messenger.',
    notfound:c=>`command not found: "${c}". type help.`
  }
};
const ALIAS = {
  'cat cats':'cat gatos','cat gatos':'cat gatos','sudo hire':'sudo contratar','sudo contratar':'sudo contratar',
  '月':'luna','moon':'luna','luna':'luna','猫':'neko','neko':'neko','gato':'neko','cat':'neko',
  'miau':'miau','meow':'miau','λ':'lambda','lambda':'lambda','天使':'angel','angel':'angel',
  'hack':'hack','hackear':'hack','help':'help','ayuda':'help','whoami':'whoami','skills':'skills','gg':'gg'
};
/* cambiar de idioma desde la consola lleva a la otra dirección */
function irAIdioma(l, aviso){
  if(l === LANG){ cPrint(aviso, 'c-sys'); return; }
  cPrint(aviso, 'c-sys');
  setTimeout(()=>{ location.href = l === 'en' ? `${BASE}/en/` : `${BASE}/`; }, REDUCED ? 0 : 500);
}
function runCmd(raw){
  const c = raw.trim().toLowerCase();
  if(!c) return;
  cPrint('λ ' + raw, 'c-in');
  if(c === 'clear' || c === 'cls'){ cOut.innerHTML=''; return; }
  if(c === 'lang en'){ irAIdioma('en', 'language → english'); return; }
  if(c === 'lang es'){ irAIdioma('es', 'idioma → español'); return; }
  const key = ALIAS[c];
  const T = CMD[LANG];
  // 'cat gatos'/'sudo contratar' viven con clave ES en ambos idiomas:
  const lookup = {'cat gatos': LANG==='es' ? 'cat gatos' : 'cat cats',
                  'sudo contratar': LANG==='es' ? 'sudo contratar' : 'sudo hire'};
  if(key){
    const realKey = lookup[key] || key;
    cPrint(T[realKey]);
    if(key === 'sudo contratar'){
      setTimeout(()=>$('#contacto').scrollIntoView({behavior: REDUCED?'auto':'smooth'}), 900);
    }
  } else {
    cPrint(T.notfound(c.slice(0,40)));
  }
}
$('#c-form').addEventListener('submit', e=>{
  e.preventDefault();
  runCmd(cIn.value);
  cIn.value = '';
});
cPrint(LANG==='es'
  ? 'consola v1.0 — escribe help'
  : 'console v1.0 — type help', 'c-sys');
