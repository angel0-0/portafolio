/* ============================================================
   BARRA DE EXPERIENCIA DE «HACIA DÓNDE VOY» (estilo Minecraft)
   Arranca en el nivel 20 con 3/4 de barra. Cuando la terminal termina de escribir, salen
   orbes de experiencia de ella y vuelan a la barra; cada uno la llena un poco. Al llenarse se
   sube de nivel (20 → 21) y otra tanda de orbes la lleva hasta 7/8, que es como queda.
   Sin JS, o con «reducir movimiento», se ve ya en ese estado final: 21 y 7/8 de barra.
   Solo se mueven transform y opacity.
   ============================================================ */

const INICIO = .75;             // lo lleno del 20 al empezar
const FINAL = .875;             // lo lleno del 21 al terminar (el avance hacia el 22)
const ORBES_20 = 4, ORBES_21 = 7;
const EASE = 'cubic-bezier(.2,.75,.2,1)';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export function iniciarXP() {
  const xp = document.querySelector('.xp');
  const term = document.getElementById('term-body');
  if (!xp) return;
  // hasta aquí la barra estuvo invisible (ver .xp-listo en el CSS): así no se ve el 21
  // un instante antes de bajar a 20
  requestAnimationFrame(() => xp.classList.add('xp-listo'));
  if (!term || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fill = xp.querySelector('.xp-fill');
  const bar = xp.querySelector('.xp-bar');
  const lvl = xp.querySelector('.xp-lvl');
  const nivel = Number(lvl.textContent);

  // arranca un nivel abajo, con 3/4 de barra
  lvl.textContent = String(nivel - 1);
  fill.style.transform = `scaleX(${INICIO})`;

  let empezo = false;
  const empezar = () => {
    if (empezo) return;
    empezo = true;
    animar();
  };
  // al terminar de escribirse la terminal; si alguien pasa de largo, al verse la barra un rato
  document.addEventListener('terminal-listo', () => setTimeout(empezar, 350), { once: true });
  new IntersectionObserver(([e], obs) => {
    if (e.isIntersecting) { setTimeout(empezar, 6000); obs.disconnect(); }
  }, { threshold: .6 }).observe(xp);

  async function animar() {
    let lleno = INICIO;
    const llenar = (p, ms = 260) => {
      lleno = p;
      fill.animate([{ transform: getComputedStyle(fill).transform }, { transform: `scaleX(${p})` }], { duration: ms, easing: 'steps(4, end)' });
      fill.style.transform = `scaleX(${p})`;
    };

    // los orbes salen de la parte de abajo de la terminal y caen en arco a la punta de la barra;
    // cada tanda la lleva de «desde» a «hasta»
    const tanda = (n, desde, hasta) => {
    const origen = term.getBoundingClientRect(), caja = xp.getBoundingClientRect(), b = bar.getBoundingClientRect();
    const llegadas = [];
    for (let i = 0; i < n; i++) {
      const meta = desde + (hasta - desde) * (i + 1) / n;
      const orbe = document.createElement('span');
      orbe.className = 'xp-orbe';
      xp.append(orbe);
      const x0 = origen.left - caja.left + origen.width * (.15 + Math.random() * .7);
      const y0 = origen.bottom - caja.top - 30 - Math.random() * 60;
      const destino = () => [b.left - caja.left + b.width * Math.min(1, meta) - 4, b.top - caja.top + 1];
      const [x1, y1] = destino();
      const xm = (x0 + x1) / 2 + (Math.random() - .5) * 120, ym = Math.min(y0, y1) - 40 - Math.random() * 50;
      const a = orbe.animate([
        { transform: `translate(${x0}px,${y0}px) scale(0)`, opacity: 0 },
        { transform: `translate(${x0}px,${y0}px) scale(1.2)`, opacity: 1, offset: .12 },
        { transform: `translate(${xm}px,${ym}px) scale(1)`, opacity: 1, offset: .55 },
        { transform: `translate(${x1}px,${y1}px) scale(.6)`, opacity: .9 },
      ], { duration: 900 + Math.random() * 250, delay: i * 140, easing: 'cubic-bezier(.45,0,.4,1)', fill: 'forwards' });
      llegadas.push(a.finished.then(() => {
        orbe.remove();
        llenar(Math.max(lleno, meta));
        fill.animate([{ filter: 'brightness(1.8)' }, { filter: 'brightness(1)' }], { duration: 260 });
      }));
    }
    return Promise.all(llegadas);
    };
    await tanda(ORBES_20, INICIO, 1);

    // sube de nivel: el número salta y brilla, la barra destella y vuelve a empezar
    await espera(220);
    lvl.textContent = String(nivel);
    lvl.animate([
      { transform: 'scale(1)', textShadow: getComputedStyle(lvl).textShadow },
      { transform: 'scale(1.55) translateY(-4px)', textShadow: '0 0 14px #b4f43c, 2px 0 0 #143b00, -2px 0 0 #143b00, 0 2px 0 #143b00, 0 -2px 0 #143b00', offset: .35 },
      { transform: 'scale(1)', textShadow: getComputedStyle(lvl).textShadow },
    ], { duration: 700, easing: EASE });
    bar.animate([{ filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }], { duration: 600 });
    await espera(380);
    fill.style.transform = 'scaleX(0)';
    lleno = 0;
    await espera(260);
    await tanda(ORBES_21, 0, FINAL);
  }
}
