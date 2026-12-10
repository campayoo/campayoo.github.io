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

  /* portada: cada letra sube por separado */
  if (!calma) $$('.hero h1 .linea > span').forEach((sp, l) => {
    const t = sp.textContent; let k = l * 13;
    sp.innerHTML = t.split(' ').map((pal) => `<span class="pal">${[...pal].map((c) => `<span class="ch" style="--k:${k++}">${c}</span>`).join('')}</span>`).join(' ');
    sp.classList.add('partido');
  });
  const gira = $('[data-gira]');
  if (gira) { const bs = $$('b', gira); let g = 0; bs[0].classList.add('on');
    if (!calma) setInterval(() => { bs[g].classList.remove('on'); bs[g].classList.add('sale'); const prev = bs[g]; setTimeout(() => prev.classList.remove('sale'), 650); g = (g + 1) % bs.length; bs[g].classList.add('on'); }, 2200); }
  const flotas = $$('.flota img'); let mx = 0, my = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; pedir(); }, { passive: true });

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
  const bandas = $$('[data-banda]'), pista = $('[data-pista]'), stack = $('.stack'), zoomS = $('.zoom'), zoomT = $('[data-zoom]'), pasos = $$('.paso');
  let rot = 0, activa = -1, pendiente = false, yPrev = scrollY, vel = 0, desp = 0;
  const lim = (v) => Math.min(1, Math.max(0, v));

  function pintar() {
    pendiente = false;
    const y = scrollY, H = innerHeight, W = innerWidth, movil = W < 860;
    barra.style.transform = `scaleX(${lim(y / (root.scrollHeight - H))})`;
    if (y < H * 1.2) bola.style.transform = `translate3d(0,${(y * 0.35).toFixed(1)}px,0) scale(${(1 + (y / H) * 0.25).toFixed(3)})`;

    // capturas flotando en la portada
    if (y < H * 1.2) flotas.forEach((f) => { const k = +f.dataset.p; f.style.translate = `${(mx * 40 * k).toFixed(1)}px ${(my * 30 * k - y * k * 0.5).toFixed(1)}px`; });
    // franjas en bucle: avanzan con el scroll y un poco más rápido si bajas deprisa
    vel += ((y - yPrev) - vel) * 0.2; yPrev = y; desp += 0.6 + Math.abs(vel) * 0.35;
    bandas.forEach((b) => { const w = b.scrollWidth / 2, dir = +(b.dataset.banda || 1); b.style.transform = `translate3d(${(dir > 0 ? -(desp % w) : (desp % w) - w).toFixed(1)}px,0,0)`; });
    // stack: la fila de tarjetas se desliza en horizontal
    if (pista) { const p2 = lim((y - stack.offsetTop) / (stack.offsetHeight - H)), sobra = pista.scrollWidth - W + 48; pista.style.transform = `translate3d(${(-p2 * sobra).toFixed(1)}px,0,0)`; }
    // palabra gigante
    if (zoomT) { const p3 = lim((y - zoomS.offsetTop + H * 0.6) / (zoomS.offsetHeight)); zoomT.style.transform = `scale(${(0.35 + p3 * p3 * 3.2).toFixed(3)})`; zoomT.style.opacity = (p3 < 0.75 ? Math.min(1, p3 * 3) : 1 - (p3 - 0.75) * 4).toFixed(3); }
    // cómo trabajo: la tarjeta de abajo se encoge cuando la tapa la siguiente
    pasos.forEach((ps, i) => { const sig = pasos[i + 1]; if (!sig) return; const t = lim(1 - (sig.getBoundingClientRect().top - ps.getBoundingClientRect().top) / (H * 0.6)); ps.style.transform = `scale(${(1 - t * 0.06).toFixed(4)})`; ps.style.filter = `brightness(${(1 - t * 0.12).toFixed(3)})`; });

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
    const R = movil ? 520 : 760, base = Math.min(movil ? 0.8 : 1, Math.max(0.6, (H - 250) / 580));
    cartas.forEach((c, i) => {
      const a = i * PASO + rot, ar = (a * Math.PI) / 180, abs = Math.abs(a);
      if (abs > 95) { c.style.opacity = 0; return; }
      const cerca = Math.max(0, 1 - abs / PASO);
      const x = Math.sin(ar) * R * 1.05, z = -(1 - Math.cos(ar)) * R * 0.9 + cerca * 50;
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
  let bandasVistas = 0;   // las franjas solo se animan solas mientras se ven
  const ioB = new IntersectionObserver((es) => es.forEach((e) => { bandasVistas += e.isIntersecting ? 1 : -1; bandasVistas = Math.max(0, bandasVistas); }));
  bandas.forEach((b) => ioB.observe(b.parentElement));
  function bucle() { if (!calma && bandasVistas > 0 && document.visibilityState === 'visible') pedir(); requestAnimationFrame(bucle); }
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  pintar(); bucle();
  if (calma) cartas.forEach((c) => { c.inert = false; c.classList.add('activa'); });
})();

// ===== extras: carga, cursor, botones magnéticos, inclinación, títulos, fondo, terminal, GitHub, demo, casos de estudio, CV y formulario
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(pointer: fine)').matches;
  const es = () => root.lang !== 'en';

  /* pantalla de carga: cuenta de 0 a 100 mientras cargan imágenes y letras */
  const carga = $('#carga');
  if (carga) {
    if (calma || sessionStorage.getItem('visto')) { carga.remove(); }
    else {
      const n = $('#carga-n'), b = $('#carga-b'), t0 = performance.now(); let listo = false, v = 0;
      addEventListener('load', () => { listo = true; });
      const paso = () => {
        const t = performance.now() - t0, techo = listo ? 100 : Math.min(92, t / 18);
        v += (techo - v) * 0.12; const k = Math.round(v); n.textContent = k; b.style.width = k + '%';
        if (k >= 100 && t > 900) { carga.classList.add('fuera'); setTimeout(() => carga.remove(), 1100); try { sessionStorage.setItem('visto', 1); } catch (e) {} return; }
        if (t > 6000) listo = true;
        requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
  }

  /* cursor propio y botones magnéticos (solo con ratón) */
  if (fino && !calma) {
    const c = $('#cursor'), ct = $('#cursor-t'); let x = -100, y = -100, cx = x, cy = y;
    root.classList.add('con-cursor');
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const mover = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(mover); };
    mover();
    addEventListener('pointerover', (e) => {
      const carta = e.target.closest('.carta.activa,.repo,.cert'), link = e.target.closest('a,button,.ficha,input');
      c.classList.toggle('ver', !!carta && !e.target.closest('.btn'));
      c.classList.toggle('sobre', !!link && !c.classList.contains('ver'));
      ct.textContent = carta ? (es() ? 'Ver' : 'View') : '';
    });
    document.addEventListener('mouseleave', () => { c.style.opacity = 0; });
    document.addEventListener('mouseenter', () => { c.style.opacity = ''; });
    $$('.btn').forEach((bt) => {
      bt.addEventListener('pointermove', (e) => { const r = bt.getBoundingClientRect(); bt.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1)}px`; });
      bt.addEventListener('pointerleave', () => { bt.style.translate = ''; });
    });
    /* tarjetas que se inclinan hacia el ratón */
    $$('.sk,.tilt').forEach((t) => {
      t.classList.add('tilt');
      t.addEventListener('pointermove', (e) => { const r = t.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        t.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 8).toFixed(2)}deg) rotateY(${((px - 0.5) * 10).toFixed(2)}deg) translateY(-4px)`; t.style.setProperty('--mx', px * 100 + '%'); t.style.setProperty('--my', py * 100 + '%'); });
      t.addEventListener('pointerleave', () => { t.style.transform = ''; });
    });
  }

  /* títulos que se descifran al aparecer */
  const SIG = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789#$%&@';
  function descifrar(el) {
    $$('.es,.en', el).concat($$('.es,.en', el).length ? [] : [el]).forEach((sp) => {
      const fin = sp.textContent; let f = 0; const total = 22;
      const tick = () => { f++; sp.textContent = [...fin].map((ch, i) => (ch === ' ' || i < (f / total) * fin.length) ? ch : SIG[(Math.random() * SIG.length) | 0]).join(''); if (f < total) requestAnimationFrame(tick); else sp.textContent = fin; };
      tick();
    });
  }
  if (!calma) {
    const io = new IntersectionObserver((es2) => es2.forEach((e) => { if (e.isIntersecting) { descifrar(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
    $$('.tit').forEach((t) => io.observe(t));
  }

  /* el fondo cambia de color según la sección */
  const zonas = $$('[data-bg]');
  const fondo = () => { const m = innerHeight * 0.5; let bg = '#f6f1e7'; zonas.forEach((z) => { const r = z.getBoundingClientRect(); if (r.top < m && r.bottom > m) bg = z.dataset.bg; }); if (document.body.style.backgroundColor !== bg) document.body.style.backgroundColor = bg; };
  addEventListener('scroll', fondo, { passive: true }); fondo();

  /* caso de estudio: la tarjeta se expande y se abre la ficha completa del proyecto */
  const CASOS = {
    'Pauta': { img: 'img/pauta-planning.jpg', vivo: 'https://campayoo.github.io/EBAUTrainer/app/', cod: 'https://github.com/campayoo/EBAUTrainer', guia: 'proyectos/pauta.html',
      tipo: ['Aplicación web educativa', 'Educational web app'],
      res: ['Un profesor virtual que planifica cada día de estudio para la PAU valenciana.', 'A virtual teacher that plans every study day for the Valencian university entrance exam.'],
      prob: ['Preparar la PAU sin saber qué tocaba estudiar cada día ni cuánto quedaba por repasar.', 'Preparing for the exam without knowing what to study each day or how much was left.'],
      sol: ['Un planning que reparte las sesiones según la fecha del examen y el progreso real, con lecciones que se corrigen al momento y que funciona sin conexión.', 'A plan that spreads sessions around the exam date and real progress, with lessons marked instantly, and that works offline.'],
      papel: ['Todo el proyecto: idea, diseño, contenidos, programación y publicación.', 'The whole project: idea, design, content, code and publishing.'],
      tec: ['JavaScript', 'PWA', 'KaTeX', 'Service Worker', 'GitHub Pages'],
      cifras: [['133', 'lecciones', 'lessons'], ['PWA', 'instalable y sin conexión', 'installable, offline'], ['Varias', 'asignaturas', 'subjects']] },
    'SplitWallet': { img: 'img/sw-mundo.jpg', vivo: 'https://split-wallet-ten.vercel.app', cod: 'https://github.com/campayoo/SplitWallet', guia: 'proyectos/splitwallet.html',
      tipo: ['App móvil instalable', 'Installable mobile app'],
      res: ['Gastos personales y gastos de grupo en una sola app que se instala desde el navegador.', 'Personal and group expenses in one app that installs from the browser.'],
      prob: ['Llevar mis gastos y repartir los de un viaje entre amigos sin hojas de cálculo ni cuentas que no cuadran.', 'Tracking my spending and splitting trip costs with friends without spreadsheets or numbers that never add up.'],
      sol: ['Movimientos, presupuestos, huchas y grupos que calculan quién debe a quién con el menor número de pagos. Varias monedas, bloqueo con PIN o huella e informe mensual en PDF.', 'Transactions, budgets, savings goals and groups that work out who owes whom with the fewest payments. Multiple currencies, PIN or fingerprint lock and a monthly PDF report.'],
      papel: ['Diseño de la interfaz, base de datos local, lógica de reparto, pruebas y despliegue continuo.', 'Interface design, local database, settling logic, tests and continuous deployment.'],
      tec: ['React', 'TypeScript', 'Tailwind CSS', 'IndexedDB (Dexie)', 'Vite', 'Vitest', 'Vercel'],
      cifras: [['35', 'pruebas automáticas', 'automated tests'], ['18', 'monedas', 'currencies'], ['100 %', 'sin conexión', 'offline']] },
    'RummiKaos': { img: 'img/rk-partida.jpg', vivo: 'https://campayoo.github.io/RummiKaos/', cod: 'https://github.com/campayoo/RummiKaos', guia: 'proyectos/rummikaos.html',
      tipo: ['Videojuego multijugador', 'Multiplayer game'],
      res: ['Rummikub en 3D y en primera persona para jugar online con amigos.', 'First-person 3D Rummikub to play online with friends.'],
      prob: ['Jugar a Rummikub a distancia respetando unas reglas complejas, sin trampas involuntarias.', 'Playing Rummikub remotely with complex rules enforced, without accidental cheating.'],
      sol: ['Un servidor que valida cada jugada y sincroniza a los jugadores en tiempo real, con una mesa en 3D y minijuegos entre rondas.', 'A server that validates every move and keeps players in sync in real time, with a 3D table and minigames between rounds.'],
      papel: ['Motor de reglas, servidor en tiempo real, escena 3D y pruebas.', 'Rules engine, real-time server, 3D scene and tests.'],
      tec: ['Three.js', 'Node.js', 'Socket.IO', 'Vite'],
      cifras: [['43', 'pruebas de reglas', 'rule tests'], ['16', 'minijuegos', 'minigames'], ['4', 'jugadores a la vez', 'players at once']] },
    'Champions Elite': { img: null, vivo: null, cod: 'https://github.com/campayoo/ProyectoChampions', guia: 'proyectos/champions.html',
      tipo: ['Aplicación de escritorio · Java', 'Desktop application · Java'],
      res: ['Un simulador de la Champions League hecho en Java.', 'A Champions League simulator built in Java.'],
      prob: ['Poner en práctica la programación orientada a objetos con un proyecto grande y con pruebas.', 'Putting object-oriented programming into practice with a large, tested project.'],
      sol: ['Competición completa, mercado de fichajes y pizarra táctica en una aplicación de escritorio.', 'A full competition, transfer market and tactics board in a desktop application.'],
      papel: ['Modelo de clases, interfaz en Swing y pruebas unitarias.', 'Class model, Swing interface and unit tests.'],
      tec: ['Java 17', 'Swing', 'JUnit 5'],
      cifras: [['Java 17', 'POO', 'OOP'], ['JUnit 5', 'pruebas unitarias', 'unit tests'], ['Swing', 'escritorio', 'desktop']] },
    'EGG WARS': { img: 'img/eg-banner.jpg', vivo: 'https://campayoo.github.io/EggWars/', cod: 'https://github.com/campayoo/EggWars', guia: 'proyectos/eggwars.html',
      tipo: ['Videojuego en red', 'Network game'],
      res: ['Un shooter 3D multijugador para jugar con toda la clase.', 'A multiplayer 3D shooter to play with the whole class.'],
      prob: ['Montar partidas multijugador rápidas en el aula, en red local y también por internet.', 'Running quick multiplayer games in the classroom, over the local network and online.'],
      sol: ['Un servidor de partidas propio que sincroniza a los jugadores, con varios mapas en 3D y bots.', 'Its own game server that keeps players in sync, with several 3D maps and bots.'],
      papel: ['Servidor, sincronización en red, mapas y despliegue.', 'Server, network sync, maps and deployment.'],
      tec: ['Three.js', 'Node.js', 'Socket.IO', 'Render', 'Vercel'],
      cifras: [['3D', 'en el navegador', 'in the browser'], ['LAN', 'y online', 'and online'], ['Bots', 'para practicar', 'to practise']] },
  };
  const dlgCaso = $('#caso'), cuerpoCaso = $('#caso-c');
  const L2 = (a) => (es() ? a[0] : a[1]);
  function abrirCaso(nombre, color) {
    const c = CASOS[nombre]; if (!c || !dlgCaso) return false;
    const btn = (href, txt, cl = '') => href ? `<a class="btn ${cl}" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${txt}</a>` : '';
    cuerpoCaso.innerHTML = `<header class="caso-cab" style="--c:${color}"><small>${L2(c.tipo)}</small><h2 id="caso-t">${nombre}</h2><p>${L2(c.res)}</p></header>`
      + (c.img ? `<img class="caso-img" src="${c.img}" alt="">` : '')
      + `<div class="caso-cuerpo"><div class="caso-cifras">${c.cifras.map((x) => `<div><b>${x[0]}</b>${es() ? x[1] : x[2]}</div>`).join('')}</div>`
      + `<section><h3>${es() ? 'El problema' : 'The problem'}</h3><p>${L2(c.prob)}</p></section>`
      + `<section><h3>${es() ? 'La solución' : 'The solution'}</h3><p>${L2(c.sol)}</p></section>`
      + `<section><h3>${es() ? 'Mi papel' : 'My role'}</h3><p>${L2(c.papel)}</p></section>`
      + `<section><h3>${es() ? 'Tecnologías' : 'Technologies'}</h3><ul class="caso-tags">${c.tec.map((t) => `<li>${t}</li>`).join('')}</ul></section>`
      + `<div class="caso-bts">${btn(c.vivo, es() ? 'Probar' : 'Try it', 'd')}${btn(c.cod, es() ? 'Ver el código' : 'View the code')}${btn(c.guia, es() ? 'Guía completa' : 'Full guide')}</div></div>`;
    dlgCaso.showModal(); $('.caso-in', dlgCaso).scrollTop = 0; return true;
  }
  $$('[data-caso]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey) return;
    const carta = a.closest('.carta'), nombre = carta.getAttribute('aria-label'), color = getComputedStyle(carta).getPropertyValue('--c').trim();
    e.preventDefault();
    if (calma) { abrirCaso(nombre, color); return; }
    const r = carta.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'expande'; d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--c:${color}`;
    d.innerHTML = `<span>${nombre}</span>`; document.body.appendChild(d);
    requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('lleno')));
    setTimeout(() => { abrirCaso(nombre, color); d.style.opacity = 0; setTimeout(() => d.remove(), 400); }, 650);
  }));
  /* vista previa del CV */
  const dlgCv = $('#cvv'), marco = $('#cvv-f');
  $$('[data-ver-cv]').forEach((b) => b.addEventListener('click', () => {
    const url = es() ? 'cv/Pablo-Campayo-CV-es.pdf' : 'cv/Pablo-Campayo-CV-en.pdf';
    if (innerWidth < 700) { open(url, '_blank'); return; }   // en el móvil el PDF se abre mejor en su visor
    marco.src = url + '#view=FitH'; dlgCv.showModal();
  }));
  $$('dialog').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
  });
  /* formulario: con Formspree si está configurado; si no, abre el correo ya escrito */
  const formC = $('#form'), fmsg = $('#form-msg');
  formC && formC.addEventListener('submit', async (e) => {
    e.preventDefault(); let ok = true;
    $$('[required]', formC).forEach((i) => { const v = i.type === 'email' ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value) : i.value.trim() !== ''; i.setAttribute('aria-invalid', v ? 'false' : 'true'); ok = ok && v; });
    if (!ok) { fmsg.style.color = '#f87171'; fmsg.textContent = es() ? 'Revisa los campos marcados.' : 'Please check the highlighted fields.'; return; }
    const f = new FormData(formC), id = formC.dataset.formspree;
    if (id) {
      try { const r = await fetch(`https://formspree.io/f/${id}`, { method: 'POST', body: f, headers: { Accept: 'application/json' } }); if (!r.ok) throw 0;
        formC.reset(); fmsg.style.color = ''; fmsg.textContent = es() ? 'Mensaje enviado. Te responderé pronto.' : 'Message sent. I’ll get back to you soon.'; return; } catch (err) { /* sigue con el correo */ }
    }
    const asunto = encodeURIComponent((es() ? 'Contacto desde el portfolio · ' : 'Portfolio contact · ') + f.get('nombre') + (f.get('empresa') ? ' (' + f.get('empresa') + ')' : ''));
    const cuerpo = encodeURIComponent(f.get('mensaje') + '\n\n' + f.get('nombre') + ' · ' + f.get('correo'));
    location.href = `mailto:pcampayo07@gmail.com?subject=${asunto}&body=${cuerpo}`;
    fmsg.style.color = ''; fmsg.textContent = es() ? 'Se ha abierto tu correo con el mensaje listo para enviar.' : 'Your email app opened with the message ready to send.';
  });

  /* mini demo de RummiKaos: ordenar la escalera del 3 al 8 */
  const fichas = $('#fichas'), msg = $('#demo-msg'), demo = $('.demo');
  if (fichas) {
    const COL = ['#c2410c', '#1d4ed8', '#15803d', '#b91c1c'], color = COL[(Math.random() * 4) | 0];
    let orden = [3, 4, 5, 6, 7, 8]; do { orden.sort(() => Math.random() - 0.5); } while (orden.every((v, i) => v === i + 3));
    const pintarF = () => { fichas.innerHTML = orden.map((v) => `<div class="ficha" style="--c:${color}" data-v="${v}" tabindex="0" role="button" aria-label="${v}">${v}</div>`).join(''); };
    const comprobar = () => { const ok = orden.every((v, i) => v === i + 3); demo.classList.toggle('ok', ok); msg.textContent = ok ? (es() ? '¡Jugada válida! Escalera del 3 al 8.' : 'Valid play! A run from 3 to 8.') : ''; };
    pintarF();
    let arr = null;
    fichas.addEventListener('pointerdown', (e) => { const f = e.target.closest('.ficha'); if (!f) return; arr = f; f.classList.add('coge'); f.setPointerCapture(e.pointerId); });
    fichas.addEventListener('pointermove', (e) => {
      if (!arr) return; const sobre = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ficha');
      if (sobre && sobre !== arr) { const a = orden.indexOf(+arr.dataset.v), b = orden.indexOf(+sobre.dataset.v); orden.splice(a, 1); orden.splice(b, 0, +arr.dataset.v); const v = arr.dataset.v; pintarF(); arr = $(`.ficha[data-v="${v}"]`, fichas); arr.classList.add('coge'); }
    });
    const soltar = () => { if (arr) { arr.classList.remove('coge'); arr = null; comprobar(); } };
    fichas.addEventListener('pointerup', soltar); fichas.addEventListener('pointercancel', soltar);
    fichas.addEventListener('keydown', (e) => {   // con teclado: flechas para mover la ficha enfocada
      const f = e.target.closest('.ficha'); if (!f || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const i = orden.indexOf(+f.dataset.v), j = i + (e.key === 'ArrowLeft' ? -1 : 1); if (j < 0 || j >= orden.length) return;
      [orden[i], orden[j]] = [orden[j], orden[i]]; const v = f.dataset.v; pintarF(); $(`.ficha[data-v="${v}"]`, fichas).focus(); comprobar(); e.preventDefault();
    });
  }

  /* terminal */
  const out = $('#term-out'), form = $('#term-form'), inp = $('#term-i');
  if (out) {
    const L = (txt, cl = '') => { const p = document.createElement('div'); if (cl) p.className = cl; p.innerHTML = txt; out.appendChild(p); out.scrollTop = out.scrollHeight; };
    const T = {
      help: () => es() ? 'Comandos: <span class="c">sobre</span>, <span class="c">proyectos</span>, <span class="c">stack</span>, <span class="c">cv</span>, <span class="c">contacto</span>, <span class="c">github</span>, <span class="c">idioma</span>, <span class="c">clear</span>'
                        : 'Commands: <span class="c">about</span>, <span class="c">projects</span>, <span class="c">stack</span>, <span class="c">cv</span>, <span class="c">contact</span>, <span class="c">github</span>, <span class="c">lang</span>, <span class="c">clear</span>',
      sobre: () => es() ? 'Pablo Campayo Viñes. Técnico en sistemas y redes, estudiante de 2.º de DAM en el IES Abastos. 380 h en empresas de España y Grecia.' : 'Pablo Campayo Viñes. Systems and networks technician, second-year DAM student at IES Abastos. 380 h at companies in Spain and Greece.',
      proyectos: () => ['Pauta', 'SplitWallet', 'RummiKaos', 'Champions Elite', 'EGG WARS'].map((p, i) => `<span class="g">0${i + 1}</span> ${p}`).join('\n') + (es() ? '\n<span class="m">Baja hasta el aro para verlos.</span>' : '\n<span class="m">Scroll to the ring to see them.</span>'),
      stack: () => 'Java · Kotlin · Android · SQL · Git · React · TypeScript · Node.js · Linux',
      cv: () => { const a = $(es() ? '.cv-es' : '.cv-en'); a && a.click(); return es() ? 'Descargando el CV…' : 'Downloading the CV…'; },
      contacto: () => '<a href="mailto:pcampayo07@gmail.com">pcampayo07@gmail.com</a>',
      github: () => '<a href="https://github.com/campayoo" target="_blank" rel="noopener">github.com/campayoo</a>',
      idioma: () => { $('#lang').click(); return es() ? 'Idioma: español' : 'Language: English'; },
      clear: () => { out.innerHTML = ''; return null; },
    };
    const ALIAS = { about: 'sobre', projects: 'proyectos', contact: 'contacto', lang: 'idioma', ayuda: 'help', ls: 'proyectos', whoami: 'sobre' };
    const hola = () => L(es() ? 'Hola 👋 Soy la terminal de Pablo. Escribe <span class="c">help</span> para ver qué puedo hacer.' : 'Hi 👋 I\'m Pablo\'s terminal. Type <span class="c">help</span> to see what I can do.', 'm');
    hola();
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const c = inp.value.trim().toLowerCase(); inp.value = ''; if (!c) return;
      L(`<span class="c">$</span> ${c.replace(/</g, '&lt;')}`);
      const f = T[ALIAS[c] || c]; const r = f ? f() : (es() ? `No conozco «${c.replace(/</g, '&lt;')}». Prueba <span class="c">help</span>.` : `Unknown command «${c.replace(/</g, '&lt;')}». Try <span class="c">help</span>.`);
      if (r) L(r);
    });
    $('.term').addEventListener('click', () => inp.focus({ preventScroll: true }));
  }

  /* actividad de GitHub: los repositorios con cambios más recientes */
  const lista = $('#gh-lista');
  if (lista) {
    const hace = (d) => { const dias = Math.round((Date.now() - new Date(d)) / 864e5); return es() ? (dias < 1 ? 'hoy' : dias === 1 ? 'ayer' : `hace ${dias} días`) : (dias < 1 ? 'today' : dias === 1 ? 'yesterday' : `${dias} days ago`); };
    const pintarR = (rs) => { lista.innerHTML = rs.filter((r) => !r.fork && r.name !== 'campayoo').slice(0, 6).map((r) => `<a class="repo" href="${r.html_url}" target="_blank" rel="noopener"><b>${r.name}</b><p>${(r.description || '').replace(/</g, '&lt;') || '&nbsp;'}</p><small><i></i>${r.language || 'Code'} · ${hace(r.pushed_at)}</small></a>`).join(''); };
    let datos = null;
    const io = new IntersectionObserver((e) => { if (!e[0].isIntersecting) return; io.disconnect();
      fetch('https://api.github.com/users/campayoo/repos?sort=pushed&per_page=12').then((r) => r.ok ? r.json() : Promise.reject()).then((rs) => { datos = rs; pintarR(rs); })
        .catch(() => { lista.innerHTML = `<p class="gh-vacio">${es() ? 'No he podido cargar GitHub ahora mismo.' : 'Could not load GitHub right now.'} <a href="https://github.com/campayoo" target="_blank" rel="noopener">github.com/campayoo</a></p>`; });
    }, { rootMargin: '300px' });
    io.observe(lista);
    new MutationObserver(() => { if (datos) pintarR(datos); }).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }
})();
