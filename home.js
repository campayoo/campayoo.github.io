// Portada: la galería blanca de proyectos se recorre en horizontal mientras bajas
(() => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gal = document.querySelector('.galeria'), pista = gal && gal.querySelector('.galeria-pista');
  if (!gal || !pista) return;
  if (calm) { gal.classList.add('estatica'); return; }
  let actual = 0, meta = 0, corriendo = false;
  const recorrido = () => Math.max(0, pista.scrollWidth - innerWidth);
  function medir() {
    const r = gal.getBoundingClientRect(), total = gal.offsetHeight - innerHeight;
    const p = Math.max(0, Math.min(1, -r.top / total));
    meta = p * recorrido();
    if (!corriendo) { corriendo = true; requestAnimationFrame(paso); }
  }
  function paso() {
    actual += (meta - actual) * 0.1;
    if (Math.abs(meta - actual) < 0.3) { actual = meta; corriendo = false; }
    pista.style.transform = `translate3d(${-actual}px,0,0)`;
    if (corriendo) requestAnimationFrame(paso);
  }
  addEventListener('scroll', medir, { passive: true });
  addEventListener('resize', medir);
  medir();
})();
