// Medidor de fps para revisar el rendimiento en cualquier dispositivo, y de lo que manda la rueda
// (o el touchpad) en cada movimiento, para comparar navegadores y configuraciones. Solo aparece
// si la dirección lleva ?fps (por ejemplo /portafolio/?fps). Traído de Kuroi.

const LENTO_MS = 20; // un cuadro de más de 20 ms ya no es 60 fps

export function iniciarMedidor() {
  const caja = document.createElement('div');
  caja.style.cssText =
    'position:fixed;left:8px;top:8px;z-index:9999;padding:6px 8px;border-radius:4px;' +
    'background:rgba(0,0,0,.8);font:12px/1.4 ui-monospace,monospace;pointer-events:none;white-space:pre';
  document.body.append(caja);

  let tiempos: number[] = [];
  let ultimo = performance.now();
  const cuadro = (t: number) => {
    tiempos.push(t - ultimo);
    ultimo = t;
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);

  let rueda = '';
  window.addEventListener(
    'wheel',
    (e) => {
      rueda = `
rueda ${Math.round(e.deltaY)} px · modo ${e.deltaMode}`;
    },
    { passive: true },
  );

  window.setInterval(() => {
    if (!tiempos.length) return;
    const promedio = tiempos.reduce((a, b) => a + b, 0) / tiempos.length;
    const lentos = tiempos.filter((t) => t > LENTO_MS).length;
    caja.textContent = `${Math.round(1000 / promedio)} fps\npeor ${Math.max(...tiempos).toFixed(0)} ms · lentos ${lentos}${rueda}`;
    caja.style.color = lentos > 1 ? '#ffcc00' : '#33ff66';
    tiempos = [];
  }, 1000);
}
