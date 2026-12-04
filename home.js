// Portada: el scroll de los proyectos, copiado del de YAAS.
// 1) hero con palabra gigante, tarjetas que entran volando, carrusel en fila y sala del proyecto.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) return;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const suave = (x) => x * x * (3 - 2 * x);
  const ir = (y) => (window.__suave ? window.__suave.to(y) : scrollTo({ top: y, behavior: 'smooth' }));
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mezcla = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;

  /* ---------- 1 · como en YAAS: hero → tarjetas volando → fila → sala del proyecto ---------- */
  const proy = $('.proyectos'), yaas = $('.yaas'), esc = $('.yaas-escena'), latasCaja = $('.latas');
  const latas = $$('.lata'), detalles = $$('.detalle'), eligeBtns = $$('[data-elige]');
  const COLORES = JSON.parse(proy.dataset.colores), CLAROS = JSON.parse(proy.dataset.claros);
  const NL = latas.length;
  let actual = 0;
  const VUELO = [[-0.36, 0.95, -38], [-0.12, 1.25, 24], [0.06, 1.05, -14], [0.24, 1.35, 36], [0.4, 1.1, -26]];
  const lerp = (a, b, t) => a + (b - a) * t;
  function pintarYaas() {
    const r = yaas.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const d = -r.top / innerHeight, W = innerWidth, H = innerHeight, movil = W < 900;
    const h = suave(clamp((d - 0.35) / 0.65));            // el hero se va
    const f = clamp((d - 0.35) / 1.15);                    // las tarjetas vuelan y se colocan
    const fila = suave(clamp((d - 1.15) / 0.4)) * (1 - suave(clamp((d - 2.9) / 0.35)));
    const e = suave(clamp((d - 2.9) / 0.8));               // la central crece: sala del proyecto (la fila se queda un buen rato antes)
    esc.style.setProperty('--h', h.toFixed(4));
    esc.style.setProperty('--f', suave(clamp((d - 0.55) / 0.8)).toFixed(4));
    esc.style.setProperty('--fila', fila.toFixed(4));
    esc.style.setProperty('--flechas', (fila * (movil ? 0 : 1)).toFixed(4));
    esc.style.setProperty('--det', suave(clamp((d - 3.25) / 0.45)).toFixed(4));
    esc.classList.toggle('con-flechas', fila > 0.6);
    esc.classList.toggle('en-detalle', e > 0.7);
    const sp = movil ? W * 0.3 : Math.min(250, W * 0.18);
    const escala = movil ? Math.min(1.25, (H * 0.36) / 256) : Math.min(1.85, (H * 0.74) / 370);
    latas.forEach((el, i) => {
      const k = ((i - actual) % NL + NL + Math.floor(NL / 2)) % NL - Math.floor(NL / 2);
      const fi = suave(clamp(f * 1.35 - i * 0.07));
      const v = VUELO[i % VUELO.length];
      // vuelo → fila
      let x = lerp(v[0] * W, k * sp, fi), y = lerp(v[1] * H, 0, fi), rot = lerp(v[2], k * 3, fi);
      let sc = lerp(1.7, k === 0 ? 1.15 : 0.86, fi), op = 1;
      // fila → sala del proyecto
      if (k === 0) {
        x = lerp(x, movil ? 0 : W * 0.21, e); y = lerp(y, movil ? -H * 0.24 : H * 0.0, e); rot = lerp(rot, 8, e); sc = lerp(sc, escala, e);
      } else {
        x = lerp(x, k * sp + Math.sign(k) * W * 0.75, e); op = 1 - e;
      }
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      el.style.opacity = op.toFixed(3);
      el.style.zIndex = 10 - Math.abs(k);
      el.dataset.k = k;
    });
  }
  latas.forEach((el, i) => el.style.setProperty('--n', i));
  function elegir(i) {
    const antes = latas.map((el) => +(el.dataset.k || 0));
    actual = (i + NL) % NL;
    // las que dan la vuelta de un extremo al otro no cruzan por delante: aparecen por el otro lado
    latas.forEach((el, n) => { const k = ((n - actual) % NL + NL + Math.floor(NL / 2)) % NL - Math.floor(NL / 2); el.classList.toggle('salta', Math.abs(k - antes[n]) > 2); });
    latasCaja.classList.add('cambiando');
    clearTimeout(elegir.t); elegir.t = setTimeout(() => { latasCaja.classList.remove('cambiando'); latas.forEach((el) => el.classList.remove('salta')); }, 850);
    esc.style.setProperty('--color', COLORES[actual]); esc.style.setProperty('--claro', CLAROS[actual]);
    detalles.forEach((el, k) => el.classList.toggle('activo', k === actual));
    eligeBtns.forEach((b, k) => b.toggleAttribute('aria-current', k === actual));
    pintarYaas();
  }
  $$('[data-paso]').forEach((b) => b.addEventListener('click', () => elegir(actual + +b.dataset.paso)));
  eligeBtns.forEach((b) => b.addEventListener('click', () => elegir(+b.dataset.elige)));
  latas.forEach((el, i) => el.addEventListener('click', () => elegir(i)));
  $$('[data-ver-proyectos]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); ir(yaas.getBoundingClientRect().top + scrollY + innerHeight * 2.2); }));
  elegir(0);
  // carrusel automático mientras la fila está en pantalla; se para al pasar el ratón o justo después de un clic
  let ultimoClic = 0, encima = false;
  esc.addEventListener('pointerenter', () => { encima = true; }); esc.addEventListener('pointerleave', () => { encima = false; });
  $$('[data-paso],[data-elige],.lata').forEach((b) => b.addEventListener('click', () => { ultimoClic = performance.now(); }));
  setInterval(() => {
    if (document.hidden || encima || performance.now() - ultimoClic < 6000) return;
    if (esc.classList.contains('con-flechas') && !esc.classList.contains('en-detalle')) elegir(actual + 1);
  }, 2600);

  /* ---------- 2 · escenas apiladas ---------- */
  const escSec = $('.escenas'), escenas = $$('.escena');
  const ke = escenas.length;
  escSec.style.height = `${(ke + 1.5) * 100}vh`;
  function pintarEscenas() {
    const r = escSec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const z = -r.top / innerHeight;
    escenas.forEach((c, j) => {
      let tf;
      if (j === 0) {
        const e = suave(clamp((z + 0.35) / 1.1));
        const sx = 0.24 + 0.76 * e;
        tf = `scale(${sx.toFixed(4)})`;
        c.style.borderRadius = `${(28 / sx).toFixed(1)}px`;
      } else {
        const e = suave(clamp(z - j + 0.15));
        tf = `translateY(${((1 - e) * 104).toFixed(2)}%)`;
      }
      const sig = j < ke - 1 ? suave(clamp(z - j)) : 0;
      if (j > 0 || sig > 0) tf += ` scale(${(1 - sig * 0.07).toFixed(4)})`;
      c.style.transform = tf;
      c.querySelector('img').style.filter = sig > 0 ? `brightness(${(1 - sig * 0.45).toFixed(3)})` : '';
      c.style.zIndex = j + 1;
    });
  }

  let pendiente = false;
  const pintar = () => { pendiente = false; pintarYaas(); pintarEscenas(); };
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  pintar();
})();
