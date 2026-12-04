// Museo del CV de Pablo Campayo Viñes.
// Cinco salas de formas distintas (vestíbulo redondo, Formación rectangular, Experiencia octogonal,
// Idiomas circular y Competencias) unidas por pasillos: la cámara gira y cambia de sala con el scroll.
// En cada parada hay un «premio» en su vitrina y, al lado, una ficha HTML con los datos para RR. HH.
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

/* ---------- paleta y materiales ---------- */
const C = { papel: '#fdfaf3', tinta: '#1b1712', tinta2: '#5d5548', naranja: '#e8590c', oro: '#d6a24a', madera: '#7a4a2a' };
const col = (c) => new THREE.Color(c);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.8, metalness: 0, ...o });
const brillo = (c) => new THREE.MeshBasicMaterial({ color: col(c), toneMapped: false });
const ORO = () => mat(C.oro, { metalness: 1, roughness: 0.28 });
const LATON = () => mat('#c79a52', { metalness: 1, roughness: 0.35 });

/* ---------- texturas en canvas (se redibujan al cambiar de idioma) ---------- */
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

/* ---------- escena ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = col('#ece7df');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const cam = new THREE.PerspectiveCamera(52, 1, 0.1, 120);
scene.add(new THREE.HemisphereLight('#fbf7f0', '#cbbfae', 1.05));
const sol = new THREE.DirectionalLight('#fff6e8', 0.7); sol.position.set(4, 12, 6); scene.add(sol);


/* ================================================================ arquitectura */
const H = 5.2, PW = 2.4, PH = 3.6;
const SALAS = [
  { nombre: null, centro: [0, 0], n: 12, r: 7, color: '#e8e1d5', suelo: 'marmol', puertas: [180] },
  { nombre: ['Sala 1 · Formación', 'Room 1 · Education'], centro: [0, -15.5], rect: [11, 10], color: '#a3adb5', suelo: 'madera', puertas: [0, 90] },
  { nombre: ['Sala 2 · Experiencia', 'Room 2 · Experience'], centro: [17, -15.5], n: 8, r: 7.2, color: '#c3a894', suelo: 'madera', puertas: [270, 180] },
  { nombre: ['Sala 3 · Idiomas y certificaciones', 'Room 3 · Languages & certifications'], centro: [17, -31.5], n: 12, r: 6.2, color: '#a9b4a3', suelo: 'madera', puertas: [0, 180] },
  { nombre: ['Sala 4 · Competencias', 'Room 4 · Skills'], centro: [17, -46.5], rect: [10, 9], color: '#b3a8ac', suelo: 'madera', puertas: [0, 180], final: 180 },
];
const rad = (d) => (d * Math.PI) / 180;
function caras(s) {
  if (s.rect) { const [w, d] = s.rect; return [{ a: 0, dist: d / 2, w }, { a: 90, dist: w / 2, w: d }, { a: 180, dist: d / 2, w }, { a: 270, dist: w / 2, w: d }]; }
  return Array.from({ length: s.n }, (_, k) => ({ a: (k * 360) / s.n, dist: s.r * Math.cos(Math.PI / s.n), w: 2 * s.r * Math.sin(Math.PI / s.n) }));
}
function esquinas(s) {
  if (s.rect) { const [w, d] = s.rect; return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; }
  return Array.from({ length: s.n }, (_, k) => { const a = rad(((k + 0.5) * 360) / s.n); return [s.r * Math.sin(a), s.r * Math.cos(a)]; });
}
function cara(s, a) { return caras(s).find((c) => Math.abs(c.a - a) < 0.01); }
function puntoCara(s, a, y = 0, dentro = 0) {      // centro de una cara (en la pared) y, si se pide, metido hacia dentro
  const c = cara(s, a), r = rad(a);
  return new THREE.Vector3(s.centro[0] + Math.sin(r) * (c.dist - dentro), y, s.centro[1] + Math.cos(r) * (c.dist - dentro));
}
function forma(w, h) {        // rectángulo con arco de medio punto arriba
  const sh = new THREE.Shape(); const r = w / 2;
  sh.moveTo(-r, 0); sh.lineTo(-r, h - r); sh.absarc(0, h - r, r, Math.PI, 0, true); sh.lineTo(r, 0); sh.lineTo(-r, 0);
  return sh;
}
const ruido = (g, w, h, n, a, tam = 2) => { for (let k = 0; k < n; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, tam, tam); } };
function manchas(g, w, h, n, a) { for (let k = 0; k < n; k++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = Math.random() < 0.5 ? '0,0,0' : '255,255,255'; gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }
function texPared(color) {
  const t = tex(512, 1024, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    manchas(g, w, h, 60, 0.035); ruido(g, w, h, 9000, 0.05, 1.5);
    // zócalo de madera con moldura
    const z = h * (1 - 1.0 / H);
    const mad = g.createLinearGradient(0, z, 0, h); mad.addColorStop(0, '#8a6a4c'); mad.addColorStop(1, '#6f533a'); g.fillStyle = mad; g.fillRect(0, z, w, h - z);
    for (let y = z + 10; y < h; y += 7) { g.fillStyle = `rgba(40,25,10,${0.05 + Math.random() * 0.06})`; g.fillRect(0, y, w, 1); }
    g.fillStyle = '#e9e1d2'; g.fillRect(0, z - 10, w, 10); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, z, w, 3);
    // cornisa
    g.fillStyle = '#f1ebe0'; g.fillRect(0, 0, w, h * 0.04); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, h * 0.04, w, 4);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 4, 1 / H);
  return t;
}
const TEX_RELIEVE = tex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); ruido(g, w, h, 6000, 0.35, 1.5); }, [1, 1]);
TEX_RELIEVE.colorSpace = THREE.NoColorSpace; TEX_RELIEVE.repeat.set(1.5, 1.5);
function texMadera() {
  const t = tex(1024, 1024, (g, w, h) => {
    const tabla = w / 8;
    for (let i = 0; i < 8; i++) {
      let y = -Math.random() * 400;
      while (y < h) {
        const largo = 260 + Math.random() * 360, tono = 118 + Math.random() * 26;
        g.fillStyle = `rgb(${tono + 30},${tono - 2},${tono - 40})`; g.fillRect(i * tabla, y, tabla, largo);
        for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(70,40,15,${Math.random() * 0.09})`; g.fillRect(i * tabla + Math.random() * tabla, y, 1 + Math.random() * 2, largo); }
        g.fillStyle = 'rgba(40,22,8,.35)'; g.fillRect(i * tabla, y, tabla, 2);
        y += largo;
      }
      g.fillStyle = 'rgba(40,22,8,.3)'; g.fillRect(i * tabla, 0, 2, h);
    }
    ruido(g, w, h, 12000, 0.04, 1.5);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 3.2, 1 / 3.2);
  return t;
}
function texMarmol(r) {
  const t = tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#ece8e1'; g.fillRect(0, 0, w, h); manchas(g, w, h, 80, 0.03);
    for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(120,112,100,${0.08 + Math.random() * 0.14})`; g.lineWidth = 0.6 + Math.random() * 1.6; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (Math.random() - 0.3) * 220; y += (Math.random() - 0.5) * 220; g.quadraticCurveTo(x - 60, y + 40, x, y); } g.stroke(); }
    // incrustación de latón: dos aros finos y una rosa de los vientos discreta en el centro
    g.strokeStyle = 'rgba(160,125,70,.55)'; g.lineWidth = 5; for (const rr2 of [300, 312]) { g.beginPath(); g.arc(w / 2, h / 2, rr2, 0, 7); g.stroke(); }
    g.save(); g.translate(w / 2, h / 2); for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.fillStyle = k % 2 ? 'rgba(160,125,70,.35)' : 'rgba(110,100,90,.3)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(14, 70); g.lineTo(0, k % 2 ? 150 : 110); g.lineTo(-14, 70); g.fill(); } g.restore();
    ruido(g, w, h, 9000, 0.035, 1.5);
  });
  return t;
}
function plano(shape) {   // ShapeGeometry de una planta (x, z) puesta en horizontal
  const g = new THREE.ShapeGeometry(shape, 32); g.rotateX(Math.PI / 2); return g;
}

const luzSala = [], giraMotas = [];
const TEX_MOTA = tex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
SALAS.forEach((s, i) => {
  const cx = s.centro[0], cz = s.centro[1];
  const matP = new THREE.MeshStandardMaterial({ map: texPared(s.color), roughness: 0.95, bumpMap: TEX_RELIEVE, bumpScale: 0.6, side: THREE.DoubleSide });
  // paredes: una por cara, con hueco de puerta en arco donde toca
  caras(s).forEach((c) => {
    const sh = new THREE.Shape(); sh.moveTo(-c.w / 2, 0); sh.lineTo(c.w / 2, 0); sh.lineTo(c.w / 2, H); sh.lineTo(-c.w / 2, H); sh.lineTo(-c.w / 2, 0);
    const puerta = s.puertas.includes(c.a);
    if (puerta) sh.holes.push(forma(PW, PH));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), matP);
    const r = rad(c.a);
    m.position.set(cx + Math.sin(r) * c.dist, 0, cz + Math.cos(r) * c.dist); m.rotation.y = r + Math.PI;
    scene.add(m);
    if (puerta) {   // marco del arco
      const marco = forma(PW + 0.36, PH + 0.18); marco.holes.push(forma(PW, PH));
      const mm = new THREE.Mesh(new THREE.ExtrudeGeometry(marco, { depth: 0.24, bevelEnabled: false, curveSegments: 24 }), mat('#efe9df', { roughness: 0.7 }));
      mm.position.copy(m.position); mm.rotation.y = m.rotation.y; mm.translateZ(-0.12); scene.add(mm);
    }
  });
  // pilastras en las esquinas
  esquinas(s).forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, H, 0.42), mat('#efe9df', { roughness: 0.75, bumpMap: TEX_RELIEVE, bumpScale: 0.4 })); p.position.set(cx + x * 0.985, H / 2, cz + z * 0.985); p.rotation.y = Math.atan2(x, z); scene.add(p); });
  // planta: suelo y techo
  const planta = new THREE.Shape(esquinas(s).map(([x, z]) => new THREE.Vector2(x, z)));
  const texSuelo = s.suelo === 'marmol' ? texMarmol(s.r) : texMadera();
  const gS = plano(planta);
  if (s.suelo === 'marmol') { const uv = gS.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / (2 * s.r) + 0.5, uv.getY(k) / (2 * s.r) + 0.5); }
  const suelo = new THREE.Mesh(gS, mat('#ffffff', { map: texSuelo, roughness: s.suelo === 'marmol' ? 0.25 : 0.62, envMapIntensity: 0.22, bumpMap: TEX_RELIEVE, bumpScale: 0.4, side: THREE.DoubleSide }));
  suelo.position.set(cx, 0.002, cz); scene.add(suelo);
  const techo = new THREE.Mesh(plano(planta), mat('#f4f0e8', { emissive: col('#efe8dc'), emissiveIntensity: 0.3, bumpMap: TEX_RELIEVE, bumpScale: 0.3, side: THREE.DoubleSide }));
  techo.position.set(cx, H, cz); scene.add(techo);
  // lucernario: óculo redondo en las salas poligonales, rectangular en las demás
  const luz = new THREE.Mesh(s.rect ? new THREE.PlaneGeometry(s.rect[0] * 0.5, s.rect[1] * 0.4) : new THREE.CircleGeometry(s.r * 0.32, 48), brillo('#fff9ec'));
  luz.rotation.x = Math.PI / 2; luz.position.set(cx, H - 0.01, cz); scene.add(luz);
  const pl = new THREE.PointLight('#ffe6c7', 9, 14, 1.4); pl.position.set(cx, H - 1.3, cz); scene.add(pl); luzSala.push(pl);
  // motas de luz que flotan en la sala
  const npts = 70, pos = new Float32Array(npts * 3), rr0 = s.rect ? Math.min(...s.rect) / 2 : s.r * 0.8;
  for (let k = 0; k < npts; k++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * rr0; pos.set([Math.sin(a) * d, 2.3 + Math.random() * 2.6, Math.cos(a) * d], k * 3); }
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motas = new THREE.Points(gp, new THREE.PointsMaterial({ color: '#fff0d0', size: 0.03, map: TEX_MOTA, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  motas.position.set(cx, 0, cz); scene.add(motas); giraMotas.push(motas);
  // cartel de la sala siguiente, encima de la puerta de salida
  const sig = SALAS[i + 1];
  const salida = s.puertas[s.puertas.length - 1];
  if (sig && sig.nombre) {
    const t = tex(1300, 200, (g, w, h) => { g.fillStyle = '#f4efe6'; rr(g, 0, 0, w, h, 10); g.fill(); g.strokeStyle = '#b28c55'; g.lineWidth = 6; rr(g, 12, 12, w - 24, h - 24, 6); g.stroke(); g.fillStyle = '#2a241d'; g.font = `700 84px ${FD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; centrado(g, es(sig.nombre[0], sig.nombre[1]), w / 2, h / 2 + 4, w - 100); });
    const c = cara(s, salida), anchoC = Math.min(c.w - 0.5, 3.6);
    const cartel = new THREE.Mesh(new THREE.PlaneGeometry(anchoC, anchoC * 200 / 1300), mat('#ffffff', { map: t, roughness: 0.6 }));
    cartel.position.copy(puntoCara(s, salida, PH + 0.6 + 0.01, 0.06)); cartel.rotation.y = rad(salida) + Math.PI; scene.add(cartel);
  }
});
/* pasillos entre salas: dos paredes y techo a la altura de la puerta */
const TEX_MADERA_P = texMadera(); TEX_MADERA_P.repeat.set(1 / 3.2, 1 / 3.2);
function pasillo(a, b) {
  const d = b.clone().sub(a); const L = d.length(); const ang = Math.atan2(d.x, d.z);
  const g = new THREE.Group(); g.position.copy(a.clone().add(b).multiplyScalar(0.5)); g.rotation.y = ang;
  const m = new THREE.MeshStandardMaterial({ map: texPared('#e6dfd3'), roughness: 0.95, bumpMap: TEX_RELIEVE, bumpScale: 0.6, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.3, PH), m); p.rotation.y = Math.PI / 2; p.position.set(s * PW / 2, PH / 2, 0); g.add(p); }
  const t = new THREE.Mesh(new THREE.PlaneGeometry(PW, L + 0.3), m); t.rotation.x = Math.PI / 2; t.position.y = PH; g.add(t);
  const alf = new THREE.Mesh(new THREE.PlaneGeometry(1.3, L + 0.4), mat('#8c7a66', { roughness: 1, bumpMap: TEX_RELIEVE, bumpScale: 0.8 })); alf.rotation.x = -Math.PI / 2; alf.position.y = 0.004; g.add(alf);
  const sueloP = new THREE.Mesh(new THREE.PlaneGeometry(PW, L + 0.3), mat('#ffffff', { map: TEX_MADERA_P, roughness: 0.55 })); sueloP.rotation.x = -Math.PI / 2; sueloP.position.y = 0.001; g.add(sueloP);
  scene.add(g);
}
pasillo(puntoCara(SALAS[0], 180), puntoCara(SALAS[1], 0));
pasillo(puntoCara(SALAS[1], 90), puntoCara(SALAS[2], 270));
pasillo(puntoCara(SALAS[2], 180), puntoCara(SALAS[3], 0));
pasillo(puntoCara(SALAS[3], 180), puntoCara(SALAS[4], 0));
/* la entrada (pared sur del vestíbulo, por detrás de la cámara) queda cerrada; la salida final es una luz blanca */
{
  const s = SALAS[4], p = puntoCara(s, 180, 0, -0.05);
  const luz = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.2, PH + 0.2), brillo('#ffffff')); luz.position.set(p.x, PH / 2, p.z - 0.05); scene.add(luz);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(PW * 3.4, PH * 2), new THREE.MeshBasicMaterial({
    map: tex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.5, 'rgba(255,250,240,.3)'); r.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }),
    transparent: true, depthWrite: false, toneMapped: false,
  })); halo.position.set(p.x, PH / 2, p.z + 0.5); scene.add(halo);
  const t = tex(1300, 200, (g, w, h) => { g.fillStyle = '#f4efe6'; rr(g, 0, 0, w, h, 10); g.fill(); g.strokeStyle = '#b28c55'; g.lineWidth = 6; rr(g, 12, 12, w - 24, h - 24, 6); g.stroke(); g.fillStyle = '#2a241d'; g.font = `700 84px ${FD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(es('Galería de proyectos', 'Project gallery'), w / 2, h / 2 + 4); });
  const c = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.55), mat('#ffffff', { map: t })); c.position.set(p.x, PH + 0.6, p.z + 0.08); scene.add(c);
}

/* ---------- vestíbulo: moneda dorada con el monograma y estandartes ---------- */
const moneda = new THREE.Group();
{
  const s = SALAS[0];
  const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.0, 48), mat('#f7f1e6', { roughness: 0.35 })); col1.position.set(0, 0.5, 0); scene.add(col1);
  const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 48), LATON()); aro.position.y = 1.03; scene.add(aro);
  const cara1 = tex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.4, h * 0.35, 20, w / 2, h / 2, w / 2); gr.addColorStop(0, '#ffe9ad'); gr.addColorStop(0.6, '#d9a54c'); gr.addColorStop(1, '#a06d22');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
    g.strokeStyle = 'rgba(90,55,10,.5)'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 30, 0, 7); g.stroke();
    g.fillStyle = '#5a3a0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 230px ${FD}`; g.fillText('PC', w / 2, h / 2 + 8);
  });
  cara1.center.set(0.5, 0.5); cara1.rotation = Math.PI / 2;
  const cm = new THREE.MeshStandardMaterial({ map: cara1, metalness: 0.9, roughness: 0.28 });
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 64), [mat('#c08f3c', { metalness: 1, roughness: 0.3 }), cm, cm]);
  disco.rotation.x = Math.PI / 2; moneda.add(disco);
  moneda.position.set(0, 2.0, 0); scene.add(moneda);
  const foco = new THREE.SpotLight('#fff1d6', 40, 9, 0.5, 0.6, 1.2); foco.position.set(0, H - 0.2, 1.5); foco.target = moneda; scene.add(foco);
  // estandartes a los lados de la puerta
  [[150, ['Museo del', 'Museum of my']], [210, ['currículum', 'CV']]].forEach(([a, txt], k) => {
    const t = tex(300, 900, (g, w, h) => {
      g.fillStyle = '#5c4b3b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w / 2, h - 90); g.lineTo(0, h); g.fill(); ruido(g, w, h, 3000, 0.08, 2); g.strokeStyle = '#b28c55'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 150);
      g.fillStyle = '#efe6d6'; g.textAlign = 'center'; g.save(); g.translate(w / 2, h / 2 - 40); g.rotate(-Math.PI / 2);
      g.font = `800 104px ${FD}`; g.fillText(k === 0 ? es(txt[0], txt[1]) : es(txt[0], txt[1]), 0, 36); g.restore();
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.0), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, side: THREE.DoubleSide }));
    m.position.copy(puntoCara(s, a, 3.2, 0.1)); m.rotation.y = rad(a) + Math.PI; scene.add(m);
  });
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

/* ================================================================ vitrinas */
// parada → sala y cara de la pared donde está su vitrina
const PARADAS = [
  { sala: 0 },
  { sala: 1, a: 270, premio: 'smr', placa: ['Técnico en Sistemas y Redes', 'Systems & Networks Technician', '2023 – 2025'] },
  { sala: 1, a: 180, premio: 'dam', placa: ['Desarrollo de Apps Multiplataforma', 'Cross-Platform App Development', '2025 – 2027'] },
  { sala: 2, a: 135, premio: 'atenas', placa: ['CrowdPolicy · Atenas', 'CrowdPolicy · Athens', ['Desarrollo web · 160 h', 'Web development · 160 h']] },
  { sala: 2, a: 90, premio: 'turia', placa: ['RS Turia · Recambios', 'RS Turia · Car parts', ['Técnico TIC · 220 h', 'IT technician · 220 h']] },
  { sala: 2, a: 45, premio: 'equipo', placa: ['McDonald’s A7 · Entrenador', 'McDonald’s A7 · Trainer', '2025 – hoy'] },
  { sala: 3, a: 240, premio: 'idiomas', placa: ['Inglés B2 · Cambridge', 'English B2 · Cambridge', 'ES · VA · EN · FR'] },
  { sala: 3, a: 120, premio: 'ccna', placa: ['CCNA 1 · Cisco', 'CCNA 1 · Cisco', 'Networking Academy'] },
  { sala: 4, a: 90, premio: 'skills', placa: ['Java · Kotlin · SQL · C', 'Java · Kotlin · SQL · C', 'Git · Linux · WordPress'] },
  { sala: 4 },
];
const N = PARADAS.length;
const giran = [], animados = [], conos = [];
const TEX_SOMBRA = tex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 10, 64, 64, 64); r.addColorStop(0, 'rgba(40,28,15,.42)'); r.addColorStop(1, 'rgba(40,28,15,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
function vitrina(p) {
  const s = SALAS[p.sala], g = new THREE.Group();
  // panel en arco, claro sobre la pared de color, con luz cálida arriba
  const luzFondo = tex(256, 512, (c, w, h) => {
    c.fillStyle = '#ddd5c8'; c.fillRect(0, 0, w, h); manchas(c, w, h, 30, 0.04); ruido(c, w, h, 3000, 0.05, 1.5);
    const r = c.createRadialGradient(w / 2, h * 0.3, 10, w / 2, h * 0.3, h * 0.65); r.addColorStop(0, 'rgba(255,240,215,.45)'); r.addColorStop(1, 'rgba(255,240,215,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h);
  });
  const fondo = new THREE.Mesh(new THREE.ShapeGeometry(forma(2.7, 4.0), 24), mat('#ffffff', { map: luzFondo, roughness: 0.9 }));
  const uv = fondo.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 1.35) / 2.7, uv.getY(i) / 4.0);
  fondo.position.z = 0.02; g.add(fondo);
  const marco = forma(2.95, 4.15); marco.holes.push(forma(2.7, 4.0));
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(marco, { depth: 0.1, bevelEnabled: false, curveSegments: 24 }), mat('#8f7a5e', { metalness: 0.55, roughness: 0.5 })));
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 1.0), mat('#e6e0d6', { roughness: 0.55, bumpMap: TEX_RELIEVE, bumpScale: 0.25 })); base.position.set(0, 0.525, 0.95); g.add(base);
  const zocalo = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 1.12), mat('#e6d8bf')); zocalo.position.set(0, 0.05, 0.95); g.add(zocalo);
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 1.1), mat('#e6d8bf', { roughness: 0.4 })); tapa.position.set(0, 1.085, 0.95); g.add(tapa);
  const tp = tex(800, 260, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f3d38c'); gr.addColorStop(0.5, '#d6a24a'); gr.addColorStop(1, '#b9822f');
    c.fillStyle = gr; rr(c, 0, 0, w, h, 18); c.fill(); c.strokeStyle = 'rgba(80,50,10,.45)'; c.lineWidth = 4; rr(c, 14, 14, w - 28, h - 28, 12); c.stroke();
    c.fillStyle = '#3b2608'; c.textAlign = 'center'; c.font = `800 62px ${FD}`; centrado(c, es(p.placa[0], p.placa[1]), w / 2, 118, w - 70);
    c.font = `600 40px ${FB}`; c.fillText(Array.isArray(p.placa[2]) ? es(p.placa[2][0], p.placa[2][1]) : p.placa[2].replace('hoy', es('hoy', 'now')), w / 2, 196);
  });
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.34), mat('#ffffff', { map: tp, metalness: 0.6, roughness: 0.35 })); placa.position.set(0, 0.66, 1.452); g.add(placa);
  const vit = new THREE.Group(); vit.position.set(0, 1.12, 0.95);
  const cristal = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.02, 0.86), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, roughness: 0.04, envMapIntensity: 2.2, depthWrite: false }));
  cristal.position.y = 0.51; vit.add(cristal);
  const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.12, 1.02, 0.86)), new THREE.LineBasicMaterial({ color: '#b98a3e' })); aristas.position.y = 0.51; vit.add(aristas);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.04, 0.9), LATON()); cap.position.y = 1.04; vit.add(cap);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.0), new THREE.MeshBasicMaterial({ map: TEX_SOMBRA, transparent: true, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.set(0, 0.006, 0.95); g.add(sombra);
  g.add(vit);
  const cono = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.0, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1d6', transparent: true, opacity: 0.03, depthWrite: false, side: THREE.DoubleSide }));
  cono.position.set(0, 2.65, 0.95); g.add(cono); conos.push(cono.material);
  const plato = new THREE.Group(); plato.position.set(0, 1.12, 0.95);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.04, 40), LATON()); disco.position.y = 0.02; plato.add(disco);
  const premio = new THREE.Group(); premio.position.y = 0.04; plato.add(premio);
  PREMIOS[p.premio](premio, p);
  g.add(plato); giran.push(premio);
  g.position.copy(puntoCara(s, p.a, 0, 0.02)); g.rotation.y = rad(p.a) + Math.PI;
  scene.add(g);
}
PARADAS.forEach((p) => { if (p.premio) vitrina(p); else conos.push(null); });

/* ================================================================ recorrido de la cámara */
const ALTO = 1.66;
function pose(i) {
  const p = PARADAS[i], s = SALAS[p.sala];
  if (i === 0) return { pos: new THREE.Vector3(0, 1.72, 4.6), mira: new THREE.Vector3(0, 2.15, -4) };
  if (i === N - 1) return { pos: new THREE.Vector3(s.centro[0], 1.75, s.centro[1] - 1.2), mira: puntoCara(s, 180, 1.9) };
  return { pos: puntoCara(s, p.a, ALTO, 5.3), mira: puntoCara(s, p.a, 1.5, 0.75) };
}
const POSES = PARADAS.map((_, i) => pose(i));
const centro = (k, dz = 0, dx = 0) => new THREE.Vector3(SALAS[k].centro[0] + dx, ALTO, SALAS[k].centro[1] + dz);
const puerta = (k, a) => puntoCara(SALAS[k], a, ALTO);
// puntos de paso entre parada y parada (por las puertas); vacío = misma sala
const PASO = [
  [centro(0, -1.5), puerta(0, 180), puerta(1, 0), centro(1, 1.5)],
  [],
  [centro(1, 0, 1.5), puerta(1, 90), puerta(2, 270), centro(2, 0, -2)],
  [], [],
  [centro(2, -1), puerta(2, 180), puerta(3, 0), centro(3, 1.5)],
  [],
  [centro(3, -1), puerta(3, 180), puerta(4, 0), centro(4, 2)],
  [],
];
const CURVAS = PASO.map((wp, i) => (wp.length ? new THREE.CatmullRomCurve3([POSES[i].pos, ...wp, POSES[i + 1].pos], false, 'centripetal', 0.5) : null));
const suaviza = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function estado(sv) {
  const k = Math.min(N - 1, Math.max(0, sv));
  const i = Math.min(N - 2, Math.floor(k)), f = k - i;
  const u = suaviza(0.28, 0.86, f);
  const A = POSES[i], B = POSES[i + 1], curva = CURVAS[i];
  if (!curva) return { pos: A.pos.clone().lerp(B.pos, u), m: A.mira.clone().lerp(B.mira, u) };
  const pos = curva.getPoint(u);
  const delante = curva.getPoint(Math.min(1, u + 0.07)).setY(1.75);
  if (u > 0.93) delante.copy(B.mira);
  const m = A.mira.clone().lerp(delante, suaviza(0, 0.22, u)).lerp(B.mira, suaviza(0.72, 0.98, u));
  return { pos, m };
}

/* ================================================================ fichas e índice */
let activo = -1;
function marcar(sv) {
  const i = Math.min(N - 1, Math.max(0, Math.round(sv)));
  if (i === activo) return;
  activo = i;
  fichas.forEach((f, k) => { f.classList.toggle('activo', k === i); f.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
  indice.forEach((a) => { const d = +a.dataset.irParada, h = a.dataset.hasta ? +a.dataset.hasta : d; a.toggleAttribute('aria-current', i >= d && i <= h); });
}
function yParada(k) { return sec.offsetTop + (sec.offsetHeight - innerHeight) * (k / (N - 1)); }
indice.forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault(); const y = yParada(+a.dataset.irParada);
  if (window.__suave) window.__suave.to(y); else scrollTo({ top: y, behavior: 'smooth' });
}));

/* ================================================================ bucle */
let visible = false, ancho = 0, alto = 0, previo = performance.now();
function medir() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  if (w === ancho && h === alto) return;
  ancho = w; alto = h; renderer.setSize(w, h, false);
  cam.aspect = w / h;
  const movil = w < 900;
  cam.fov = movil ? 68 : 52;
  if (movil) cam.setViewOffset(w, h, 0, h * 0.22, w, h); else cam.setViewOffset(w, h, w * 0.09, 0, w, h);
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
  posCam.lerp(st.pos, k(7)); mira.lerp(st.m, k(6));
  const t = reloj.getElapsedTime();
  cam.position.set(posCam.x, posCam.y + Math.sin(t * 1.1) * 0.01, posCam.z);
  cam.lookAt(mira);
  moneda.rotation.y = t * 0.6;
  giran.forEach((g, j) => { g.rotation.y = Math.sin(t * 0.45 + j) * 0.45; });
  giraMotas.forEach((m, j) => { m.rotation.y = t * 0.02 * (j % 2 ? 1 : -1); m.position.y = Math.sin(t * 0.3 + j) * 0.05; });
  animados.forEach((fn) => fn(t));
  const cerca = Math.round(s);
  conos.forEach((c, j) => { if (c) c.opacity += ((j === cerca && Math.abs(s - cerca) < 0.2 ? 0.1 : 0.03) - c.opacity) * k(4); });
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
