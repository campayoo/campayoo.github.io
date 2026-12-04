// Portada: el scroll de los proyectos, copiado del de YAAS.
// 1) salas de color (una por proyecto) que cambian al bajar, 2) lámina blanca con un carrusel en arco,
// 3) escenas a pantalla completa que se apilan.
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

  /* ---------- 1 · salas ---------- */
  const salasSec = $('.salas'), escenaS = $('.salas-escena'), salas = $$('.sala'), botones = $$('[data-ir-sala]');
  const n = salas.length;
  const colores = salas.map((s) => hex(getComputedStyle(s).getPropertyValue('--c').trim()));
  const rangoSalas = () => salasSec.offsetHeight - 2 * innerHeight;
  function pintarSalas() {
    const r = salasSec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const crudo = clamp(-r.top / rangoSalas()) * (n - 1);
    const i = Math.min(n - 2, Math.floor(crudo)), f = crudo - i;
    const pos = i + suave(clamp((f - 0.3) / 0.4));
    salas.forEach((s, j) => {
      const d = pos - j, ad = Math.abs(d);
      s.style.setProperty('--d', d.toFixed(4));
      s.style.setProperty('--ad', Math.min(1, ad).toFixed(4));
      s.style.setProperty('--t', clamp(1 - ad * 1.7).toFixed(4));
      s.style.setProperty('--a', clamp(1 - ad).toFixed(4));
      s.classList.toggle('viva', ad < 1);
    });
    const a = Math.floor(pos), b = Math.min(n - 1, a + 1);
    escenaS.style.background = mezcla(colores[a], colores[b], pos - a);
    const actual = Math.round(pos);
    botones.forEach((bt, k) => bt.toggleAttribute('aria-current', k === actual));
  }
  botones.forEach((bt) => bt.addEventListener('click', (e) => {
    e.preventDefault();
    ir(salasSec.offsetTop + rangoSalas() * (+bt.dataset.irSala / (n - 1)) + 2);
  }));

  /* ---------- 2 · lámina con carrusel en arco ---------- */
  const lamina = $('.lamina'), anillo = $('.arco-anillo'), cartas = $$('.arco-carta');
  const PASO = 15, m = cartas.length;
  cartas.forEach((c, k) => c.style.setProperty('--i', k));
  function pintarArco() {
    const r = lamina.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const q = clamp(-r.top / (lamina.offsetHeight - innerHeight));
    const giro = -(1.5 + q * (m - 4)) * PASO;
    anillo.style.setProperty('--giro', giro.toFixed(2) + 'deg');
    cartas.forEach((c, k) => {
      const ang = Math.abs(k * PASO + giro);
      c.style.opacity = clamp((64 - ang) / 12).toFixed(3);
      c.style.visibility = ang > 64 ? 'hidden' : 'visible';
    });
  }

  /* ---------- 3 · escenas apiladas ---------- */
  const escSec = $('.escenas'), escenas = $$('.escena');
  const k = escenas.length;
  escSec.style.height = `${(k + 1.5) * 100}vh`;
  function pintarEscenas() {
    const r = escSec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const z = -r.top / innerHeight;           // pantallas recorridas desde que la sección toca arriba
    escenas.forEach((c, j) => {
      let tf;
      if (j === 0) {
        const e = suave(clamp((z + 0.35) / 1.1));   // la primera crece desde el tamaño de una carta
        const sx = 0.24 + 0.76 * e;
        tf = `scale(${sx.toFixed(4)})`;
        c.style.borderRadius = `${(28 / sx).toFixed(1)}px`;
      } else {
        const e = suave(clamp(z - j + 0.15));
        tf = `translateY(${((1 - e) * 104).toFixed(2)}%)`;
      }
      const siguiente = j < k - 1 ? suave(clamp(z - j)) : 0;   // la que queda debajo se hunde un poco
      if (j > 0 || siguiente > 0) tf += ` scale(${(1 - siguiente * 0.07).toFixed(4)})`;
      c.style.transform = tf;
      c.querySelector('img').style.filter = siguiente > 0 ? `brightness(${(1 - siguiente * 0.45).toFixed(3)})` : '';
      c.style.zIndex = j + 1;
    });
  }

  let pendiente = false;
  const pintar = () => { pendiente = false; pintarSalas(); pintarArco(); pintarEscenas(); };
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  pintar();
})();
