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
  const bandas = $$('[data-banda]'), pista = $('[data-pista]'), stack = $('.stack'), zoomT = $('[data-zoom]'), cabP = $('.proy .cab'), pasos = $$('.paso');
  let rot = 0, activa = -1, pendiente = false, yPrev = scrollY, vel = 0, desp = 0;
  const lim = (v) => Math.min(1, Math.max(0, v));

  function pintar() {
    pendiente = false;
    const y = scrollY, H = innerHeight, W = innerWidth, movil = W < 860;
    barra.style.transform = `scaleX(${lim(y / (root.scrollHeight - H))})`;
    if (bola && y < H * 1.2) bola.style.transform = `translate3d(0,${(y * 0.35).toFixed(1)}px,0) scale(${(1 + (y / H) * 0.25).toFixed(3)})`;

    // capturas flotando en la portada
    if (y < H * 1.2) flotas.forEach((f) => { const k = +f.dataset.p; f.style.translate = `${(mx * 40 * k).toFixed(1)}px ${(my * 30 * k - y * k * 0.5).toFixed(1)}px`; });
    // franjas en bucle: avanzan con el scroll y un poco más rápido si bajas deprisa
    vel += ((y - yPrev) - vel) * 0.2; yPrev = y; desp += 0.6 + Math.abs(vel) * 0.35;
    bandas.forEach((b) => { const w = b.scrollWidth / 2, dir = +(b.dataset.banda || 1); b.style.transform = `translate3d(${(dir > 0 ? -(desp % w) : (desp % w) - w).toFixed(1)}px,0,0)`; });
    // stack: la fila de tarjetas se desliza en horizontal
    if (pista) { const p2 = lim((y - stack.offsetTop) / (stack.offsetHeight - H)), sobra = pista.scrollWidth - W + 48; pista.style.transform = `translate3d(${(-p2 * sobra).toFixed(1)}px,0,0)`; }
    // palabra gigante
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
    // entrada: la palabra «Proyectos» se aleja mientras las tarjetas llegan desde el fondo
    const largo = proy.offsetHeight - H, INTRO = 0.16;
    const ent = lim((y - proy.offsetTop + H * 0.9) / (H * 0.9 + largo * INTRO)), e2 = ent * ent * (3 - 2 * ent);
    if (zoomT) { zoomT.style.transform = `translate(-50%,-50%) scale(${(2.6 - 1.6 * e2).toFixed(3)})`; zoomT.style.opacity = (1 - 0.45 * e2).toFixed(3); }
    if (cabP) { cabP.style.opacity = lim((ent - 0.7) / 0.3).toFixed(3); }
    const p = lim((y - proy.offsetTop - largo * INTRO) / (largo * (1 - INTRO)));
    const meta = -p * (N - 1) * PASO;
    rot += (meta - rot) * (calma ? 1 : 0.12);
    if (Math.abs(meta - rot) < 0.01) rot = meta;
    const R = movil ? 520 : 760, base = Math.min(movil ? 0.8 : 1, Math.max(0.6, (H - 250) / 580));
    cartas.forEach((c, i) => {
      const a = i * PASO + rot, ar = (a * Math.PI) / 180, abs = Math.abs(a);
      if (abs > 95) { c.style.opacity = 0; return; }
      const cerca = Math.max(0, 1 - abs / PASO);
      const x = Math.sin(ar) * R * 1.05, z = -(1 - Math.cos(ar)) * R * 0.9 + cerca * 50;
      const lejos = (1 - e2) * (1200 + Math.abs(i - activa) * 120);
      c.style.transform = `translate3d(${(x * (0.4 + 0.6 * e2)).toFixed(1)}px,0,${(z - lejos).toFixed(1)}px) rotateY(${(-a * e2).toFixed(2)}deg) scale(${(base * (1 + 0.16 * cerca * cerca)).toFixed(3)})`;
      c.style.opacity = ((1 - Math.max(0, abs - 55) / 35) * Math.min(1, e2 * 1.6)).toFixed(3);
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

// ===== extras: fondo por sección, terminal, GitHub, casos de estudio, CV y formulario
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(pointer: fine)').matches;
  const es = () => root.lang !== 'en';

  /* el fondo cambia de color según la sección */
  const zonas = $$('[data-bg]');
  const fondo = () => { const m = innerHeight * 0.5; let bg = '#f5f0e8'; zonas.forEach((z) => { const r = z.getBoundingClientRect(); if (r.top < m && r.bottom > m) bg = z.dataset.bg; }); if (document.body.style.backgroundColor !== bg) document.body.style.backgroundColor = bg; };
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

  /* terminal */
  const out = $('#term-out'), form = $('#term-form'), inp = $('#term-i');
  if (out) {
    const L = (txt, cl = '') => { const p = document.createElement('div'); if (cl) p.className = cl; p.innerHTML = txt; out.appendChild(p); out.scrollTop = out.scrollHeight; };
    const T = {
      help: () => es() ? 'Comandos: <span class="c">jugar</span>, <span class="c">sobre</span>, <span class="c">proyectos</span>, <span class="c">stack</span>, <span class="c">cv</span>, <span class="c">contacto</span>, <span class="c">github</span>, <span class="c">idioma</span>, <span class="c">clear</span>'
                        : 'Commands: <span class="c">play</span>, <span class="c">about</span>, <span class="c">projects</span>, <span class="c">stack</span>, <span class="c">cv</span>, <span class="c">contact</span>, <span class="c">github</span>, <span class="c">lang</span>, <span class="c">clear</span>',
      sobre: () => es() ? 'Pablo Campayo Viñes. Técnico en sistemas y redes, estudiante de 2.º de DAM en el IES Abastos. 380 h en empresas de España y Grecia.' : 'Pablo Campayo Viñes. Systems and networks technician, second-year DAM student at IES Abastos. 380 h at companies in Spain and Greece.',
      proyectos: () => ['Pauta', 'SplitWallet', 'RummiKaos', 'Champions Elite', 'EGG WARS'].map((p, i) => `<span class="g">0${i + 1}</span> ${p}`).join('\n') + (es() ? '\n<span class="m">Baja hasta el aro para verlos.</span>' : '\n<span class="m">Scroll to the ring to see them.</span>'),
      stack: () => 'Java · Kotlin · Android · SQL · Git · React · TypeScript · Node.js · Linux',
      cv: () => { const a = $(es() ? '.cv-es' : '.cv-en'); a && a.click(); return es() ? 'Descargando el CV…' : 'Downloading the CV…'; },
      contacto: () => '<a href="mailto:pcampayo07@gmail.com">pcampayo07@gmail.com</a>',
      github: () => '<a href="https://github.com/campayoo" target="_blank" rel="noopener">github.com/campayoo</a>',
      idioma: () => { $('#lang').click(); return es() ? 'Idioma: español' : 'Language: English'; },
      jugar: () => { if (!window.__jugar) return '…'; if (matchMedia('(pointer: coarse)').matches && innerWidth < 860) return es() ? 'El juego necesita teclado: pruébalo en un ordenador.' : 'The game needs a keyboard: try it on a computer.'; inp.blur(); window.__jugar(true); return es() ? 'Modo juego activado. Flechas para moverte, ↑ para saltar y mantén ↑ en el aire para volar hacia arriba (también trepas por los lados de los bloques), F para disparar, ↓ para dejarte caer, Esc para salir. Busca las 3 fichas.' : 'Game mode on. Arrows to move, ↑ to jump and hold ↑ in the air to fly upwards (you can also climb the sides of blocks), F to shoot, ↓ to drop down, Esc to quit. Find the 3 tiles.'; },
      salir: () => { window.__jugar && window.__jugar(false); return es() ? 'Modo juego desactivado.' : 'Game mode off.'; },
      clear: () => { out.innerHTML = ''; return null; },
    };
    const ALIAS = { about: 'sobre', projects: 'proyectos', contact: 'contacto', lang: 'idioma', play: 'jugar', game: 'jugar', juego: 'jugar', exit: 'salir', quit: 'salir', ayuda: 'help', ls: 'proyectos', whoami: 'sobre' };
    const hola = () => L(es() ? 'Hola 👋 Soy la terminal de Pablo. Escribe <span class="c">help</span> para ver qué puedo hacer, o <span class="c">jugar</span> para recorrer la web con el teclado.' : 'Hi 👋 I\'m Pablo\'s terminal. Type <span class="c">help</span> to see what I can do, or <span class="c">play</span> to explore the site with your keyboard.', 'm');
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

// ===== logros: gamificación opcional mientras se recorre la web
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, es = () => root.lang !== 'en';
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LISTA = ['explorar', 'leer', 'aro', 'caso', 'terminal', 'fichas', 'idioma', 'cv'];
  const NOMBRES = { explorar: ['Explorador', 'Explorer'], leer: ['Lector', 'Reader'], aro: ['Vuelta completa', 'Full circle'], caso: ['Curioso', 'Curious'], terminal: ['Hacker', 'Hacker'], fichas: ['Buscador', 'Seeker'], idioma: ['Bilingüe', 'Bilingual'], cv: ['Reclutador', 'Recruiter'] };
  let hechos = new Set(), fichas = new Set(), vistos = new Set();
  try { hechos = new Set(JSON.parse(localStorage.getItem('logros') || '[]')); fichas = new Set(JSON.parse(localStorage.getItem('fichas') || '[]')); } catch (e) {}
  const guardar = () => { try { localStorage.setItem('logros', JSON.stringify([...hechos])); localStorage.setItem('fichas', JSON.stringify([...fichas])); } catch (e) {} };

  const dlg = $('#logros'), aviso = $('#aviso');
  function pintar() {
    const n = hechos.size, T = LISTA.length;
    $('#lb-n').textContent = `${n}/${T}`; $('#logros-n').textContent = `${n}/${T}`;
    $('#lb-p').style.strokeDashoffset = (94.25 * (1 - n / T)).toFixed(2);
    $('#logros-barra').style.width = (n / T) * 100 + '%';
    $$('[data-logro]').forEach((li) => li.classList.toggle('hecho', hechos.has(li.dataset.logro)));
    $('#logros-fin').hidden = n < T;
    $('#logros-b').classList.toggle('completo', n === T);
    $$('[data-oculta]').forEach((b) => b.classList.toggle('cogida', fichas.has(b.dataset.oculta)));
  }
  let colaT;
  function avisar(txt) {
    aviso.innerHTML = txt; aviso.classList.add('ver');
    clearTimeout(colaT); colaT = setTimeout(() => aviso.classList.remove('ver'), 3200);
  }
  function logro(k) {
    if (hechos.has(k) || !root.classList.contains('jugando')) return;
    hechos.add(k); guardar(); pintar();
    const nom = NOMBRES[k][es() ? 0 : 1];
    avisar(`<i aria-hidden="true">★</i><span><small>${es() ? 'Logro desbloqueado' : 'Achievement unlocked'} · ${hechos.size}/${LISTA.length}</small><b>${nom}</b></span>`);
    $('#logros-b').classList.remove('late'); void $('#logros-b').offsetWidth; $('#logros-b').classList.add('late');
    if (hechos.size === LISTA.length) setTimeout(() => { confeti(); avisar(`<i aria-hidden="true">★</i><span><small>${es() ? 'Portfolio completado' : 'Portfolio completed'}</small><b>${es() ? '¡Lo has visto todo!' : 'You’ve seen it all!'}</b></span>`); }, 1600);
  }
  pintar();

  /* panel */
  $('#logros-b').addEventListener('click', () => dlg.showModal());
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-cerrar]')) dlg.close(); });
  $('#logros-reset').addEventListener('click', () => { hechos.clear(); fichas.clear(); vistos.clear(); guardar(); pintar(); });

  /* cómo se consigue cada uno */
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) logro('explorar'); }, { threshold: 0.4 }).observe($('#contacto'));
  const sobre = $('.sobre');
  addEventListener('scroll', () => { if (!hechos.has('leer') && sobre) { const p = (scrollY - sobre.offsetTop + innerHeight * 0.3) / (sobre.offsetHeight - innerHeight * 0.6); if (p > 0.97) logro('leer'); } }, { passive: true });
  const aro = $('#aro');
  if (aro) new MutationObserver(() => { const a = $('.carta.activa', aro); if (a) { vistos.add(a.getAttribute('aria-label')); if (vistos.size >= $$('.carta', aro).length) logro('aro'); } }).observe(aro, { subtree: true, attributes: true, attributeFilter: ['class'] });
  const caso = $('#caso');
  if (caso) new MutationObserver(() => { if (caso.open) logro('caso'); }).observe(caso, { attributes: true, attributeFilter: ['open'] });
  $('#term-form') && $('#term-form').addEventListener('submit', () => setTimeout(() => logro('terminal'), 300));
  $('#lang') && $('#lang').addEventListener('click', () => logro('idioma'));
  document.addEventListener('click', (e) => { if (e.target.closest('a[href^="cv/"],[data-ver-cv]')) logro('cv'); });
  window.__logro = logro; window.__ficha = (n) => { const b = document.querySelector(`[data-oculta="${n}"]`); b && b.click(); };
  $$('[data-oculta]').forEach((b) => b.addEventListener('click', () => {
    if (!root.classList.contains('jugando')) return;
    if (fichas.has(b.dataset.oculta)) return;
    fichas.add(b.dataset.oculta); guardar(); pintar();
    if (fichas.size >= 3) logro('fichas');
    else avisar(`<i aria-hidden="true">${b.dataset.oculta}</i><span><small>${es() ? 'Ficha encontrada' : 'Tile found'}</small><b>${fichas.size}/3</b></span>`);
  }));
  new MutationObserver(pintar).observe(root, { attributes: true, attributeFilter: ['lang'] });

  /* confeti discreto al completar todo */
  function confeti() {
    if (calma) return;
    const c = $('#confeti'), g = c.getContext('2d'), d = Math.min(2, devicePixelRatio);
    c.width = innerWidth * d; c.height = innerHeight * d; c.style.display = 'block'; g.setTransform(d, 0, 0, d, 0, 0);
    const COL = ['#e8590c', '#f3a26b', '#2b2520', '#d9c7ae'];
    const P = Array.from({ length: 90 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 10 - 3, r: Math.random() * 6, w: 5 + Math.random() * 6, c: COL[(Math.random() * COL.length) | 0] }));
    const t0 = performance.now();
    const paso = () => { const t = performance.now() - t0; g.clearRect(0, 0, innerWidth, innerHeight);
      P.forEach((p) => { p.vy += 0.28; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += 0.1; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - t / 2600); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); g.restore(); });
      if (t < 2600) requestAnimationFrame(paso); else c.style.display = 'none'; };
    paso();
  }
})();

// ===== juego de plataformas sobre la propia web (se activa con «jugar» en la terminal)
// El personaje vive en coordenadas de la página: la cámara (el scroll) lo sigue al subir y al bajar.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, es = () => root.lang !== 'en';
  const lienzo = $('#juego'), hud = $('#juego-hud'), hudF = $('#hud-f');
  if (!lienzo) return;
  const g = lienzo.getContext('2d');
  const SEL = '.tit,.hero h1,.hero .pie p,.mk-lap,.mk-tel,.mk-chip,.hito,.cert,.sk,.carta.activa,.paso,.repo,.term,.gh-cab,.datos,.frase,.btn,.form,.mail,.kick,.gh';
  const P = { x: 80, y: 0, vx: 0, vy: 0, w: 26, h: 40, suelo: null, dir: 1, paso: 0, saltos: 0, pared: 0 };
  let activo = false, teclas = {}, raf = 0, sobre = null, balas = [], recarga = 0, caida = 0, camY = 0;
  const capa = document.createElement('div'); capa.className = 'marcas'; capa.setAttribute('aria-hidden', 'true'); document.body.appendChild(capa);
  function marcar(x, yDoc) {
    const m = document.createElement('span'); m.className = 'marca';
    m.style.cssText = `left:${x}px;top:${yDoc}px;--t:${14 + Math.random() * 16}px;--r:${(Math.random() * 360) | 0}deg`;
    capa.appendChild(m); if (capa.children.length > 160) capa.firstChild.remove();
    capa.style.height = root.scrollHeight + 'px';
  }
  function ajustar() { const d = Math.min(2, devicePixelRatio || 1); lienzo.width = innerWidth * d; lienzo.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); }
  function bloques() {   // rectángulos de la página (en coordenadas de documento) cerca de la cámara
    const H = innerHeight, sy = scrollY, out = [];
    $$(SEL).forEach((el) => { const r = el.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.bottom > -H && r.top < H * 2 && getComputedStyle(el).visibility !== 'hidden') out.push({ el, x: r.left, y: r.top + sy, w: r.width, h: r.height }); });
    const fondo = root.scrollHeight - 2; out.push({ el: null, x: 0, y: fondo, w: innerWidth, h: 10 });
    return out;
  }
  function dibujarJugador(x, y) {
    const { w, h, dir } = P, andar = Math.abs(P.vx) > 0.3 && P.suelo ? Math.sin(P.paso) : 0, trepa = P.pared !== 0;
    g.save(); g.translate(x + w / 2, y + h); g.scale(dir * 1.35, 1.35);
    if (P.suelo) { g.fillStyle = 'rgba(34,30,25,.18)'; g.beginPath(); g.ellipse(0, 0, 11, 3, 0, 0, 7); g.fill(); }
    g.fillStyle = '#221e19'; g.fillRect(-7, -8, 5, 8 + andar * 2); g.fillRect(2, -8, 5, 8 - andar * 2);
    g.fillStyle = '#e8590c'; g.beginPath(); g.roundRect(-9, -20, 18, 13, 4); g.fill();
    g.fillStyle = '#f4d3b4'; g.beginPath(); g.roundRect(-8, -30, 16, 12, 5); g.fill();
    g.fillStyle = '#221e19'; g.fillRect(1, -26, 3, 3); g.fillRect(-8, -31, 16, 4);
    if (P.vuela) { const l = 8 + Math.random() * 8; g.fillStyle = 'rgba(232,89,12,.85)'; g.beginPath(); g.moveTo(-9, -12); g.lineTo(-6, -12 + l); g.lineTo(-3, -12); g.fill(); g.fillStyle = '#ffd2a8'; g.beginPath(); g.moveTo(-8, -12); g.lineTo(-6, -12 + l * 0.5); g.lineTo(-4, -12); g.fill(); g.fillStyle = '#5c5449'; g.fillRect(-11, -20, 5, 10); }
    g.fillStyle = '#221e19'; if (trepa) { g.fillRect(6, -22, 6, 3); g.fillRect(6, -14, 6, 3); } else g.fillRect(6, -16, 7, 3);   // brazos / pistola
    g.restore();
  }
  const toca = (a, r) => a.x + a.w > r.x && a.x < r.x + r.w && a.y + a.h > r.y && a.y < r.y + r.h;
  function bucle() {
    if (!activo) return;
    const W = innerWidth, H = innerHeight;
    const izq = teclas.ArrowLeft || teclas.a, der = teclas.ArrowRight || teclas.d, arriba = teclas.ArrowUp || teclas.w || teclas[' '];
    P.vx += (der ? 0.9 : 0) - (izq ? 0.9 : 0); P.vx *= 0.82; P.vx = Math.max(-6, Math.min(6, P.vx));
    if (der) P.dir = 1; if (izq) P.dir = -1;
    const bl = bloques();
    // ↓ sobre un bloque: dejarse caer a través de él
    if ((teclas.ArrowDown || teclas.s) && P.suelo && P.suelo.el) { caida = 14; P.suelo = null; P.vy = 2; }
    if (caida > 0) caida--;
    // movimiento horizontal y paredes para trepar (los lados de los bloques)
    // los lados de los bloques son paredes: frenan al personaje y se pueden trepar
    let nx = Math.max(0, Math.min(W - P.w, P.x + P.vx)); P.pared = 0;
    for (const b of bl) { if (!b.el || b.h < 30) continue;
      const lateral = P.y + P.h > b.y + 6 && P.y < b.y + b.h - 4;
      if (!lateral) continue;
      if (P.x + P.w <= b.x + 1 && nx + P.w > b.x) { nx = b.x - P.w; P.vx = 0; }
      if (P.x >= b.x + b.w - 1 && nx < b.x + b.w) { nx = b.x + b.w; P.vx = 0; }
      if (der && Math.abs(nx + P.w - b.x) < 2) P.pared = 1;
      if (izq && Math.abs(nx - (b.x + b.w)) < 2) P.pared = -1; }
    P.x = nx;
    if (P.pared && arriba) { P.vy = -4.2; P.suelo = null; P.saltos = 1; }
    // de pie sobre un bloque: lo sigue aunque se mueva (secciones fijas, aro…)
    if (P.suelo) {
      const f = bl.find((b) => b.el === P.suelo.el);
      if (f && P.x + P.w > f.x && P.x < f.x + f.w) { P.y = f.y - P.h; P.vy = 0; P.saltos = 0; } else P.suelo = null;
    }
    // propulsor: mantener ↑ en el aire hace subir al personaje por la web
    P.vuela = !P.suelo && arriba && !P.pared && P.saltos >= 1;
    if (P.vuela) P.vy = Math.max(P.vy - 1.45, -8.5);
    if (!P.suelo) {
      const pie0 = P.y + P.h; P.vy = Math.min(P.vy + (P.pared && arriba ? 0 : 0.7), 15); P.y += P.vy; const pie1 = P.y + P.h;
      if (P.vy >= 0 && caida === 0) for (const b of bl) if (P.x + P.w > b.x + 4 && P.x < b.x + b.w - 4 && pie0 <= b.y + 3 && pie1 >= b.y) { P.y = b.y - P.h; P.vy = 0; P.suelo = b; P.saltos = 0; break; }
    }
    if (P.y < 60) { P.y = 60; P.vy = Math.max(0, P.vy); }
    P.paso += Math.abs(P.vx) * 0.25;
    // cámara: el scroll sigue al personaje, también hacia arriba
    const meta = Math.max(0, Math.min(root.scrollHeight - H, P.y - H * 0.55));
    camY += (meta - camY) * 0.12; if (Math.abs(camY - scrollY) > 0.5) scrollTo({ top: camY, behavior: 'instant' });
    const vy = P.y - scrollY;   // posición en pantalla
    // disparos
    if (recarga > 0) recarga--;
    if ((teclas.f || teclas.x || teclas.j) && recarga === 0) { recarga = 9; balas.push({ x: P.x + P.w / 2 + P.dir * 16, y: P.y + P.h * 0.5, vx: P.dir * 15, vida: 90 }); }
    balas = balas.filter((b) => {
      b.x += b.vx; b.vida--;
      const oc = $$('[data-oculta]:not(.cogida)').find((o) => { const r = o.getBoundingClientRect(); return b.x > r.left && b.x < r.right && b.y - scrollY > r.top && b.y - scrollY < r.bottom; });
      if (oc) { window.__ficha && window.__ficha(oc.dataset.oculta); marcar(b.x, b.y); return false; }
      if (bl.some((k) => k.el && b.x > k.x && b.x < k.x + k.w && b.y > k.y && b.y < k.y + k.h)) { marcar(b.x, b.y); return false; }
      if (b.x < 2 || b.x > W - 2) { marcar(Math.max(4, Math.min(W - 4, b.x)), b.y); return false; }
      return b.vida > 0;
    });
    $$('[data-oculta]:not(.cogida)').forEach((o) => { const r = o.getBoundingClientRect(); if (P.x + P.w > r.left && P.x < r.right && vy + P.h > r.top && vy < r.bottom) window.__ficha && window.__ficha(o.dataset.oculta); });
    hudF.textContent = `${$$('[data-oculta].cogida').length}/3 ${es() ? 'fichas' : 'tiles'}`;
    const carta = $('.carta.activa'); sobre = null;
    if (carta) { const r = carta.getBoundingClientRect(); if (P.x + P.w > r.left && P.x < r.right && vy + P.h > r.top - 10 && vy < r.bottom) sobre = carta; }
    // pintar
    g.clearRect(0, 0, W, H);
    balas.forEach((b) => { const by = b.y - scrollY; g.fillStyle = 'rgba(232,89,12,.25)'; g.beginPath(); g.ellipse(b.x - b.vx * 0.8, by, 12, 3, 0, 0, 7); g.fill(); g.fillStyle = '#e8590c'; g.beginPath(); g.arc(b.x, by, 4.5, 0, 7); g.fill(); });
    dibujarJugador(P.x, vy);
    if (sobre) { g.font = '700 13px "Instrument Sans",system-ui'; const t = es() ? 'E · abrir caso de estudio' : 'E · open case study'; const tw = g.measureText(t).width + 20;
      g.fillStyle = '#221e19'; g.beginPath(); g.roundRect(P.x + P.w / 2 - tw / 2, vy - 40, tw, 26, 8); g.fill(); g.fillStyle = '#fff'; g.fillText(t, P.x + P.w / 2 - tw / 2 + 10, vy - 22); }
    raf = requestAnimationFrame(bucle);
  }
  const TECLAS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 'd', 'w', 's', 'e', 'f', 'x', 'j', 'Escape'];
  addEventListener('keydown', (e) => {
    if (!activo) return;
    if (e.target.closest && e.target.closest('input,textarea')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!TECLAS.includes(k)) return;
    e.preventDefault();
    if (k === 'Escape') { jugar(false); return; }
    if ((k === 'ArrowUp' || k === ' ' || k === 'w') && !e.repeat && !P.pared && P.saltos < 2) { P.vy = P.saltos ? -11.5 : -13.5; P.suelo = null; P.saltos++; }   // salto y doble salto
    if (k === 'e' && sobre) { const b = $('[data-caso]', sobre); b && b.click(); }
    teclas[k] = true;
  });
  addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; teclas[k] = false; });
  addEventListener('wheel', (e) => { if (activo) { P.y += e.deltaY; P.suelo = null; } }, { passive: true });   // con la rueda el personaje «viaja» por la página
  addEventListener('resize', () => activo && ajustar());
  function jugar(on) {
    activo = on; root.classList.toggle('jugando', on); hud.hidden = !on; teclas = {};
    if (on) { ajustar(); camY = scrollY; P.x = 60; P.y = scrollY + 120; P.vy = 0; P.vx = 0; P.suelo = null; P.saltos = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(bucle); }
    else { cancelAnimationFrame(raf); balas = []; g.clearRect(0, 0, innerWidth, innerHeight); }
  }
  window.__jugar = jugar; window.__juegoP = P;
})();

// ===== animaciones finas: escalonado, contadores, línea de títulos, menú y portada
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('.hito').forEach((h, i) => h.style.setProperty('--n', i));
  $$('.cert').forEach((h, i) => h.style.setProperty('--n', i));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target); } }), { threshold: 0.5 });
  // se observa el contenedor: el título empieza recortado y el observador no lo vería
  const ioT = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const t = e.target.__tit; t.classList.add('ver'); t.closest('.certs-cab') && t.closest('.certs-cab').classList.add('ver'); ioT.unobserve(e.target); } }), { threshold: 0.3 });
  $$('.tit').forEach((t) => { const c = t.parentElement; c.__tit = t; ioT.observe(c); });
  $$('.firma').forEach((t) => io.observe(t));
  $$('.stack .sk').forEach((k, i) => k.style.setProperty('--n', i));
  const ioS = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ver'); ioS.unobserve(e.target); } }), { threshold: 0.25 });
  $$('.stack,.paso').forEach((t) => ioS.observe(t));
  // volver arriba con el progreso de lectura
  const arriba = $('#arriba'), arP = $('#ar-p');
  if (arriba) addEventListener('scroll', () => { const p = scrollY / (document.documentElement.scrollHeight - innerHeight); arriba.classList.toggle('ver', scrollY > innerHeight * 0.8); arP.style.strokeDashoffset = (131.95 * (1 - p)).toFixed(1); }, { passive: true });
  // cifras de los casos de estudio que suben al abrirlos
  const caso = $('#caso');
  if (caso && !calma) new MutationObserver(() => { if (!caso.open) return; $$('.caso-cifras b', caso).forEach((b) => { const m = b.textContent.match(/^(\d+)(.*)$/); if (!m) return; const fin = +m[1], suf = m[2], t0 = performance.now();
    const paso = (t) => { const k = Math.min(1, (t - t0) / 1100); b.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); }); }).observe(caso, { attributes: true, attributeFilter: ['open'] });
  // contadores que suben
  const ioC = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; ioC.unobserve(e.target);
    const b = e.target, fin = +b.dataset.cuenta, suf = b.dataset.suf || ''; if (calma) return;
    const t0 = performance.now(), dur = 1400;
    const paso = (t) => { const k = Math.min(1, (t - t0) / dur), v = Math.round(fin * (1 - Math.pow(1 - k, 3))); b.textContent = v + suf; if (k < 1) requestAnimationFrame(paso); };
    b.textContent = '0' + suf; requestAnimationFrame(paso);
  }), { threshold: 0.6 });
  $$('[data-cuenta]').forEach((b) => ioC.observe(b));
  // indicador del menú que se desliza
  const nav = $('.bar nav');
  if (nav) {
    const pil = document.createElement('span'); pil.className = 'pildora'; nav.prepend(pil);
    const mover = () => { const a = $('a[aria-current]', nav); if (!a) { pil.style.opacity = 0; return; } pil.style.opacity = 1; pil.style.left = a.offsetLeft + 'px'; pil.style.width = a.offsetWidth + 'px'; };
    new MutationObserver(mover).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    addEventListener('resize', mover);
  }
  // portada: la composición se mueve un poco con el ratón y al bajar
  const vis = $('[data-vis]');
  if (vis && !calma) {
    let mx = 0, my = 0, pend = false;
    const pintar = () => { pend = false; const y = scrollY; if (y > innerHeight * 1.3) return;
      vis.style.transform = `translate3d(${(mx * 12).toFixed(1)}px,${(my * 10 - y * 0.12).toFixed(1)}px,0) rotate(${(mx * 0.8).toFixed(2)}deg)`;
      $('.mk-tel', vis).style.translate = `${(mx * 10).toFixed(1)}px ${(my * 8 - y * 0.08).toFixed(1)}px`; };
    const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(pintar); } };
    addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; pedir(); }, { passive: true });
    addEventListener('scroll', pedir, { passive: true });
  }
})();

// ===== luz que sigue al ratón y frases que se subrayan
(() => {
  'use strict';
  const root = document.documentElement, foco = document.getElementById('foco');
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (foco && !calma && matchMedia('(pointer: fine)').matches) {
    root.classList.add('con-foco'); let x = innerWidth / 2, y = innerHeight * 0.3, cx = x, cy = y, mov = false;
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; if (!mov) { mov = true; requestAnimationFrame(paso); } }, { passive: true });
    function paso() { cx += (x - cx) * 0.12; cy += (y - cy) * 0.12; foco.style.setProperty('--fx', cx.toFixed(0) + 'px'); foco.style.setProperty('--fy', cy.toFixed(0) + 'px'); if (Math.abs(x - cx) + Math.abs(y - cy) > 1) requestAnimationFrame(paso); else mov = false; }
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target); } }), { threshold: 0.6 });
  document.querySelectorAll('.frase').forEach((f) => io.observe(f));
})();

// ===== versión 11: hito activo, barra del stack, aro arrastrable, líneas y reloj
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const es = () => root.lang !== 'en';
  /* trayectoria: el hito más cercano al centro de la pantalla es el «actual» */
  const linea = $('.linea-t'), hitos = $$('.hito');
  const stack = $('.stack'), pista = $('[data-pista]'), pb = $('#pista-b');
  let pend = false;
  function pintar() {
    pend = false; const H = innerHeight;
    if (linea && !calma) {
      const r = linea.getBoundingClientRect(), dentro = r.top < H * 0.55 && r.bottom > H * 0.45;
      linea.classList.toggle('siguiendo', dentro);
      let mejor = null, d = 1e9; hitos.forEach((h) => { const hr = h.getBoundingClientRect(), c = Math.abs(hr.top + hr.height / 2 - H * 0.5); if (c < d) { d = c; mejor = h; } });
      hitos.forEach((h) => h.classList.toggle('actual', dentro && h === mejor));
    }
    if (stack && pb) { const p = Math.min(1, Math.max(0, (scrollY - stack.offsetTop) / (stack.offsetHeight - H))); pb.style.transform = `scaleX(${p.toFixed(4)})`; }
  }
  const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(pintar); } };
  addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir); pintar();

  /* aro: se puede arrastrar con el ratón o el dedo (mueve el scroll de la sección) */
  const escena = $('#escena'), proy = $('.proy');
  if (escena && proy && !calma) {
    let x0 = null, y0 = 0, s0 = 0, movido = false;
    escena.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; x0 = e.clientX; y0 = e.clientY; s0 = scrollY; movido = false; escena.setPointerCapture(e.pointerId); escena.classList.add('arrastrando'); });
    escena.addEventListener('pointermove', (e) => {
      if (x0 === null) return; const dx = e.clientX - x0;
      if (!movido && Math.abs(dx) < 6) return; movido = true; escena.classList.add('usada');
      const largo = proy.offsetHeight - innerHeight, paso = largo * 0.84 / 4;   // 4 giros entre 5 tarjetas
      const y = Math.min(proy.offsetTop + largo, Math.max(proy.offsetTop, s0 - dx * (paso / 260)));
      scrollTo({ top: y, behavior: 'instant' });
    });
    const soltar = () => { x0 = null; escena.classList.remove('arrastrando'); };
    escena.addEventListener('pointerup', soltar); escena.addEventListener('pointercancel', soltar);
    addEventListener('scroll', () => { if (scrollY > proy.offsetTop + innerHeight) escena.classList.add('usada'); }, { passive: true });
  }

  /* párrafos de cabecera que aparecen línea a línea */
  function partir(p) {
    $$('.es,.en', p).concat($$('.es,.en', p).length ? [] : [p]).forEach((sp) => {
      if (getComputedStyle(sp).display === 'none') return;
      const pal = sp.textContent.trim().split(/\s+/); sp.innerHTML = pal.map((w) => `<span class="w2">${w}</span>`).join(' ');
      const filas = []; let top = null;
      $$('.w2', sp).forEach((w) => { const t = w.offsetTop; if (top === null || Math.abs(t - top) > 4) { filas.push([]); top = t; } filas[filas.length - 1].push(w.textContent); });
      sp.innerHTML = filas.map((f, i) => `<span class="ln"><span style="--i:${i}">${f.join(' ')}</span></span>`).join('');
    });
  }
  if (!calma) {
    const ps = $$('.stack-cab p,.certs-cab p,.proy .cab p,.hero .pie p');
    const io = new IntersectionObserver((es2) => es2.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target); } }), { threshold: 0.4 });
    const preparar = () => ps.forEach((p) => { if (p.classList.contains('lineas')) return; partir(p); p.classList.add('lineas'); io.observe(p); });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(preparar);
  }

  /* reloj de Torrent en el pie */
  const reloj = $('#reloj');
  if (reloj) {
    const f = () => { try { reloj.textContent = (es() ? 'Hora en Torrent ' : 'Time in Torrent ') + new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(new Date()); } catch (e) {} };
    f(); setInterval(f, 30000); new MutationObserver(f).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }
})();
