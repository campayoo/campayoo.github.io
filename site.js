// Pablo Campayo Viñes · portfolio
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* idioma */
  const btnLang = $('#lang');
  const ponerIdioma = (l) => { root.lang = l; if (btnLang) btnLang.textContent = l === 'en' ? 'Español' : 'English'; try { localStorage.setItem('lang', l); } catch (e) {} };
  ponerIdioma(root.lang === 'en' ? 'en' : 'es');
  btnLang && btnLang.addEventListener('click', () => { ponerIdioma(root.lang === 'en' ? 'es' : 'en'); pedir(); });

  /* «Sobre mí»: cada palabra se enciende al bajar; lo que va entre corchetes sale en naranja */
  $$('[data-frase]').forEach((p) => {
    const txt = p.textContent.trim(); let naranja = false;
    p.innerHTML = txt.split(/\s+/).map((w) => {
      if (w.startsWith('[')) { naranja = true; w = w.slice(1); }
      let cierra = false; if (w.endsWith(']')) { cierra = true; w = w.slice(0, -1); }
      const s = `<span class="w${naranja ? ' n' : ''}">${w}</span>`;
      if (cierra) naranja = false;
      return s;
    }).join(' ');
  });

  /* apariciones */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.rev,.hito').forEach((e) => io.observe(e));

  /* aro de proyectos */
  const aro = $('#aro'), cartas = $$('.carta', aro), N = cartas.length, PASO = 34;
  const contador = $('#contador'), proy = $('.proy');
  cartas.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', c.getAttribute('aria-label'));
    b.addEventListener('click', () => scrollTo({ top: proy.offsetTop + (proy.offsetHeight - innerHeight) * (i / (N - 1)) + 2, behavior: calma ? 'auto' : 'smooth' }));
    contador.appendChild(b);
  });
  const puntos = $$('button', contador);

  const sobre = $('.sobre'), linea = $('.linea-t'), llena = $('.llena'), bola = $('.bola'), barra = $('.prog');
  const enlaces = $$('.bar nav a'), secciones = enlaces.map((a) => $(a.getAttribute('href')));
  let rot = 0, activa = -1, pendiente = false;
  const lim = (v) => Math.min(1, Math.max(0, v));

  function pintar() {
    pendiente = false;
    const y = scrollY, H = innerHeight, W = innerWidth, movil = W < 860;
    barra.style.transform = `scaleX(${lim(y / (root.scrollHeight - H))})`;
    if (y < H * 1.2) bola.style.transform = `translate3d(0,${(y * 0.35).toFixed(1)}px,0) scale(${(1 + (y / H) * 0.25).toFixed(3)})`;

    // sobre mí
    const fr = $('[data-frase]:not([hidden])' + (root.lang === 'en' ? '.en' : '.es'));
    if (fr) {
      const ps = $$('.w', fr), s = lim((y - sobre.offsetTop + H * 0.3) / (sobre.offsetHeight - H * 0.6));
      const k = Math.round(s * ps.length * 1.1); ps.forEach((w, i) => w.classList.toggle('on', i < k));
    }
    // línea de la trayectoria
    const r = linea.getBoundingClientRect();
    llena.style.transform = `scaleY(${lim((H * 0.7 - r.top) / r.height).toFixed(4)})`;

    // aro
    if (!calma) {
    const p = lim((y - proy.offsetTop) / (proy.offsetHeight - H));
    const meta = -p * (N - 1) * PASO;
    rot += (meta - rot) * (calma ? 1 : 0.12);
    if (Math.abs(meta - rot) < 0.01) rot = meta;
    const R = movil ? 560 : 900, base = movil ? 0.78 : 1;
    cartas.forEach((c, i) => {
      const a = i * PASO + rot, ar = (a * Math.PI) / 180, abs = Math.abs(a);
      if (abs > 95) { c.style.opacity = 0; return; }
      const cerca = Math.max(0, 1 - abs / PASO);
      const x = Math.sin(ar) * R, z = -Math.cos(ar) * R + R * 0.95 + cerca * 60;
      c.style.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${(-a).toFixed(2)}deg) scale(${(base * (1 + 0.16 * cerca * cerca)).toFixed(3)})`;
      c.style.opacity = (1 - Math.max(0, abs - 55) / 35).toFixed(3);
      c.style.zIndex = 100 - Math.round(abs);
    });
    const i = Math.min(N - 1, Math.max(0, Math.round(-rot / PASO)));
    if (i !== activa) {
      activa = i;
      cartas.forEach((c, k) => { c.classList.toggle('activa', k === i); c.inert = k !== i; });
      puntos.forEach((b, k) => b.toggleAttribute('aria-current', k === i));
    }
    if (rot !== meta) pedir();   // el aro sigue girando hasta llegar
    }
    // sección actual en el menú
    let cur = -1; secciones.forEach((s, k) => { if (s && s.getBoundingClientRect().top < H * 0.45) cur = k; });
    enlaces.forEach((a, k) => a.toggleAttribute('aria-current', k === cur));

  }
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  pintar();
  if (calma) cartas.forEach((c) => { c.inert = false; c.classList.add('activa'); });
})();
