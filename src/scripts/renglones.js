/* ============================================================
   RENGLONES DE SISTEMAS (opción para comparar con el carrusel: ?renglones)
   Los proyectos en renglones a todo lo ancho, con número grande, título, una línea y la
   cifra. Con el scroll, cada renglón se despliega desde la línea de arriba, como una hoja
   que se abre (idea de Graphic Hunters), y la línea se dibuja de izquierda a derecha.
   Al pasar encima, el número se enciende y el título se recorre; al tocarlo, la tarjeta
   completa da la vuelta y se abre en grande (src/scripts/carta.js).
   Los renglones se arman con las mismas tarjetas de la página: el contenido no se repite.
   ============================================================ */
import { prepararCarta } from './carta.js';

const FLECHA = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M4 4h10M4 4v10M4 4l10.5 10.5"/></svg>';

export function iniciarRenglones() {
  const cg = document.getElementById('case-grid');
  if (!cg) return;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const abre = prepararCarta();
  const lista = document.createElement('ol');
  lista.className = 'renglones';
  [...cg.children].forEach((c, i) => {
    const li = document.createElement('li');
    li.className = 'renglon';
    li.innerHTML = `<button type="button" class="renglon-panel"><span class="renglon-num"><span></span><small></small></span><span class="renglon-texto"><span class="renglon-titulo"></span><span class="renglon-linea"></span></span><span class="renglon-cifra"><b></b><small></small></span><span class="renglon-flecha">${FLECHA}</span></button>`;
    const $ = (s) => li.querySelector(s);
    const texto = (s) => c.querySelector(s)?.textContent.trim() || '';
    // la primera descripción que sea texto (no la lista de sitios ni la cifra)
    const dd = [...c.querySelectorAll('dd')].find((d) => !d.querySelector('ul,.metric'));
    $('.renglon-num span').textContent = String(i + 1).padStart(2, '0');
    $('.renglon-num small').textContent = texto('.num');
    $('.renglon-titulo').textContent = texto('h3');
    $('.renglon-linea').textContent = dd?.textContent.trim() || '';
    $('.renglon-cifra b').textContent = texto('.metric > span');
    $('.renglon-cifra small').textContent = texto('.metric small');
    const panel = $('.renglon-panel');
    panel.addEventListener('click', () => abre(c, panel));
    li._panel = panel;
    lista.append(li);
  });
  // el carrusel se esconde (su CSS le pone display: grid, así que «hidden» no alcanza)
  cg.style.display = 'none';
  document.querySelector('.case-nav')?.style.setProperty('display', 'none');
  cg.after(lista);
  if (reducido) return;

  /* ---------- se despliegan con el scroll ---------- */
  const renglones = [...lista.children];
  let pedido = false;
  const pinta = () => {
    pedido = false;
    const h = innerHeight;
    // primero se mide todo y después se escribe: así no se recalcula la página a cada renglón
    const tops = renglones.map((r) => r.getBoundingClientRect().top);
    renglones.forEach((r, n) => {
      // 0 cuando el renglón asoma por abajo; 1 cuando ya subió un tercio de la pantalla
      const p = Math.max(0, Math.min(1, (h * .98 - tops[n]) / (h * .32)));
      if (p === r._p) return;
      r._p = p;
      r.style.setProperty('--p', p.toFixed(3));
      const q = 1 - (1 - p) ** 3;                    // se abre rápido y se asienta suave
      r._panel.style.transform = p >= 1 ? '' : `perspective(900px) rotateX(${(-88 * (1 - q)).toFixed(1)}deg)`;
      r._panel.style.opacity = Math.min(1, q * 1.4).toFixed(3);
    });
  };
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(pinta); } }, { passive: true });
  addEventListener('resize', pinta, { passive: true });
  pinta();
}
