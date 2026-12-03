// Portada: el paseo por las puertas, el menú a pantalla completa y las cifras
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const suave = (x) => x * x * (3 - 2 * x);

  /* ----- el viaje: la sección mide n × 1,7 pantallas; el escenario se queda fijo y los mundos se suceden ----- */
  const viaje = $('.viaje'), mundos = $$('[data-mundo]'), rutas = $$('.ruta a'), barra = $('.ruta-barra');
  const n = mundos.length;
  let pendiente = false;
  function pintar() {
    pendiente = false;
    const r = viaje.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    const p = clamp(-r.top / (r.height - vh)) * n;          // 0 … n
    mundos.forEach((m, i) => {
      const d = p - i;
      const e = i === 0 ? 1 : suave(clamp((d + 0.3) / 0.3)); // llega desde el fondo
      const sa = i === n - 1 ? 0 : suave(clamp((d - 0.7) / 0.3)); // pasa a tu lado y se queda atrás
      m.style.setProperty('--e', e.toFixed(4));
      m.style.setProperty('--s', sa.toFixed(4));
      m.style.setProperty('--l', clamp(d).toFixed(4));
      m.style.zIndex = n - i;
      m.classList.toggle('vivo', e > 0.001 && sa < 0.999);
    });
    const actual = Math.min(n - 1, Math.floor(p + 0.15));
    rutas.forEach((a, i) => (i === actual ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    barra?.style.setProperty('--avance', (p / n).toFixed(4));
  }
  if (viaje && n) {
    viaje.style.setProperty('--n', n);
    if (!calm) {
      const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
      addEventListener('scroll', pedir, { passive: true });
      addEventListener('resize', pedir);
      pintar();
      // la ruta lleva a cada mundo
      rutas.forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        const k = +a.dataset.ir, alto = viaje.offsetHeight - innerHeight;
        scrollTo({ top: viaje.offsetTop + ((k + 0.35) / n) * alto, behavior: 'smooth' });
      }));
    } else mundos.forEach((m) => m.classList.add('vivo'));
  }

  /* ----- menú a pantalla completa ----- */
  const btn = $('#menu-btn'), menu = $('#menu');
  if (btn && menu) {
    $$('.menu-nav a', menu).forEach((a, i) => a.style.setProperty('--i', i));
    const abrir = (si) => {
      btn.setAttribute('aria-expanded', si);
      document.body.classList.toggle('menu-abierto', si);
      if (si) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('abierto')); setTimeout(() => $('.menu-nav a', menu)?.focus(), 250); }
      else { menu.classList.remove('abierto'); setTimeout(() => { if (!menu.classList.contains('abierto')) menu.hidden = true; }, calm ? 0 : 600); btn.focus(); }
    };
    btn.addEventListener('click', () => abrir(btn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') abrir(false); });
  }

  /* ----- las cifras cuentan hacia arriba una vez, al verse ----- */
  const cifras = $$('.cifra b[data-n]');
  if (!calm && cifras.length) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, n = +el.dataset.n, t0 = performance.now(), dur = 1100 + Math.min(n, 400) * 1.5;
      const paso = (t) => { const k = clamp((t - t0) / dur); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); };
      el.textContent = '0'; requestAnimationFrame(paso);
    }), { threshold: 0.6 });
    cifras.forEach((c) => io.observe(c));
  }
})();
