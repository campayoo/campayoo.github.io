// Museo del CV de Pablo Campayo Viñes: una galería 3D que se recorre con el scroll.
// Cada parada es una etapa de su CV; al final del pasillo, una puerta blanca lleva a la galería de proyectos.
import * as THREE from './vendor/three.module.min.js';

const sec = document.querySelector('.museo');
const lienzo = sec.querySelector('canvas');
const rotulos = [...sec.querySelectorAll('.rotulo')];
const contador = sec.querySelector('.museo-n');
const barra = sec.querySelector('.museo-barra i');
const blanco = sec.querySelector('.museo-blanco');
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'es');

/* ---------- paleta ---------- */
const C = {
  crema: '#f6f1e7', papel: '#fdfaf3', yeso: '#efe5d3', arena: '#dcc9a8', piedra: '#cdb894',
  tinta: '#1b1712', tinta2: '#5d5548', naranja: '#e8590c', naranja2: '#ff9a3c', madera: '#8a5a34',
};
const col = (c) => new THREE.Color(c);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.82, metalness: 0, ...o });
const brillo = (c) => new THREE.MeshBasicMaterial({ color: col(c), toneMapped: false });

/* ---------- texturas dibujadas en canvas ---------- */
function tex(w, h, dibujar, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); dibujar(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.userData = { cv, dibujar };
  return t;
}
function redibujar(t) { const { cv, dibujar } = t.userData; dibujar(cv.getContext('2d'), cv.width, cv.height); t.needsUpdate = true; }
const FD = '"Bricolage Grotesque", "Schibsted Grotesk", system-ui, sans-serif';
const FB = '"Schibsted Grotesk", system-ui, sans-serif';
const FM = '"JetBrains Mono", ui-monospace, monospace';
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

/* ---------- datos de las paradas (z a lo largo del pasillo, lado: -1 izq · 1 der · 0 centro) ---------- */
const PARADAS = [
  { z: 2, lado: 0 },                       // 0 entrada
  { z: -8, lado: 1, pieza: 'cifras' },      // 1 en cifras
  { z: -17, lado: -1, pieza: 'smr' },       // 2 SMR
  { z: -26, lado: 1, pieza: 'dam' },        // 3 DAM
  { z: -35, lado: -1, pieza: 'atenas' },    // 4 CrowdPolicy
  { z: -44, lado: 1, pieza: 'turia' },      // 5 RS Turia
  { z: -53, lado: -1, pieza: 'equipo' },    // 6 McDonald's
  { z: -62, lado: 1, pieza: 'idiomas' },    // 7 idiomas
  { z: -71, lado: -1, pieza: 'ccna' },      // 8 certificados
  { z: -80, lado: 1, pieza: 'skills' },     // 9 habilidades
  { z: -92, lado: 0 },                      // 10 la puerta
];
const PLACAS = {
  cifras: { es: ['El CV en cifras', '380 h de prácticas · 2 países'], en: ['My CV in numbers', '380 h of internships · 2 countries'] },
  smr: { es: ['CFGM · Sistemas y Redes', 'IES Serra Perenxisa · 2023 – 2025'], en: ['VET · Systems & Networks', 'IES Serra Perenxisa · 2023 – 2025'] },
  dam: { es: ['CFGS · Desarrollo Multiplataforma', 'IES Abastos · 2025 – hoy'], en: ['Higher VET · App Development', 'IES Abastos · 2025 – now'] },
  atenas: { es: ['CrowdPolicy · Atenas', 'Desarrollo web · mar – abr 2025'], en: ['CrowdPolicy · Athens', 'Web development · Mar – Apr 2025'] },
  turia: { es: ['RS Turia · Riba-roja', 'Técnico TIC · abr – may 2025'], en: ['RS Turia · Riba-roja', 'IT technician · Apr – May 2025'] },
  equipo: { es: ['McDonald’s A7 · Torrent', 'Equipo y entrenador · 2025 – hoy'], en: ['McDonald’s A7 · Torrent', 'Crew & trainer · 2025 – now'] },
  idiomas: { es: ['Idiomas', 'Inglés B2 Cambridge · Francés A2'], en: ['Languages', 'English B2 Cambridge · French A2'] },
  ccna: { es: ['Certificados', 'CCNA 1 · Cisco Networking Academy'], en: ['Certificates', 'CCNA 1 · Cisco Networking Academy'] },
  skills: { es: ['Habilidades', 'Lo que uso cada día'], en: ['Skills', 'What I use every day'] },
};

/* ---------- escena ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.32;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = col('#f3ead9');
scene.fog = new THREE.Fog('#f3ead9', 16, 58);
const cam = new THREE.PerspectiveCamera(58, 1, 0.1, 140);

scene.add(new THREE.HemisphereLight('#fffaf0', '#eadbc0', 1.9));
const sol = new THREE.DirectionalLight('#fff6e8', 1.2); sol.position.set(3, 10, 4); scene.add(sol);
const calido = new THREE.PointLight('#ffc48a', 6, 14, 1.6); scene.add(calido);

const W = 9.2, H = 5.6, Z0 = 10, Z1 = -98, LARGO = Z0 - Z1, ZC = (Z0 + Z1) / 2;

/* suelo de mármol en damero con cenefa naranja */
const suelo = new THREE.Mesh(new THREE.PlaneGeometry(W, LARGO), mat('#ffffff', {
  roughness: 0.45, map: tex(512, 512, (g, w, h) => {
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? '#ece2cf' : '#d9c6a3'; g.fillRect(i * s, j * s, s, s);
    }
    g.strokeStyle = 'rgba(120,90,50,.18)'; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
    for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 30, 1); }
  }, [W / 2.3, LARGO / 2.3]),
}));
suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, 0, ZC); scene.add(suelo);
for (const x of [-1, 1]) {
  const cenefa = new THREE.Mesh(new THREE.PlaneGeometry(0.18, LARGO), mat(C.naranja, { roughness: 0.5 }));
  cenefa.rotation.x = -Math.PI / 2; cenefa.position.set(x * (W / 2 - 0.55), 0.002, ZC); scene.add(cenefa);
}

/* paredes de yeso con zócalo */
const texPared = tex(256, 512, (g, w, h) => {
  g.fillStyle = '#f2e9d8'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(150,120,80,${Math.random() * 0.035})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  const zb = h * (1 - 1.05 / H);
  g.fillStyle = '#e0cfb1'; g.fillRect(0, zb, w, h - zb);
  g.fillStyle = C.naranja; g.fillRect(0, zb - 6, w, 6);
  g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, zb, w, 4);
}, [LARGO / 4, 1]);
for (const lado of [-1, 1]) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(LARGO, H), mat('#ffffff', { map: texPared }));
  p.rotation.y = -lado * Math.PI / 2; p.position.set(lado * W / 2, H / 2, ZC); scene.add(p);
}
/* techo con lucernarios entre vigas */
const techo = new THREE.Mesh(new THREE.PlaneGeometry(W, LARGO), mat('#fbf5ea', { emissive: col('#f3e6cf'), emissiveIntensity: 0.35 }));
techo.rotation.x = Math.PI / 2; techo.position.set(0, H, ZC); scene.add(techo);
const matPilastra = mat('#f1e7d5'), matViga = mat('#efe3cd');
for (let z = Z0 - 9; z > Z1 + 2; z -= 9) {
  for (const lado of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, H, 0.7), matPilastra);
    pil.position.set(lado * (W / 2 - 0.2), H / 2, z + 4.5); scene.add(pil);
    const capitel = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.9), matViga);
    capitel.position.set(lado * (W / 2 - 0.26), H - 0.55, z + 4.5); scene.add(capitel);
  }
  const viga = new THREE.Mesh(new THREE.BoxGeometry(W, 0.45, 0.5), matViga);
  viga.position.set(0, H - 0.22, z + 4.5); scene.add(viga);
  const luz = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.5, 3.2), brillo('#fff7e8'));
  luz.rotation.x = Math.PI / 2; luz.position.set(0, H - 0.01, z); scene.add(luz);
}
/* lámparas colgantes con llama */
const llamas = [];
const perfilCuenco = [new THREE.Vector2(0.02, -0.2), new THREE.Vector2(0.22, -0.12), new THREE.Vector2(0.3, 0), new THREE.Vector2(0.28, 0.02)];
for (let z = Z0 - 8.5; z > Z1 + 8; z -= 9) {
  const g = new THREE.Group(); g.position.set(0, H - 1.55, z);
  const cuerda = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3), mat(C.tinta)); cuerda.position.y = 0.66; g.add(cuerda);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(perfilCuenco, 24), mat('#b8743d', { roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide })));
  const llama = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), brillo('#ffd08a')); llama.scale.set(1, 1.7, 1); llama.position.y = 0.12; g.add(llama);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0.16, depthWrite: false })); halo.position.y = 0.12; g.add(halo);
  llamas.push(llama); scene.add(g);
}
/* pared de entrada y pared del fondo con la puerta blanca */
const fondoEntrada = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat('#efe5d3')); fondoEntrada.position.set(0, H / 2, Z0); fondoEntrada.rotation.y = Math.PI; scene.add(fondoEntrada);
const ZP = Z1 + 0.01, PW = 2.5, PH = 4.1;
for (const [w, h, x, y] of [[(W - PW) / 2, H, -(W + PW) / 4, H / 2], [(W - PW) / 2, H, (W + PW) / 4, H / 2], [PW, H - PH, 0, PH + (H - PH) / 2]]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#efe5d3')); m.position.set(x, y, ZP); scene.add(m);
}
const marco = mat(C.naranja, { roughness: 0.55 });
for (const [w, h, x, y] of [[0.22, PH + 0.22, -PW / 2 - 0.11, PH / 2 + 0.11], [0.22, PH + 0.22, PW / 2 + 0.11, PH / 2 + 0.11], [PW + 0.44, 0.22, 0, PH + 0.11]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), marco); m.position.set(x, y, ZP + 0.1); scene.add(m);
}
const luzPuerta = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), brillo('#ffffff')); luzPuerta.position.set(0, PH / 2, ZP - 0.02); scene.add(luzPuerta);
const resplandor = new THREE.Mesh(new THREE.PlaneGeometry(PW * 3.2, PH * 1.9), new THREE.MeshBasicMaterial({
  map: tex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.45, 'rgba(255,250,240,.35)'); r.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }),
  transparent: true, depthWrite: false, toneMapped: false,
})); resplandor.position.set(0, PH / 2, ZP + 0.4); scene.add(resplandor);
const texCartel = tex(1024, 160, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = C.tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 64px ${FD}`; g.fillText(lang() === 'en' ? 'Project gallery' : 'Galería de proyectos', w / 2, h / 2);
});
const cartel = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.56), new THREE.MeshBasicMaterial({ map: texCartel, transparent: true }));
cartel.position.set(0, PH + 0.7, ZP + 0.05); scene.add(cartel);

/* rótulo de bienvenida colgado de la primera viga */
const texBienvenida = tex(1400, 300, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = C.papel; rr(g, 10, 10, w - 20, h - 20, 26); g.fill();
  g.strokeStyle = C.naranja; g.lineWidth = 8; rr(g, 30, 30, w - 60, h - 60, 18); g.stroke();
  g.fillStyle = C.naranja; g.font = `700 40px ${FB}`; g.textAlign = 'center';
  g.fillText(lang() === 'en' ? 'MUSEUM · CURRICULUM VITAE' : 'MUSEO · CURRÍCULUM', w / 2, 104);
  g.fillStyle = C.tinta; g.font = `800 112px ${FD}`; g.fillText('Pablo Campayo Viñes', w / 2, 222);
});
const bienvenida = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), mat('#ffffff', { map: texBienvenida, transparent: true }));
bienvenida.position.set(0, H - 1.25, Z0 - 4.6); scene.add(bienvenida);
const cadenas = [-1.6, 1.6].map((x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.9), mat(C.tinta)); c.position.set(x, H - 0.4, Z0 - 4.6); scene.add(c); return c; });

/* ---------- piezas del museo ---------- */
const texturasIdioma = [texCartel, texBienvenida];
const animados = [];
function peana(g) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.0, 1.25), mat('#f7f0e3', { roughness: 0.6 })); base.position.y = 0.5; g.add(base);
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 1.35), mat('#eadcc3', { roughness: 0.5 })); tapa.position.y = 1.03; g.add(tapa);
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({
    map: tex(128, 128, (c, w, h) => { const r = c.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(90,60,30,.35)'); r.addColorStop(1, 'rgba(90,60,30,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h); }),
    transparent: true, depthWrite: false,
  })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.003; g.add(sombra);
}
function placa(clave, lado, z) {
  const t = tex(1024, 560, (g, w, h) => {
    const [tit, sub] = PLACAS[clave][lang()];
    g.fillStyle = C.papel; rr(g, 0, 0, w, h, 24); g.fill();
    g.fillStyle = C.naranja; g.fillRect(64, 70, 90, 10);
    g.fillStyle = C.tinta; g.font = `800 74px ${FD}`; g.textBaseline = 'alphabetic';
    let y = 200; for (const linea of partir(g, tit, w - 128)) { g.fillText(linea, 64, y); y += 84; }
    g.fillStyle = C.tinta2; g.font = `600 40px ${FB}`; g.fillText(sub, 64, h - 76);
  });
  texturasIdioma.push(t);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.04), mat('#ffffff', { map: t, roughness: 0.7 }));
  m.position.set(lado * (W / 2 - 0.075), 2.5, z + 1.6); m.rotation.y = -lado * Math.PI / 2; scene.add(m);
  const borde = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.14, 2.0), mat('#c9b48e')); borde.position.set(lado * (W / 2 - 0.02), 2.5, z + 1.6); scene.add(borde);
  // foco del techo: cono de luz suave
  const cono = new THREE.Mesh(new THREE.ConeGeometry(1.25, H - 1.1, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1d6', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
  cono.position.set(lado * 3.0, 1.0 + (H - 1.1) / 2, z); scene.add(cono);
}
function partir(g, txt, ancho) {
  const pal = txt.split(' '), out = []; let l = '';
  for (const p of pal) { const t = l ? l + ' ' + p : p; if (g.measureText(t).width > ancho && l) { out.push(l); l = p; } else l = t; }
  out.push(l); return out;
}
function pantalla(w, h, dibujar) {
  const t = tex(w, h, dibujar); return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
}

const PIEZAS = {
  cifras(g, lado) {
    // pared de cifras: cuatro marcos con número
    const datos = [['380', ['horas de prácticas', 'internship hours']], ['2', ['países', 'countries']], ['4', ['idiomas', 'languages']], ['11', ['proyectos', 'projects']]];
    datos.forEach(([n, et], i) => {
      const t = tex(512, 512, (c, w, h) => {
        c.fillStyle = C.papel; c.fillRect(0, 0, w, h);
        c.fillStyle = C.naranja; c.font = `800 200px ${FD}`; c.textAlign = 'center'; c.fillText(n, w / 2, 290);
        c.fillStyle = C.tinta2; c.font = `600 44px ${FB}`; c.fillText(et[lang() === 'en' ? 1 : 0], w / 2, 390);
      }); texturasIdioma.push(t);
      const cuadro = new THREE.Group();
      const fondo = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.08, 0.06), mat(C.madera, { roughness: 0.5 })); cuadro.add(fondo);
      const lam = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.94), mat('#ffffff', { map: t })); lam.position.z = 0.032; cuadro.add(lam);
      cuadro.position.set((i - 1.5) * 1.4, 2.3 + (i % 2) * 0.3, 0.06);
      g.add(cuadro);
    });
    g.position.x = lado * (W / 2 - 0.02); g.rotation.y = -lado * Math.PI / 2;
    return 'pared';
  },
  smr(g) {
    peana(g);
    const torre = new THREE.Group(); torre.position.set(-0.22, 1.06, 0);
    const caja = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.62), mat('#2a2622', { roughness: 0.45, metalness: 0.3 })); caja.position.y = 0.31; torre.add(caja);
    const placaBase = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), mat('#1f6b47', { roughness: 0.6 })); placaBase.position.set(0.172, 0.33, 0); placaBase.rotation.y = Math.PI / 2; torre.add(placaBase);
    for (const [y, z, w, h, c] of [[0.42, -0.08, 0.16, 0.1, '#b9bcc2'], [0.26, 0.06, 0.24, 0.05, '#3c3c46'], [0.2, 0.06, 0.24, 0.05, '#3c3c46'], [0.47, 0.13, 0.08, 0.08, '#c8a35a']]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, h, w), mat(c, { metalness: 0.4, roughness: 0.4 })); p.position.set(0.18, y, z); torre.add(p);
    }
    const vent = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 32), mat('#e8590c', { roughness: 0.4 })); vent.position.set(0.18, 0.47, -0.17); vent.rotation.y = Math.PI / 2; torre.add(vent);
    g.add(torre);
    const router = new THREE.Group(); router.position.set(0.3, 1.06, 0.12);
    const rc = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.28), mat('#f3efe7', { roughness: 0.35 })); rc.position.y = 0.035; router.add(rc);
    for (const x of [-0.15, 0.15]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32), mat('#2a2622')); a.position.set(x, 0.2, -0.12); a.rotation.x = -0.2; router.add(a); }
    for (let i = 0; i < 4; i++) { const led = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.01), brillo('#3ee07a')); led.position.set(-0.12 + i * 0.07, 0.04, 0.142); router.add(led); animados.push((t) => { led.visible = Math.sin(t * (5 + i * 1.7) + i) > -0.2; }); }
    g.add(router);
  },
  dam(g) {
    peana(g);
    const port = new THREE.Group(); port.position.set(-0.08, 1.06, 0.05); port.rotation.y = -0.25;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.03, 0.48), mat('#c9ccd1', { metalness: 0.6, roughness: 0.35 })); base.position.y = 0.015; port.add(base);
    const tapa = new THREE.Group(); tapa.position.set(0, 0.03, -0.24); tapa.rotation.x = -0.32;
    const tp = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.02), mat('#c9ccd1', { metalness: 0.6, roughness: 0.35 })); tp.position.y = 0.23; tapa.add(tp);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.4), pantalla(660, 400, (c, w, h) => {
      c.fillStyle = '#1e1b18'; c.fillRect(0, 0, w, h);
      const l = [['#ff9a3c', 'public class'], ['#f6f1e7', ' Pablo {'], ['#8fc6ff', '  String ciclo'], ['#f6f1e7', ' = "DAM";'], ['#8fc6ff', '  int horas'], ['#f6f1e7', ' = 380;'], ['#9bdc8a', '  // Java · Kotlin · SQL'], ['#f6f1e7', '}']];
      c.font = `500 30px ${FM}`; let y = 52, x = 24;
      for (let i = 0; i < l.length; i++) { c.fillStyle = l[i][0]; c.fillText(l[i][1], x, y); x += c.measureText(l[i][1]).width; if (i % 2 === 1 || i === l.length - 1 || i === 6) { y += 44; x = 24; } }
    })); scr.position.set(0, 0.23, 0.011); tapa.add(scr);
    port.add(tapa); g.add(port);
    const movil = new THREE.Group(); movil.position.set(0.38, 1.06, 0.22); movil.rotation.set(-0.2, -0.5, 0);
    const mc = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.018), mat('#2a2622', { roughness: 0.3 })); mc.position.y = 0.17; movil.add(mc);
    const ms = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.3), pantalla(290, 600, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9a3c'); gr.addColorStop(1, '#e8590c'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff'; c.font = `800 54px ${FD}`; c.fillText('Kotlin', 26, 120); c.font = `600 34px ${FB}`; c.fillText('Android', 28, 168);
      c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 4; i++) { rr(c, 26, 240 + i * 78, w - 52, 56, 14); c.fill(); }
    })); ms.position.set(0, 0.17, 0.0095); movil.add(ms);
    g.add(movil);
  },
  atenas(g) {
    peana(g);
    const colu = new THREE.Group(); colu.position.set(-0.26, 1.06, -0.1);
    const fuste = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.78, 20), mat('#fbf7ef', { roughness: 0.55, flatShading: true })); fuste.position.y = 0.45; colu.add(fuste);
    for (const y of [0.04, 0.87]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), mat('#f3ecdf')); b.position.y = y; colu.add(b); }
    g.add(colu);
    const nav = new THREE.Group(); nav.position.set(0.22, 1.62, 0.12); nav.rotation.y = -0.2;
    const ventana = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.54), pantalla(780, 540, (c, w, h) => {
      c.fillStyle = '#fff'; rr(c, 0, 0, w, h, 26); c.fill();
      c.fillStyle = '#efe7da'; rr(c, 0, 0, w, 58, 26); c.fill(); c.fillRect(0, 30, w, 28);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(34 + i * 30, 29, 9, 0, 7); c.fill(); });
      c.fillStyle = '#2c6fb7'; c.fillRect(0, 58, w, 150); c.fillStyle = '#fff'; c.font = `800 46px ${FD}`; c.fillText('Visit Greece', 36, 150);
      c.fillStyle = '#d8d0c2'; for (let i = 0; i < 3; i++) { c.fillRect(36, 240 + i * 42, 380 - i * 60, 18); }
      c.fillStyle = C.naranja; rr(c, w - 330, h - 150, 290, 100, 30); c.fill(); c.fillStyle = '#fff'; c.font = `700 30px ${FB}`; c.fillText('¿Te ayudo? 👋', w - 300, h - 90);
    }));
    nav.add(ventana); g.add(nav);
    animados.push((t) => { nav.position.y = 1.62 + Math.sin(t * 1.3) * 0.03; });
  },
  turia(g) {
    peana(g);
    const mon = new THREE.Group(); mon.position.set(-0.05, 1.06, -0.12);
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.02, 24), mat('#2a2622')); pie.position.y = 0.01; mon.add(pie);
    const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), mat('#2a2622')); brazo.position.y = 0.13; mon.add(brazo);
    const marcoM = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.46, 0.04), mat('#2a2622', { roughness: 0.4 })); marcoM.position.y = 0.46; mon.add(marcoM);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42), pantalla(700, 420, (c, w, h) => {
      c.fillStyle = '#fbf7ef'; c.fillRect(0, 0, w, h); c.fillStyle = C.tinta; c.font = `800 40px ${FD}`; c.fillText('Reservas', 30, 62);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i * 3 + j) % 5 === 1 ? C.naranja : '#ece2cf'; rr(c, 30 + i * 128, 100 + j * 76, 112, 60, 10); c.fill(); }
    })); sc.position.set(0, 0.46, 0.021); mon.add(sc);
    g.add(mon);
    const llave = new THREE.Group(); llave.position.set(0.32, 1.075, 0.38); llave.rotation.y = 0.6;
    const mango = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.05), mat('#9aa0a8', { metalness: 0.7, roughness: 0.3 })); llave.add(mango);
    const boca = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 20, 4.6), mat('#9aa0a8', { metalness: 0.7, roughness: 0.3 })); boca.rotation.x = Math.PI / 2; boca.position.x = 0.2; llave.add(boca);
    g.add(llave);
    const destor = new THREE.Group(); destor.position.set(-0.4, 1.08, 0.36); destor.rotation.y = -0.4;
    const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), mat(C.naranja)); pm.rotation.z = Math.PI / 2; destor.add(pm);
    const pv = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), mat('#9aa0a8', { metalness: 0.7 })); pv.rotation.z = Math.PI / 2; pv.position.x = 0.14; destor.add(pv);
    g.add(destor);
  },
  equipo(g) {
    peana(g);
    const bandeja = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.035, 0.6), mat('#c8481c', { roughness: 0.5 })); bandeja.position.set(0, 1.08, 0.02); g.add(bandeja);
    const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.24, 24), mat('#fbf7ef')); vaso.position.set(-0.22, 1.22, -0.08); g.add(vaso);
    const tapaV = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 24), mat('#efe5d3')); tapaV.position.set(-0.22, 1.35, -0.08); g.add(tapaV);
    const paja = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2), mat(C.naranja)); paja.position.set(-0.2, 1.44, -0.08); paja.rotation.z = 0.15; g.add(paja);
    const chapa = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.012), mat('#ffffff', {
      map: (() => { const t = tex(400, 130, (c, w, h) => { c.fillStyle = '#fbf7ef'; c.fillRect(0, 0, w, h); c.fillStyle = C.naranja; c.fillRect(0, 0, 16, h); c.fillStyle = C.tinta; c.font = `800 44px ${FD}`; c.fillText('Pablo', 34, 58); c.fillStyle = C.tinta2; c.font = `600 28px ${FB}`; c.fillText(lang() === 'en' ? 'Crew trainer' : 'Entrenador', 34, 104); }); texturasIdioma.push(t); return t; })(),
    })); chapa.position.set(0.18, 1.13, 0.12); chapa.rotation.x = -Math.PI / 2 + 0.25; g.add(chapa);
    const cascos = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 10, 32, Math.PI), mat('#2a2622', { roughness: 0.4 })); cascos.position.set(0.22, 1.27, -0.16); cascos.rotation.y = 0.3; g.add(cascos);
    for (const x of [-0.15, 0.15]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20), mat('#2a2622')); o.rotation.z = Math.PI / 2; o.position.set(0.22 + x * Math.cos(0.3), 1.27, -0.16 - x * Math.sin(0.3)); g.add(o); }
  },
  idiomas(g) {
    peana(g);
    const bocas = [['ES', 'nativo', '#e8590c'], ['VA', 'nativo', '#ff9a3c'], ['EN', 'B2', '#1b1712'], ['FR', 'A2', '#b8743d']];
    bocas.forEach(([cod, niv, cc], i) => {
      const t = tex(300, 220, (c, w, h) => {
        c.clearRect(0, 0, w, h); c.fillStyle = cc; rr(c, 6, 6, w - 12, h - 52, 44); c.fill();
        c.beginPath(); c.moveTo(60, h - 48); c.lineTo(52, h - 6); c.lineTo(110, h - 48); c.fill();
        c.fillStyle = '#fff'; c.font = `800 86px ${FD}`; c.fillText(cod, 34, 108);
        const nv = niv === 'nativo' && lang() === 'en' ? 'native' : niv;
        c.font = `700 36px ${FB}`; c.fillText(nv, 36, 152);
      }); texturasIdioma.push(t);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.31), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
      const a = (i / bocas.length) * Math.PI * 2;
      g.add(m);
      animados.push((tt) => {
        const ang = a + tt * 0.35;
        m.position.set(Math.cos(ang) * 0.42, 1.55 + Math.sin(tt * 1.6 + i) * 0.06 + (i % 2) * 0.22, Math.sin(ang) * 0.42);
        m.lookAt(cam.position.x, m.position.y + g.position.y * 0, cam.position.z);
      });
    });
    // las burbujas miran a la cámara en coordenadas del mundo: corregimos con la rotación del grupo
  },
  ccna(g) {
    peana(g);
    const sw = new THREE.Group(); sw.position.set(0, 1.06, -0.05);
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.09, 0.42), mat('#3a4048', { metalness: 0.5, roughness: 0.4 })); cuerpo.position.y = 0.045; sw.add(cuerpo);
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.01), mat('#111')); p.position.set(-0.34 + i * 0.085, 0.045, 0.211); sw.add(p);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.006), brillo(i % 3 ? '#3ee07a' : '#ffb000')); led.position.set(-0.34 + i * 0.085, 0.078, 0.212); sw.add(led);
      animados.push((t) => { led.visible = Math.sin(t * (7 + i) + i * 2.1) > -0.4; });
    }
    const colores = ['#2f7de1', '#e8590c', '#f2c037'];
    colores.forEach((cc, i) => {
      const x = -0.34 + (i * 2 + 1) * 0.085;
      const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.045, 0.22), new THREE.Vector3(x, 0.04, 0.38), new THREE.Vector3(x + 0.1 - i * 0.12, 0.01, 0.52), new THREE.Vector3(x - 0.3 + i * 0.2, 0.0, 0.58)]);
      const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 30, 0.012, 8), mat(cc, { roughness: 0.5 })); sw.add(tubo);
    });
    g.add(sw);
    const dip = new THREE.Group(); dip.position.set(0, 1.38, -0.42); dip.rotation.x = -0.15;
    const md = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.03), mat(C.madera)); dip.add(md);
    const pd = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.36), mat('#ffffff', { map: tex(540, 360, (c, w, h) => { c.fillStyle = '#fdfaf3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a15c'; c.lineWidth = 6; c.strokeRect(16, 16, w - 32, h - 32); c.fillStyle = C.tinta; c.textAlign = 'center'; c.font = `800 64px ${FD}`; c.fillText('CCNA 1', w / 2, 150); c.font = `600 26px ${FB}`; c.fillStyle = C.tinta2; c.fillText('Cisco Networking Academy', w / 2, 200); c.fillStyle = C.naranja; c.beginPath(); c.arc(w / 2, 272, 28, 0, 7); c.fill(); }) }));
    pd.position.z = 0.016; dip.add(pd); g.add(dip);
  },
  skills(g) {
    peana(g);
    // atril de fichas, como en el Rummikub: una ficha por habilidad
    const atril = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 0.26), mat(C.madera, { roughness: 0.6 })); atril.position.set(0, 1.1, 0.12); atril.rotation.x = -0.25; g.add(atril);
    const fichas = [['Java', '#e8590c'], ['Kotlin', '#7a4cd9'], ['SQL', '#2f7de1'], ['C', '#1b1712'], ['Git', '#d8452a'], ['Linux', '#1b1712'], ['Android', '#2f9e55'], ['WordPress', '#2f7de1']];
    fichas.forEach(([n, cc], i) => {
      const t = tex(180, 240, (c, w, h) => {
        c.fillStyle = '#fbf6ec'; rr(c, 0, 0, w, h, 22); c.fill();
        c.fillStyle = cc; c.textAlign = 'center';
        const tam = n.length > 6 ? 30 : n.length > 4 ? 40 : 56; c.font = `800 ${tam}px ${FD}`; c.fillText(n, w / 2, 130);
        c.beginPath(); c.arc(w / 2, 186, 12, 0, 7); c.fill();
      });
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.23, 0.05), [mat('#efe6d4'), mat('#efe6d4'), mat('#efe6d4'), mat('#efe6d4'), mat('#ffffff', { map: t, roughness: 0.5 }), mat('#efe6d4')]);
      const fila = i < 4 ? 0 : 1, k = i % 4;
      f.scale.setScalar(1.3); f.position.set(-0.39 + k * 0.26, 1.34 + fila * 0.33, 0.08 - fila * 0.09); f.rotation.x = -0.25;
      g.add(f);
      animados.push((tt) => { f.position.y = 1.34 + fila * 0.33 + Math.max(0, Math.sin(tt * 1.4 - i * 0.6)) * 0.035; });
    });
  },
};

const objetivos = [];   // a dónde mira la cámara en cada parada
PARADAS.forEach((p, i) => {
  if (!p.pieza) {
    objetivos.push(i === 0 ? new THREE.Vector3(0, 2.2, -30) : new THREE.Vector3(0, PH / 2, Z1));
    return;
  }
  const g = new THREE.Group();
  const tipo = PIEZAS[p.pieza](g, p.lado);
  if (tipo === 'pared') {
    g.position.z = p.z; scene.add(g);
    objetivos.push(new THREE.Vector3(p.lado * (W / 2), 2.4, p.z));
  } else {
    g.position.set(p.lado * 3.0, 0, p.z);
    g.rotation.y = -p.lado * 0.55;
    scene.add(g);
    placa(p.pieza, p.lado, p.z);
    objetivos.push(new THREE.Vector3(p.lado * 3.1, 1.2, p.z + 0.7));
  }
});

/* ---------- recorrido de la cámara ---------- */
function posParada(i) {
  const p = PARADAS[i];
  if (i === 0) return new THREE.Vector3(0, 1.65, Z0 - 1.2);
  if (i === PARADAS.length - 1) return new THREE.Vector3(0, 1.75, Z1 + 2.2);
  return new THREE.Vector3(-p.lado * 0.35, 1.6, p.z + 3.1);
}
const posiciones = PARADAS.map((_, i) => posParada(i));
const delante = (pos) => new THREE.Vector3(pos.x * 0.3, 1.7, pos.z - 12);
const suaviza = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const N = PARADAS.length;
let objetivoS = 0, s = 0;
const posCam = posiciones[0].clone(), mira = objetivos[0].clone(), miraActual = objetivos[0].clone();
function estado(sv) {
  const k = Math.min(N - 1, Math.max(0, sv));
  const i = Math.min(N - 2, Math.floor(k)), f = k - i;
  const e = suaviza(0.32, 0.9, f);
  const pos = posiciones[i].clone().lerp(posiciones[i + 1], e);
  // mirar la pieza al llegar, mirar al frente mientras caminamos
  const salir = suaviza(0.3, 0.55, f), llegar = suaviza(0.7, 0.92, f);
  const m = objetivos[i].clone().lerp(delante(pos), salir);
  m.lerp(objetivos[i + 1], llegar);
  return { pos, m };
}

/* ---------- rótulos y progreso ---------- */
let activo = -1;
function marcar(sv) {
  const i = Math.min(N - 1, Math.max(0, Math.round(sv - 0.15)));
  if (i !== activo) {
    activo = i;
    rotulos.forEach((r, k) => r.classList.toggle('activo', k === i));
    if (contador) contador.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
  }
}

/* ---------- bucle ---------- */
let visible = false, ancho = 0, alto = 0;
function medir() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  if (w === ancho && h === alto) return;
  ancho = w; alto = h; renderer.setSize(w, h, false);
  cam.aspect = w / h; cam.fov = w < 700 ? 72 : 58; cam.updateProjectionMatrix();
}
function progreso() {
  const r = sec.getBoundingClientRect();
  const total = sec.offsetHeight - innerHeight;
  return Math.min(1, Math.max(0, -r.top / total));
}
const reloj = new THREE.Clock();
let previo = performance.now();
function bucle() {
  if (!visible) return;
  requestAnimationFrame(bucle);
  medir();
  const ahora = performance.now(), dt = Math.min(0.25, (ahora - previo) / 1000); previo = ahora;
  const k = (v) => 1 - Math.exp(-dt * v);   // suavizado que no depende de los fps
  const p = progreso();
  objetivoS = p * (N - 1);
  s += (objetivoS - s) * k(4.2);
  const { pos, m } = estado(s);
  posCam.lerp(pos, k(6)); miraActual.lerp(m, k(5));
  const t = reloj.getElapsedTime();
  cam.position.set(posCam.x + Math.sin(t * 0.6) * 0.02, posCam.y + Math.sin(t * 1.1) * 0.012, posCam.z);
  cam.lookAt(miraActual);
  calido.position.set(cam.position.x, 3.6, cam.position.z - 4);
  llamas.forEach((l, k) => { l.scale.y = 1.7 + Math.sin(t * 9 + k) * 0.18; });
  animados.forEach((fn) => fn(t));
  marcar(s);
  if (barra) barra.style.transform = `scaleX(${p})`;
  // al final el pasillo se funde en blanco
  const fin = suaviza(N - 1.45, N - 1.02, s);
  if (blanco) blanco.style.opacity = fin;
  renderer.render(scene, cam);
}
new IntersectionObserver((es) => {
  const v = es[0].isIntersecting;
  if (v && !visible) { visible = true; previo = performance.now(); requestAnimationFrame(bucle); } else if (!v) visible = false;
}, { rootMargin: '200px 0px' }).observe(sec);

/* ---------- idioma: redibujar los textos dentro del museo ---------- */
new MutationObserver(() => texturasIdioma.forEach(redibujar)).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

/* primera imagen y aviso de que ya está listo */
medir();
{ const { pos, m } = estado(0); posCam.copy(pos); miraActual.copy(m); cam.position.copy(pos); cam.lookAt(m); }
renderer.render(scene, cam);
marcar(0);
sec.classList.add('listo');
