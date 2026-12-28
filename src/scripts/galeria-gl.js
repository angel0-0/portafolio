/* ============================================================
   GALERÍA EN WEBGL (la que se usa; el acomodo, el mando y el visor son los de galeria.js)
   Todas las fotos se dibujan en un solo lienzo, en la tarjeta de video. Cada foto es una
   tira de 24 franjas, y cada franja se aleja según qué tan a la orilla esté: la foto se
   dobla de verdad sobre la curva (la orilla de afuera queda más chica que la de adentro).
   El estirón y la inclinación de la velocidad también se hacen ahí. Esquinas redondeadas
   en el sombreador. Sin librerías: WebGL directo.
   Basado en la idea de la galería circular infinita de Codrops (Luis Bizarro, MIT).
   ============================================================ */
import { PERSPECTIVA, U_MAX } from './galeria.js';

// cuánto se alejan las orillas. En pc, la curva marcada y las orillas planas (el tope U_MAX);
// en celular, un cilindro más abierto: con la pantalla angosta, la curva fuerte se veía tambor
const fondoPara = (w) => (w <= 760 ? 200 : 420);
const FRANJAS = 24;

const VERTICES = `
attribute vec2 a;
uniform vec2 uVista;   // ancho y alto del lienzo, en px
uniform vec4 uCaja;    // centro (x, y desde la mitad) y tamaño de la foto, en px
uniform vec2 uVel;     // estirón e inclinación (tangente)
uniform vec2 uCurva;   // perspectiva y fondo
varying vec2 vUv;
void main(){
  vec2 p = vec2((a.x - .5) * uCaja.z * uVel.x, (a.y - .5) * uCaja.w);
  p.x += p.y * uVel.y;
  p += vec2(uCaja.x, uVista.y * .5 + uCaja.y);
  float cx = uVista.x * .5;
  float u = clamp((p.x - cx) / cx, -${U_MAX.toFixed(2)}, ${U_MAX.toFixed(2)});
  float k = uCurva.x / (uCurva.x + u * u * uCurva.y);
  vec2 s = vec2(cx + (p.x - cx) * k, uVista.y * .5 + (p.y - uVista.y * .5) * k);
  gl_Position = vec4(s.x / uVista.x * 2. - 1., 1. - s.y / uVista.y * 2., 0., 1.);
  vUv = a;
}`;
const PIXELES = `
precision mediump float;
uniform sampler2D uTex;
uniform vec2 uTam;
varying vec2 vUv;
void main(){
  vec2 q = abs(vUv - .5) * uTam - (uTam * .5 - 8.);
  float d = length(max(q, 0.)) - 8.;
  float a = clamp(.5 - d, 0., 1.);
  gl_FragColor = vec4(texture2D(uTex, vUv).rgb, 1.) * a;
}`;

export function pintorGL(tira) {
  const lienzo = document.createElement('canvas');
  lienzo.className = 'tira-gl';
  lienzo.setAttribute('aria-hidden', 'true');
  const op = { alpha: true, premultipliedAlpha: true, antialias: true };
  const gl = lienzo.getContext('webgl2', op) || lienzo.getContext('webgl', op);
  if (!gl) return null;
  const gl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

  const sombreador = (tipo, src) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  // todo lo que vive en la tarjeta de video. Se vuelve a armar si el navegador la suelta y la
  // regresa (pasa en celulares, al volver de otra app): sin esto la galería se quedaba en negro
  let U, vacia;
  const arma = () => {
    const prog = gl.createProgram();
    gl.attachShader(prog, sombreador(gl.VERTEX_SHADER, VERTICES));
    gl.attachShader(prog, sombreador(gl.FRAGMENT_SHADER, PIXELES));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    U = {};
    for (const n of ['uVista', 'uCaja', 'uVel', 'uCurva', 'uTam', 'uTex']) U[n] = gl.getUniformLocation(prog, n);

    // la tira de franjas: pares de puntos arriba y abajo, de izquierda a derecha
    const v = new Float32Array((FRANJAS + 1) * 4);
    for (let i = 0; i <= FRANJAS; i++) v.set([i / FRANJAS, 0, i / FRANJAS, 1], i * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(U.uTex, 0);
    vacia = textura(null);
    return true;
  };

  /* ---------- texturas: una por foto, se suben cuando la imagen ya está decodificada ---------- */
  const textura = (fuente) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (fuente) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([24, 20, 22, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // con WebGL 2 se hacen versiones reducidas: las fotos chicas de atrás no se ven granuladas
    if (fuente && gl2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  };
  if (!arma()) return null;
  const texturas = new Map();
  let pedir = () => {};
  const prepara = (src) => {
    let t = texturas.get(src);
    if (!t) {
      t = { tex: null };
      const im = new Image();
      im.src = src;
      t.lista = im.decode().then(() => { t.tex = textura(im); pedir(); }).catch(() => {});
      texturas.set(src, t);
    }
    return t.lista;
  };
  const tex = (s) => texturas.get(s.src)?.tex || texturas.get(s.f.chica)?.tex || vacia;

  /* ---------- medidas, proyección (para saber qué foto se toca) y dibujo ---------- */
  let W = 0, H = 0, fondo = 420, ultimas = [], flotando = null;
  const proyecta = (x, y) => {
    const cx = W / 2, u = Math.max(-U_MAX, Math.min(U_MAX, (x - cx) / cx)), k = PERSPECTIVA / (PERSPECTIVA + u * u * fondo);
    return [cx + (x - cx) * k, H / 2 + y * k];
  };
  const cajaLocal = (s) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const x of [s.x, s.x + s.w / 2, s.x + s.w]) for (const y of [s.y - s.h / 2, s.y + s.h / 2]) {
      const [a, b] = proyecta(x, y);
      x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b);
    }
    return { x0, y0, x1, y1 };
  };
  const enPunto = (e) => {
    const r = lienzo.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    for (const c of ultimas) for (const s of c.fila) {       // de adelante hacia atrás
      const b = cajaLocal(s);
      if (px >= b.x0 && px <= b.x1 && py >= b.y0 && py <= b.y1) return s;
    }
    return null;
  };

  const medida = (w, h) => {
    W = w; H = h; fondo = fondoPara(w);
    gl.uniform2f(U.uCurva, PERSPECTIVA, fondo);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = Math.round(w * dpr);
    lienzo.height = Math.round(h * dpr);
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    if (!lienzo.isConnected) tira.prepend(lienzo);
  };
  lienzo.addEventListener('webglcontextlost', (e) => e.preventDefault());   // así el navegador la regresa
  lienzo.addEventListener('webglcontextrestored', () => {
    texturas.clear();
    if (!arma()) return;
    medida(W, H);
    for (const c of ultimas) for (const s of c.fila) { prepara(s.f.chica); prepara(s.src); }
    pedir();
  });

  return {
    fondo: fondoPara,
    a30: false,                    // en la tarjeta de video aguanta los 60 fps
    nuevo(s) { s.zoom = 1; },
    muestra() {},
    pon(s) { prepara(s.src); },
    cambia() { pedir(); },
    prepara,
    conecta(fn) { pedir = fn; },
    medida,
    dibuja(activas, { e, estira, incl }) {
      ultimas = activas;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uVista, W, H);
      gl.uniform2f(U.uVel, e ? estira : 1, e ? Math.tan(incl * Math.PI / 180) : 0);
      let sigue = false;
      for (let k = activas.length - 1; k >= 0; k--) for (const s of activas[k].fila) {
        // la foto bajo el ratón crece un poco, suave
        const meta = s === flotando ? 1.04 : 1;
        s.zoom += (meta - s.zoom) * .25;
        if (Math.abs(meta - s.zoom) > .002) sigue = true; else s.zoom = meta;
        gl.uniform4f(U.uCaja, s.x + s.w / 2, s.y, s.w * s.zoom, s.h * s.zoom);
        gl.uniform2f(U.uTam, s.w * s.zoom, s.h * s.zoom);
        gl.bindTexture(gl.TEXTURE_2D, tex(s));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (FRANJAS + 1) * 2);
      }
      if (sigue) pedir();
    },
    caja(s) {
      const r = lienzo.getBoundingClientRect(), b = cajaLocal(s);
      return { left: r.left + b.x0, top: r.top + b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
    },
    visible: (s) => ultimas.some((c) => c.fila.includes(s)),
    toca: enPunto,
    flota(e) {
      const s = e ? enPunto(e) : null;
      if (s === flotando) return;
      flotando = s;
      tira.style.cursor = s ? 'pointer' : '';
      pedir();
    },
    // con teclado, la galería entera tiene el foco y Enter abre la foto de adelante más al centro
    teclado(e, activas) {
      if (e.target !== tira) return null;
      let mejor = null, d = Infinity;
      for (const s of activas[0].fila) { const x = Math.abs(s.x + s.w / 2 - W / 2); if (x < d) { d = x; mejor = s; } }
      return mejor;
    },
    foco: () => tira,
    entrada() { tira.tabIndex = 0; },
  };
}
