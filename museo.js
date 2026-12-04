// Museo del CV de Pablo Campayo Viñes.
// Un pasillo en 3D que se recorre con el scroll. Cada parada es una alcoba con un «premio» en su vitrina
// y, al lado, una ficha HTML con los datos (la ficha es lo que lee la persona de RR. HH.).
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const sec = document.querySelector('.museo');
const lienzo = sec.querySelector('canvas');
const fichas = [...sec.querySelectorAll('.ficha')];
const indice = [...sec.querySelectorAll('[data-ir-parada]')];
const barra = sec.querySelector('.museo-barra i');
const blanco = sec.querySelector('.museo-blanco');
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
const es = (a, b) => (lang() === 'en' ? b : a);

/* ---------- paleta ---------- */
const C = { papel: '#fdfaf3', tinta: '#1b1712', tinta2: '#5d5548', naranja: '#e8590c', oro: '#d6a24a', madera: '#7a4a2a' };
const col = (c) => new THREE.Color(c);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.8, metalness: 0, ...o });
const brillo = (c) => new THREE.MeshBasicMaterial({ color: col(c), toneMapped: false });
const ORO = () => mat(C.oro, { metalness: 1, roughness: 0.28 });
const LATON = () => mat('#c79a52', { metalness: 1, roughness: 0.35 });

/* ---------- texturas dibujadas en canvas (se redibujan al cambiar de idioma) ---------- */
const conIdioma = [];
function tex(w, h, dibujar, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.userData.pintar = () => { const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); dibujar(g, w, h); t.needsUpdate = true; };
  t.userData.pintar();
  conIdioma.push(t);
  return t;
}
const FD = '"Bricolage Grotesque", "Schibsted Grotesk", system-ui, sans-serif';
const FB = '"Schibsted Grotesk", system-ui, sans-serif';
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function centrado(g, txt, x, y, ancho) {
  let tam = parseInt(g.font.match(/(\d+)px/)[1], 10);
  while (g.measureText(txt).width > ancho && tam > 10) { tam -= 2; g.font = g.font.replace(/\d+px/, tam + 'px'); }
  g.fillText(txt, x, y);
}

/* ---------- salas y paradas ---------- */
const SALAS = [
  { nombre: ['Sala 1 · Formación', 'Room 1 · Education'], color: '#b9521d', z: -2.5 },
  { nombre: ['Sala 2 · Experiencia', 'Room 2 · Experience'], color: '#8f3a14', z: -24.5 },
  { nombre: ['Sala 3 · Idiomas y certificados', 'Room 3 · Languages & certificates'], color: '#c86a26', z: -56.5 },
  { nombre: ['Sala 4 · Habilidades', 'Room 4 · Skills'], color: '#6e3112', z: -78.5 },
];
const PARADAS = [
  { z: 3, lado: 0 },
  { z: -8, lado: -1, sala: 0, premio: 'smr', placa: ['Técnico en Sistemas y Redes', 'Systems & Networks Technician', '2023 – 2025'] },
  { z: -18, lado: 1, sala: 0, premio: 'dam', placa: ['Desarrollo de Apps Multiplataforma', 'Cross-Platform App Development', '2025 – 2027'] },
  { z: -30, lado: -1, sala: 1, premio: 'atenas', placa: ['CrowdPolicy · Atenas', 'CrowdPolicy · Athens', ['Desarrollo web · 160 h', 'Web development · 160 h']] },
  { z: -40, lado: 1, sala: 1, premio: 'turia', placa: ['RS Turia · Recambios', 'RS Turia · Car parts', ['Técnico TIC · 220 h', 'IT technician · 220 h']] },
  { z: -50, lado: -1, sala: 1, premio: 'equipo', placa: ['McDonald’s A7 · Entrenador', 'McDonald’s A7 · Trainer', '2025 – hoy'] },
  { z: -62, lado: 1, sala: 2, premio: 'idiomas', placa: ['Inglés B2 · Cambridge', 'English B2 · Cambridge', 'ES · VA · EN · FR'] },
  { z: -72, lado: -1, sala: 2, premio: 'ccna', placa: ['CCNA 1 · Cisco', 'CCNA 1 · Cisco', 'Networking Academy'] },
  { z: -84, lado: 1, sala: 3, premio: 'skills', placa: ['Java · Kotlin · SQL · C', 'Java · Kotlin · SQL · C', 'Git · Linux · WordPress'] },
  { z: -97, lado: 0 },
];
const N = PARADAS.length;

/* ---------- escena ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = col('#f3ead9');
scene.fog = new THREE.Fog('#f3ead9', 18, 62);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 160);

scene.add(new THREE.HemisphereLight('#fffaf0', '#e8d6b8', 1.2));
const sol = new THREE.DirectionalLight('#fff6e8', 0.9); sol.position.set(2, 10, 5); scene.add(sol);

const W = 9.6, H = 5.8, Z0 = 11, Z1 = -104, LARGO = Z0 - Z1, ZC = (Z0 + Z1) / 2;

/* suelo de mármol en damero y alfombra central */
const suelo = new THREE.Mesh(new THREE.PlaneGeometry(W, LARGO), mat('#ffffff', {
  roughness: 0.35, envMapIntensity: 0.35, map: tex(512, 512, (g, w, h) => {
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#efe6d4' : '#dccaa8'; g.fillRect(i * s, j * s, s, s); }
    g.strokeStyle = 'rgba(120,90,50,.16)'; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  }, [W / 2.4, LARGO / 2.4]),
}));
suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, 0, ZC); scene.add(suelo);
const alfombra = new THREE.Mesh(new THREE.PlaneGeometry(2.2, LARGO - 8), mat('#ffffff', {
  roughness: 1, map: tex(64, 512, (g, w, h) => {
    g.fillStyle = '#c9561d'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3a15e'; g.fillRect(4, 0, 3, h); g.fillRect(w - 7, 0, 3, h);
    g.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1);
  }, [1, LARGO / 6]),
}));
alfombra.rotation.x = -Math.PI / 2; alfombra.position.set(0, 0.004, ZC + 1); scene.add(alfombra);

/* paredes de yeso con zócalo */
const texPared = tex(256, 512, (g, w, h) => {
  g.fillStyle = '#f4ecdd'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(150,120,80,${Math.random() * 0.03})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  const zb = h * (1 - 0.9 / H);
  g.fillStyle = '#e4d4b8'; g.fillRect(0, zb, w, h - zb); g.fillStyle = '#c9b08a'; g.fillRect(0, zb - 5, w, 5);
});
texPared.wrapS = THREE.RepeatWrapping; texPared.repeat.set(LARGO / 4, 1);
for (const lado of [-1, 1]) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(LARGO, H), mat('#ffffff', { map: texPared }));
  p.rotation.y = -lado * Math.PI / 2; p.position.set(lado * W / 2, H / 2, ZC); scene.add(p);
}
const techo = new THREE.Mesh(new THREE.PlaneGeometry(W, LARGO), mat('#fbf5ea', { emissive: col('#f3e6cf'), emissiveIntensity: 0.35 }));
techo.rotation.x = Math.PI / 2; techo.position.set(0, H, ZC); scene.add(techo);

/* pilastras, vigas y lucernarios: entre parada y parada */
const matPilastra = mat('#f1e7d5'), matViga = mat('#ecdfc7');
const cortes = [];
for (let i = 0; i < N - 1; i++) cortes.push((PARADAS[i].z + PARADAS[i + 1].z) / 2);
for (const z of cortes) {
  for (const lado of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.46, H, 0.7), matPilastra); pil.position.set(lado * (W / 2 - 0.22), H / 2, z); scene.add(pil);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.9), matViga); cap.position.set(lado * (W / 2 - 0.28), H - 0.55, z); scene.add(cap);
  }
  const viga = new THREE.Mesh(new THREE.BoxGeometry(W, 0.45, 0.5), matViga); viga.position.set(0, H - 0.22, z); scene.add(viga);
}
for (const p of PARADAS) {
  const luz = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.46, 3.4), brillo('#fff8ea'));
  luz.rotation.x = Math.PI / 2; luz.position.set(0, H - 0.01, p.z); scene.add(luz);
}
/* lámparas colgantes con llama, sobre la alfombra */
const llamas = [];
const perfilCuenco = [new THREE.Vector2(0.02, -0.2), new THREE.Vector2(0.22, -0.12), new THREE.Vector2(0.3, 0), new THREE.Vector2(0.28, 0.02)];
for (const z of cortes) {
  const g = new THREE.Group(); g.position.set(0, H - 1.6, z + 0.9);
  const cuerda = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3), mat(C.tinta)); cuerda.position.y = 0.66; g.add(cuerda);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(perfilCuenco, 24), mat('#b8743d', { roughness: 0.35, metalness: 0.8, side: THREE.DoubleSide })));
  const llama = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), brillo('#ffd08a')); llama.scale.set(1, 1.7, 1); llama.position.y = 0.12; g.add(llama);
  llamas.push(llama); scene.add(g);
}

/* carteles de sala, colgados del techo al entrar en cada sala */
for (const s of SALAS) {
  const t = tex(1400, 220, (g, w, h) => {
    g.fillStyle = s.color; rr(g, 0, 0, w, h, 36); g.fill();
    g.fillStyle = '#fff6ea'; g.font = `800 96px ${FD}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    centrado(g, es(s.nombre[0], s.nombre[1]), w / 2, h / 2 + 4, w - 120);
  });
  const c = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.66), mat('#ffffff', { map: t, roughness: 0.6 }));
  c.position.set(0, H - 1.0, s.z); scene.add(c);
  for (const x of [-1.6, 1.6]) { const cad = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5), mat(C.tinta)); cad.position.set(x, H - 0.45, s.z); scene.add(cad); }
}

/* entrada: rótulo de bienvenida */
{
  const t = tex(1400, 320, (g, w, h) => {
    g.fillStyle = C.papel; rr(g, 8, 8, w - 16, h - 16, 28); g.fill();
    g.strokeStyle = C.naranja; g.lineWidth = 8; rr(g, 30, 30, w - 60, h - 60, 18); g.stroke();
    g.textAlign = 'center'; g.fillStyle = C.naranja; g.font = `700 40px ${FB}`;
    g.fillText(es('Museo del currículum', 'Museum of my CV'), w / 2, 108);
    g.fillStyle = C.tinta; g.font = `800 114px ${FD}`; g.fillText('Pablo Campayo Viñes', w / 2, 232);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.0), mat('#ffffff', { map: t, roughness: 0.6 }));
  m.position.set(0, H - 1.35, Z0 - 4.5); scene.add(m);
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat('#efe5d3')); fondo.position.set(0, H / 2, Z0); fondo.rotation.y = Math.PI; scene.add(fondo);
}

/* fondo del pasillo: la puerta blanca a la galería de proyectos */
const ZP = Z1 + 0.01, PW = 2.6, PH = 4.2;
for (const [w, h, x, y] of [[(W - PW) / 2, H, -(W + PW) / 4, H / 2], [(W - PW) / 2, H, (W + PW) / 4, H / 2], [PW, H - PH, 0, PH + (H - PH) / 2]]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#efe5d3')); m.position.set(x, y, ZP); scene.add(m);
}
for (const [w, h, x, y] of [[0.24, PH + 0.24, -PW / 2 - 0.12, PH / 2 + 0.12], [0.24, PH + 0.24, PW / 2 + 0.12, PH / 2 + 0.12], [PW + 0.48, 0.24, 0, PH + 0.12]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), mat(C.naranja, { roughness: 0.5 })); m.position.set(x, y, ZP + 0.1); scene.add(m);
}
const luzPuerta = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), brillo('#ffffff')); luzPuerta.position.set(0, PH / 2, ZP - 0.02); scene.add(luzPuerta);
{
  const t = tex(1024, 150, (g, w, h) => { g.fillStyle = C.tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 66px ${FD}`; g.fillText(es('Galería de proyectos', 'Project gallery'), w / 2, h / 2); });
  const c = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.56), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  c.position.set(0, PH + 0.75, ZP + 0.05); scene.add(c);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(PW * 3.2, PH * 1.9), new THREE.MeshBasicMaterial({
    map: tex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.45, 'rgba(255,250,240,.35)'); r.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }),
    transparent: true, depthWrite: false, toneMapped: false,
  })); halo.position.set(0, PH / 2, ZP + 0.4); scene.add(halo);
}

/* ---------- la alcoba de cada parada: hornacina de color, peana, vitrina y placa dorada ---------- */
const giran = [], animados = [];
function forma(w, h) {        // rectángulo con arco de medio punto arriba
  const s = new THREE.Shape(); const r = w / 2;
  s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.lineTo(-r, 0);
  return s;
}
function alcoba(p) {
  const g = new THREE.Group();
  const color = SALAS[p.sala].color;
  const luzFondo = tex(256, 512, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    const r = c.createRadialGradient(w / 2, h * 0.32, 10, w / 2, h * 0.32, h * 0.62);
    r.addColorStop(0, 'rgba(255,214,160,.55)'); r.addColorStop(1, 'rgba(255,214,160,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h);
  });
  const fondo = new THREE.Mesh(new THREE.ShapeGeometry(forma(3.4, 4.2), 24), mat('#ffffff', { map: luzFondo, roughness: 0.9 }));
  const uv = fondo.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 1.7) / 3.4, uv.getY(i) / 4.2);
  fondo.position.z = 0.012; g.add(fondo);
  const marco = forma(3.75, 4.4); marco.holes.push(forma(3.4, 4.2));
  const moldura = new THREE.Mesh(new THREE.ExtrudeGeometry(marco, { depth: 0.12, bevelEnabled: false, curveSegments: 24 }), mat('#efe3cc', { roughness: 0.6 }));
  g.add(moldura);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 1.0), mat('#f7f1e6', { roughness: 0.35 })); base.position.set(0, 0.525, 0.95); g.add(base);
  const zocalo = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 1.12), mat('#e6d8bf')); zocalo.position.set(0, 0.05, 0.95); g.add(zocalo);
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 1.1), mat('#e6d8bf', { roughness: 0.4 })); tapa.position.set(0, 1.085, 0.95); g.add(tapa);
  const tp = tex(800, 260, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f3d38c'); gr.addColorStop(0.5, '#d6a24a'); gr.addColorStop(1, '#b9822f');
    c.fillStyle = gr; rr(c, 0, 0, w, h, 18); c.fill();
    c.strokeStyle = 'rgba(80,50,10,.45)'; c.lineWidth = 4; rr(c, 14, 14, w - 28, h - 28, 12); c.stroke();
    c.fillStyle = '#3b2608'; c.textAlign = 'center';
    c.font = `800 62px ${FD}`; centrado(c, es(p.placa[0], p.placa[1]), w / 2, 118, w - 70);
    c.font = `600 40px ${FB}`; c.fillText(Array.isArray(p.placa[2]) ? es(p.placa[2][0], p.placa[2][1]) : p.placa[2].replace('hoy', es('hoy', 'now')), w / 2, 196);
  });
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.34), mat('#ffffff', { map: tp, metalness: 0.6, roughness: 0.35 }));
  placa.position.set(0, 0.66, 1.452); g.add(placa);
  const vit = new THREE.Group(); vit.position.set(0, 1.12, 0.95);
  const cristal = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.02, 0.86), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, envMapIntensity: 2.2, depthWrite: false }));
  cristal.position.y = 0.51; vit.add(cristal);
  const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.12, 1.02, 0.86)), new THREE.LineBasicMaterial({ color: '#b98a3e' }));
  aristas.position.y = 0.51; vit.add(aristas);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.04, 0.9), LATON()); cap.position.y = 1.04; vit.add(cap);
  g.add(vit);
  const cono = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.3, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1d6', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }));
  cono.position.set(0, 2.8, 0.95); g.add(cono);
  const plato = new THREE.Group(); plato.position.set(0, 1.12, 0.95);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.04, 40), LATON()); disco.position.y = 0.02; plato.add(disco);
  const premio = new THREE.Group(); premio.position.y = 0.04; plato.add(premio);
  PREMIOS[p.premio](premio, p);
  g.add(plato);
  giran.push(premio);
  g.position.set(p.lado * (W / 2 - 0.02), 0, p.z);
  g.rotation.y = -p.lado * Math.PI / 2;
  scene.add(g);
}

/* ---------- los premios ---------- */
function diploma(g, linea1, linea2, fecha, enCurso) {
  const t = tex(700, 500, (c, w, h) => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#c9a15c'; c.lineWidth = 8; c.strokeRect(20, 20, w - 40, h - 40); c.lineWidth = 2; c.strokeRect(34, 34, w - 68, h - 68);
    c.textAlign = 'center'; c.fillStyle = '#8a6a3a'; c.font = `600 30px ${FB}`; c.fillText(es('TÍTULO', 'DIPLOMA'), w / 2, 98);
    c.fillStyle = C.tinta; c.font = `800 52px ${FD}`; centrado(c, es(linea1[0], linea1[1]), w / 2, 180, w - 110);
    c.font = `700 40px ${FD}`; centrado(c, es(linea2[0], linea2[1]), w / 2, 236, w - 110);
    c.fillStyle = C.tinta2; c.font = `600 30px ${FB}`; c.fillText('Pablo Campayo Viñes', w / 2, 318); c.fillText(fecha, w / 2, 362);
    c.fillStyle = enCurso ? C.naranja : '#b3341c'; c.beginPath(); c.arc(w - 112, h - 104, 46, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = `800 ${enCurso ? 20 : 30}px ${FB}`; c.fillText(enCurso ? es('EN CURSO', 'ONGOING') : 'EQF 4', w - 112, h - 96);
  });
  const marco = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.04), mat(C.madera, { roughness: 0.45 })); marco.position.set(0, 0.42, -0.05); marco.rotation.x = -0.12; g.add(marco);
  const hoja = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.486), mat('#ffffff', { map: t })); hoja.position.set(0, 0.42, -0.028); hoja.rotation.x = -0.12; g.add(hoja);
  const pata = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.03), mat(C.madera)); pata.position.set(0, 0.25, -0.2); pata.rotation.x = 0.35; g.add(pata);
}
function medalla(g, emblema, texto) {
  const cara = tex(512, 512, (c, w, h) => {
    const gr = c.createRadialGradient(w * 0.4, h * 0.35, 20, w / 2, h / 2, w / 2); gr.addColorStop(0, '#ffe7a8'); gr.addColorStop(0.6, '#d6a24a'); gr.addColorStop(1, '#9a6a1f');
    c.fillStyle = gr; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill();
    c.strokeStyle = 'rgba(90,55,10,.55)'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 30, 0, 7); c.stroke();
    c.fillStyle = '#5a3a0c'; c.strokeStyle = '#5a3a0c'; c.lineWidth = 16; c.lineCap = 'round';
    emblema(c, w, h);
    c.fillStyle = '#5a3a0c'; c.textAlign = 'center'; c.font = `800 64px ${FD}`; c.fillText(texto, w / 2, h - 96);
  });
  cara.center.set(0.5, 0.5); cara.rotation = Math.PI / 2;
  const lado = mat('#c08f3c', { metalness: 1, roughness: 0.3 });
  const caraM = new THREE.MeshStandardMaterial({ map: cara, metalness: 0.85, roughness: 0.3 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.035, 48), [lado, caraM, caraM]);
  m.rotation.x = Math.PI / 2; m.position.y = 0.5; g.add(m);
  const cinta = mat(C.naranja, { roughness: 0.7, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.42), cinta); c.position.set(s * 0.09, 0.86, -0.02); c.rotation.z = s * 0.38; g.add(c); }
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9), LATON()); pie.position.set(0, 0.5, -0.06); g.add(pie);
  const travesano = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44), LATON()); travesano.rotation.z = Math.PI / 2; travesano.position.set(0, 1.04, -0.04); g.add(travesano);
}
const PREMIOS = {
  smr(g) {
    diploma(g, ['Técnico', 'Technician'], ['Sistemas Microinformáticos y Redes', 'Microcomputer Systems & Networks'], '2023 – 2025', false);
    const router = new THREE.Group(); router.position.set(0.27, 0, 0.2);
    const rc = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.17), mat('#f3efe7', { roughness: 0.3 })); rc.position.y = 0.025; router.add(rc);
    for (const x of [-0.09, 0.09]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2), mat('#2a2622')); a.position.set(x, 0.13, -0.07); router.add(a); }
    for (let i = 0; i < 4; i++) { const led = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.01, 0.006), brillo('#3ee07a')); led.position.set(-0.08 + i * 0.05, 0.03, 0.087); router.add(led); animados.push((t) => { led.visible = Math.sin(t * (5 + i * 1.7) + i) > -0.2; }); }
    g.add(router);
  },
  dam(g) {
    diploma(g, ['Técnico Superior', 'Higher Technician'], ['Desarrollo de Aplicaciones Multiplataforma', 'Cross-Platform Application Development'], '2025 – 2027', true);
    const birrete = new THREE.Group(); birrete.position.set(-0.24, 0.02, 0.2); birrete.rotation.y = 0.5;
    const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 24), mat('#1d1a17', { roughness: 0.6 })); copa.position.y = 0.04; birrete.add(copa);
    const tabla = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.015, 0.3), mat('#1d1a17', { roughness: 0.6 })); tabla.position.y = 0.088; tabla.rotation.y = Math.PI / 4; birrete.add(tabla);
    const borla = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12), mat(C.naranja)); borla.position.set(0.13, 0.03, 0); birrete.add(borla);
    g.add(birrete);
  },
  atenas(g) {
    g.scale.setScalar(1.4);
    // Atenas: un Partenón en miniatura, el portátil con el portal turístico y la tarjeta de embarque
    const marmol = mat('#f6f1e6', { roughness: 0.5 });
    const t = new THREE.Group(); t.position.set(-0.2, 0, -0.12); t.rotation.y = 0.35;
    for (const [w, h, d, y] of [[0.5, 0.025, 0.3, 0.0125], [0.46, 0.025, 0.26, 0.0375]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), marmol); m.position.y = y; t.add(m); }
    for (const z of [-0.1, 0.1]) for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.19, 12), marmol); c.position.set(-0.19 + i * 0.076, 0.145, z); t.add(c); }
    const arq = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.25), marmol); arq.position.y = 0.257; t.add(arq);
    const fr = new THREE.Shape(); fr.moveTo(-0.24, 0); fr.lineTo(0.24, 0); fr.lineTo(0, 0.07); fr.lineTo(-0.24, 0);
    const fronton = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.25, bevelEnabled: false }), marmol); fronton.position.set(0, 0.274, -0.125); t.add(fronton);
    g.add(t);
    const port = new THREE.Group(); port.position.set(0.24, 0, 0.1); port.rotation.y = -0.45;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.23), mat('#c9ccd1', { metalness: 0.7, roughness: 0.3 })); base.position.y = 0.0075; port.add(base);
    const tapa = new THREE.Group(); tapa.position.set(0, 0.015, -0.115); tapa.rotation.x = -0.3;
    tapa.add((() => { const _m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.01), mat('#c9ccd1', { metalness: 0.7, roughness: 0.3 })); _m.position.copy(new THREE.Vector3(0, 0.11, 0)); return _m; })());
    const web = tex(680, 430, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#1d4e89'; c.fillRect(0, 0, w, 170); c.fillStyle = '#fff'; c.font = `800 54px ${FD}`; c.fillText(es('Descubre Atenas', 'Discover Athens'), 34, 92); c.font = `600 26px ${FB}`; c.fillText(es('Guía, noticias y cuestionarios', 'Guide, news and quizzes'), 36, 136);
      c.fillStyle = '#e3e8ef'; for (let i = 0; i < 3; i++) { rr(c, 34 + i * 150, 200, 132, 92, 12); c.fill(); }
      c.fillStyle = '#d0d6de'; c.fillRect(34, 318, 300, 14); c.fillRect(34, 346, 240, 14);
      c.fillStyle = C.naranja; rr(c, w - 300, h - 112, 266, 76, 38); c.fill(); c.fillStyle = '#fff'; c.font = `700 26px ${FB}`; c.fillText(es('¿En qué te ayudo?', 'How can I help?'), w - 278, h - 64);
    });
    const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshBasicMaterial({ map: web, toneMapped: false })); pant.position.set(0, 0.11, 0.0055); tapa.add(pant);
    port.add(tapa); g.add(port);
    const billete = tex(600, 240, (c, w, h) => {
      c.fillStyle = '#fffdf7'; rr(c, 0, 0, w, h, 18); c.fill(); c.fillStyle = '#1d4e89'; c.fillRect(0, 0, w, 54);
      c.fillStyle = '#fff'; c.font = `800 28px ${FB}`; c.fillText(es('TARJETA DE EMBARQUE', 'BOARDING PASS'), 24, 37);
      c.fillStyle = C.tinta; c.font = `800 76px ${FD}`; c.fillText('VLC', 24, 150); c.fillText('ATH', 330, 150);
      c.fillStyle = C.naranja; c.font = `800 52px ${FD}`; c.fillText('→', 222, 146);
      c.fillStyle = C.tinta2; c.font = `600 24px ${FB}`; c.fillText(es('Prácticas · marzo 2025', 'Internship · March 2025'), 24, 206);
      c.setLineDash([8, 8]); c.strokeStyle = '#c9b48e'; c.lineWidth = 3; c.beginPath(); c.moveTo(w - 70, 60); c.lineTo(w - 70, h); c.stroke();
    });
    const pase = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.12), mat('#ffffff', { map: billete, roughness: 0.6 }));
    pase.rotation.set(-Math.PI / 2 + 0.06, 0, 0.25); pase.position.set(-0.18, 0.006, 0.24); g.add(pase);
  },
  turia(g) {
    g.scale.setScalar(1.4);
    // RS Turia (recambios de automóvil): un disco de freno con su pinza y el monitor con la web de reservas
    const disco = new THREE.Group(); disco.position.set(-0.2, 0.25, -0.02); disco.rotation.y = 0.4;
    const acero = mat('#a9aeb5', { metalness: 1, roughness: 0.32 });
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.026, 56), acero); d.rotation.x = Math.PI / 2; disco.add(d);
    const buje = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 40), mat('#6f747b', { metalness: 1, roughness: 0.4 })); buje.rotation.x = Math.PI / 2; disco.add(buje);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; const tor = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 12), mat('#2a2622', { metalness: 0.6 })); tor.rotation.x = Math.PI / 2; tor.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0); disco.add(tor); }
    for (let i = 0; i < 18; i++) { const a = i * Math.PI * 2 / 18; const ag = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 8), mat('#3a3d42')); ag.rotation.x = Math.PI / 2; ag.position.set(Math.cos(a) * (0.13 + (i % 2) * 0.03), Math.sin(a) * (0.13 + (i % 2) * 0.03), 0); disco.add(ag); }
    const pinza = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 12, 24, 1.1), mat('#c8321f', { roughness: 0.35, metalness: 0.3 })); pinza.rotation.z = 0.25; pinza.scale.z = 1.6; disco.add(pinza);
    g.add(disco);
    const soporte = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.12), mat('#2a2622')); soporte.position.set(-0.2, 0.02, -0.02); g.add(soporte);
    const mon = new THREE.Group(); mon.position.set(0.24, 0, 0.06); mon.rotation.y = -0.4;
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.012, 24), mat('#2a2622')); pie.position.y = 0.006; mon.add(pie);
    const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.02), mat('#2a2622')); brazo.position.y = 0.07; mon.add(brazo);
    mon.add((() => { const _m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.21, 0.018), mat('#2a2622', { roughness: 0.4 })); _m.position.copy(new THREE.Vector3(0, 0.23, 0)); return _m; })());
    const cal = tex(660, 400, (c, w, h) => {
      c.fillStyle = '#fbf7ef'; c.fillRect(0, 0, w, h); c.fillStyle = C.tinta; c.font = `800 40px ${FD}`; c.fillText(es('Reservas del personal', 'Staff bookings'), 28, 58);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i * 3 + j) % 5 === 1 ? C.naranja : '#ece2cf'; rr(c, 28 + i * 122, 92 + j * 74, 108, 60, 10); c.fill(); }
    });
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.19), new THREE.MeshBasicMaterial({ map: cal, toneMapped: false })); sc.position.set(0, 0.23, 0.0095); mon.add(sc);
    g.add(mon);
  },
  equipo(g) {
    g.scale.setScalar(1.4);
    // McDonald's: la chapa de ENTRENADOR (blanca con franja roja) y la gorra azul marino con ribete amarillo
    const chapaT = tex(700, 250, (c, w, h) => {
      c.fillStyle = '#fbfbf8'; rr(c, 0, 0, w, h, 26); c.fill();
      c.fillStyle = '#d6201f'; c.beginPath(); c.roundRect(0, h * 0.6, w, h * 0.4, [0, 0, 26, 26]); c.fill();
      c.fillStyle = C.tinta; c.font = `800 74px ${FD}`; c.textAlign = 'center'; c.fillText('PABLO', w / 2, 112);
      c.fillStyle = '#fff'; c.font = `800 60px ${FB}`; centrado(c, es('ENTRENADOR', 'TRAINER'), w / 2, h - 30, w - 60);
    });
    const blanco = mat('#f4f4f0', { roughness: 0.3 });
    const chapa = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.165, 0.012), [blanco, blanco, blanco, blanco, mat('#ffffff', { map: chapaT, roughness: 0.25 }), blanco]);
    chapa.position.set(0.08, 0.11, 0.17); chapa.rotation.set(-0.08, -0.12, 0); g.add(chapa);
    const atril = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.08), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 0.05 })); atril.position.set(0.08, 0.0125, 0.18); atril.rotation.y = -0.12; g.add(atril);
    const marino = mat('#1c2541', { roughness: 0.85 });
    const gorra = new THREE.Group(); gorra.position.set(-0.12, 0.13, -0.12); gorra.rotation.set(0.15, 0.5, 0);
    const peanaG = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.13, 32), mat('#efe6d4', { roughness: 0.4 })); peanaG.position.set(-0.12, 0.065, -0.12); g.add(peanaG);
    const copa = new THREE.Mesh(new THREE.SphereGeometry(0.15, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), marino); copa.scale.set(1, 0.82, 1.08); gorra.add(copa);
    const boton = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), marino); boton.position.y = 0.123; gorra.add(boton);
    const vis = new THREE.Shape(); vis.absellipse(0, 0, 0.15, 0.17, Math.PI, 2 * Math.PI, false); vis.lineTo(-0.15, 0);
    const visera = new THREE.Mesh(new THREE.ExtrudeGeometry(vis, { depth: 0.012, bevelEnabled: false, curveSegments: 32 }), marino);
    visera.rotation.x = Math.PI / 2 - 0.12; visera.position.set(0, 0.018, 0.05); gorra.add(visera);
    const pts = []; for (let i = 0; i <= 32; i++) { const a = Math.PI + (i / 32) * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * 0.15, -Math.sin(a) * 0.17, 0)); }
    const ribete = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.007, 8), mat('#f2b705', { roughness: 0.5 }));
    ribete.rotation.x = Math.PI / 2 - 0.12; ribete.position.set(0, 0.026, 0.05); gorra.add(ribete);
    g.add(gorra);
  },
  idiomas(g) {
    const t = tex(700, 500, (c, w, h) => {
      c.fillStyle = '#fffdf7'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f3a6b'; c.fillRect(0, 0, w, 70);
      c.fillStyle = '#fff'; c.font = `700 32px ${FB}`; c.textAlign = 'center'; c.fillText('Cambridge English', w / 2, 47);
      c.fillStyle = C.tinta; c.font = `800 74px ${FD}`; c.fillText('B2 First', w / 2, 190);
      c.fillStyle = C.tinta2; c.font = `600 30px ${FB}`; c.fillText('Pablo Campayo Viñes', w / 2, 260);
      c.fillStyle = '#1f3a6b'; c.font = `800 46px ${FD}`; c.fillText(es('Nivel B2', 'Level B2'), w / 2, 350);
      c.strokeStyle = '#c9a15c'; c.lineWidth = 6; c.strokeRect(14, 84, w - 28, h - 98);
    });
    const marco = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.54, 0.04), mat(C.madera, { roughness: 0.45 })); marco.position.set(0, 0.42, -0.05); marco.rotation.x = -0.12; g.add(marco);
    const hoja = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.46), mat('#ffffff', { map: t })); hoja.position.set(0, 0.42, -0.028); hoja.rotation.x = -0.12; g.add(hoja);
    const pata = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.03), mat(C.madera)); pata.position.set(0, 0.25, -0.2); pata.rotation.x = 0.35; g.add(pata);
    const bocas = [['ES', '#e8590c'], ['VA', '#ff9a3c'], ['EN', '#1f3a6b'], ['FR', '#b8743d']];
    bocas.forEach(([cod, cc], i) => {
      const tb = tex(200, 160, (c, w, h) => { c.fillStyle = cc; rr(c, 4, 4, w - 8, h - 40, 30); c.fill(); c.beginPath(); c.moveTo(40, h - 38); c.lineTo(34, h - 4); c.lineTo(78, h - 38); c.fill(); c.fillStyle = '#fff'; c.font = `800 70px ${FD}`; c.textAlign = 'center'; c.fillText(cod, w / 2, 90); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.128), new THREE.MeshBasicMaterial({ map: tb, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
      g.add(m);
      animados.push((tt) => { const a = i * 1.57 + tt * 0.4; m.position.set(Math.cos(a) * 0.4, 0.82 + Math.sin(tt * 1.5 + i) * 0.04, Math.sin(a) * 0.22 + 0.05); });
    });
  },
  ccna(g) {
    const cara = tex(512, 512, (c, w, h) => {
      c.fillStyle = '#16365c'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(w / 2 + Math.cos(a) * 250, h / 2 + Math.sin(a) * 250); } c.closePath(); c.fill();
      c.strokeStyle = '#d6a24a'; c.lineWidth = 14; c.stroke();
      c.strokeStyle = '#7fc4ff'; c.lineWidth = 8; c.fillStyle = '#7fc4ff';
      const nodos = [[256, 150], [170, 230], [342, 230], [210, 320], [302, 320]];
      [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [1, 2]].forEach(([a, b]) => { c.beginPath(); c.moveTo(...nodos[a]); c.lineTo(...nodos[b]); c.stroke(); });
      nodos.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); });
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 72px ${FD}`; c.fillText('CCNA 1', w / 2, 420);
    });
    cara.center.set(0.5, 0.5); cara.rotation = Math.PI / 2;
    const caraM = new THREE.MeshStandardMaterial({ map: cara, metalness: 0.3, roughness: 0.4, transparent: true, alphaTest: 0.5 });
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 6), [mat('#c79a52', { metalness: 1, roughness: 0.3 }), caraM, caraM]);
    ins.rotation.x = Math.PI / 2; ins.position.y = 0.52; g.add(ins);
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3), LATON()); pie.position.set(0, 0.15, -0.03); g.add(pie);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.22), mat('#3a4048', { metalness: 0.5, roughness: 0.4 })); sw.position.set(0, 0.025, 0.12); g.add(sw);
    for (let i = 0; i < 6; i++) { const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.006), brillo(i % 3 ? '#3ee07a' : '#ffb000')); led.position.set(-0.19 + i * 0.075, 0.04, 0.232); g.add(led); animados.push((t) => { led.visible = Math.sin(t * (7 + i) + i * 2.1) > -0.4; }); }
  },
  skills(g) {
    const atril = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.2), mat(C.madera, { roughness: 0.55 })); atril.position.set(0, 0.08, 0.08); atril.rotation.x = -0.25; g.add(atril);
    const fichasS = [['Java', '#e8590c'], ['Kotlin', '#7a4cd9'], ['SQL', '#2f7de1'], ['C', '#1b1712'], ['Git', '#d8452a'], ['Linux', '#1b1712'], ['Android', '#2f9e55'], ['Web', '#2f7de1']];
    fichasS.forEach(([n, cc], i) => {
      const t = tex(180, 240, (c, w) => { c.fillStyle = '#fbf6ec'; rr(c, 0, 0, w, 240, 22); c.fill(); c.fillStyle = cc; c.textAlign = 'center'; const tam = n.length > 5 ? 34 : n.length > 3 ? 44 : 62; c.font = `800 ${tam}px ${FD}`; c.fillText(n, w / 2, 130); c.beginPath(); c.arc(w / 2, 186, 12, 0, 7); c.fill(); });
      const lado = mat('#efe6d4', { roughness: 0.4 });
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.27, 0.05), [lado, lado, lado, lado, mat('#ffffff', { map: t, roughness: 0.4 }), lado]);
      const fila = i < 4 ? 0 : 1, k = i % 4;
      f.position.set(-0.33 + k * 0.22, 0.26 + fila * 0.32, 0.06 - fila * 0.08); f.rotation.x = -0.22;
      g.add(f);
      animados.push((tt) => { f.position.y = 0.26 + fila * 0.32 + Math.max(0, Math.sin(tt * 1.4 - i * 0.6)) * 0.03; });
    });
  },
};
PARADAS.forEach((p) => { if (p.premio) alcoba(p); });

/* ---------- la cámara: se detiene de frente a cada alcoba ---------- */
function pose(i) {
  const p = PARADAS[i];
  if (i === 0) return { pos: new THREE.Vector3(0, 1.7, Z0 - 0.8), mira: new THREE.Vector3(0, 2.1, -30) };
  if (i === N - 1) return { pos: new THREE.Vector3(0, 1.8, Z1 + 2.4), mira: new THREE.Vector3(0, PH / 2, Z1) };
  return { pos: new THREE.Vector3(-p.lado * 1.05, 1.66, p.z), mira: new THREE.Vector3(p.lado * (W / 2), 1.5, p.z) };
}
const POSES = PARADAS.map((_, i) => pose(i));
const suaviza = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function estado(sv) {
  const k = Math.min(N - 1, Math.max(0, sv));
  const i = Math.min(N - 2, Math.floor(k)), f = k - i;
  const e = suaviza(0.3, 0.88, f);
  const pos = POSES[i].pos.clone().lerp(POSES[i + 1].pos, e);
  const delante = new THREE.Vector3(pos.x * 0.2, 1.75, pos.z - 12);
  const m = POSES[i].mira.clone().lerp(delante, suaviza(0.26, 0.5, f));
  m.lerp(POSES[i + 1].mira, suaviza(0.68, 0.9, f));
  return { pos, m };
}

/* ---------- fichas e índice ---------- */
let activo = -1;
function marcar(sv) {
  const i = Math.min(N - 1, Math.max(0, Math.round(sv)));
  if (i === activo) return;
  activo = i;
  fichas.forEach((f, k) => { f.classList.toggle('activo', k === i); f.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
  indice.forEach((a) => {
    const desde = +a.dataset.irParada, hasta = a.dataset.hasta ? +a.dataset.hasta : desde;
    a.toggleAttribute('aria-current', i >= desde && i <= hasta);
  });
}
function yParada(k) { return sec.offsetTop + (sec.offsetHeight - innerHeight) * (k / (N - 1)); }
indice.forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  const y = yParada(+a.dataset.irParada);
  if (window.__suave) window.__suave.to(y); else scrollTo({ top: y, behavior: 'smooth' });
}));

/* ---------- bucle ---------- */
let visible = false, ancho = 0, alto = 0, previo = performance.now();
function medir() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  if (w === ancho && h === alto) return;
  ancho = w; alto = h; renderer.setSize(w, h, false);
  cam.aspect = w / h;
  const movil = w < 900;
  cam.fov = movil ? 66 : 50;
  // el premio va a un lado y la ficha al otro: se desplaza el encuadre
  if (movil) cam.setViewOffset(w, h, 0, h * 0.22, w, h);
  else cam.setViewOffset(w, h, w * 0.09, 0, w, h);
  cam.updateProjectionMatrix();
}
function progreso() { const r = sec.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (sec.offsetHeight - innerHeight))); }
let s = 0;
const posCam = POSES[0].pos.clone(), mira = POSES[0].mira.clone();
const reloj = new THREE.Clock();
function bucle() {
  if (!visible) return;
  requestAnimationFrame(bucle);
  medir();
  const ahora = performance.now(), dt = Math.min(0.25, (ahora - previo) / 1000); previo = ahora;
  const k = (v) => 1 - Math.exp(-dt * v);
  const p = progreso();
  s += (p * (N - 1) - s) * k(4.2);
  const st = estado(s);
  posCam.lerp(st.pos, k(6)); mira.lerp(st.m, k(5));
  const t = reloj.getElapsedTime();
  cam.position.set(posCam.x, posCam.y + Math.sin(t * 1.1) * 0.01, posCam.z);
  cam.lookAt(mira);
  llamas.forEach((l, j) => { l.scale.y = 1.7 + Math.sin(t * 9 + j) * 0.18; });
  giran.forEach((g, j) => { g.rotation.y = Math.sin(t * 0.45 + j) * 0.45; });
  animados.forEach((fn) => fn(t));
  marcar(s);
  if (barra) barra.style.transform = `scaleX(${p})`;
  if (blanco) blanco.style.opacity = suaviza(N - 1.42, N - 1.02, s);
  renderer.render(scene, cam);
}
new IntersectionObserver((en) => {
  const v = en[0].isIntersecting;
  if (v && !visible) { visible = true; previo = performance.now(); requestAnimationFrame(bucle); } else if (!v) visible = false;
}, { rootMargin: '200px 0px' }).observe(sec);

new MutationObserver(() => conIdioma.forEach((t) => t.userData.pintar())).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

medir();
{ const st = estado(0); cam.position.copy(st.pos); cam.lookAt(st.m); }
renderer.render(scene, cam);
marcar(0);
sec.classList.add('listo');
