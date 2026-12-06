/* TAM Rent — intro animata della home.
   Il marchio si dipinge a pennello, poi T.A.M., RENT e il motto Terra · Aria · Mare;
   infine il sipario sale e scopre il sito. Una volta per sessione (?intro per rivederla),
   mai con "riduci movimento". Tocco, clic o tasto la saltano. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('intro')) return;
  try { sessionStorage.setItem('tam-intro', '1'); } catch (e) { /* navigazione privata */ }

  const el = document.createElement('div');
  el.className = 'tam-intro';
  const lettere = 'T.A.M.'.split('').map((c, i) => `<i style="--d:${i}">${c}</i>`).join('');
  el.innerHTML = `<div class="ti-in" aria-hidden="true">
      <div class="ti-mark">${window.LF && LF.markSVG ? LF.markSVG() : ''}</div>
      <div class="ti-name"><span class="ti-tam">${lettere}</span><span class="ti-rent">Rent</span></div>
      <div class="ti-tag"><b><u>T</u>erra</b><s>·</s><b><u>A</u>ria</b><s>·</s><b><u>M</u>are</b></div>
      <div class="ti-line"></div>
    </div>
    <button class="ti-skip" type="button">Salta</button>`;
  document.body.appendChild(el);
  root.classList.add('intro-ready');

  // Le due frecce si scoprono da sinistra a destra, come una pennellata
  const svg = el.querySelector('svg');
  const tratti = [];
  if (svg) {
    const NS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(NS, 'defs');
    svg.prepend(defs);
    // freccia chiara prima, poi quella rossa: [inizio, durata] in ms
    const tempi = { 'lm-n': [300, 700], rossa: [560, 720] };
    svg.querySelectorAll('path').forEach((p, i) => {
      const id = `ti-clip-${i}`;
      const cp = document.createElementNS(NS, 'clipPath');
      cp.id = id;
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', '0'); r.setAttribute('y', '-2'); r.setAttribute('height', '66'); r.setAttribute('width', '0');
      cp.appendChild(r); defs.appendChild(cp);
      p.setAttribute('clip-path', `url(#${id})`);
      const [t0, dur] = tempi[p.classList.contains('lm-n') ? 'lm-n' : 'rossa'];
      tratti.push({ r, t0, dur });
    });
  }
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const start = performance.now();
  let raf;
  const dipingi = (now) => {
    const t = now - start;
    let finito = true;
    tratti.forEach(({ r, t0, dur }) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dur));
      if (k < 1) finito = false;
      r.setAttribute('width', (easeOut(k) * 90).toFixed(2));
    });
    if (!finito) raf = requestAnimationFrame(dipingi);
  };
  raf = requestAnimationFrame(dipingi);

  let chiuso = false;
  const chiudi = () => {
    if (chiuso) return;
    chiuso = true;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    tratti.forEach(({ r }) => r.setAttribute('width', '90'));
    el.classList.add('out');
    const fine = () => { el.remove(); root.classList.remove('intro', 'intro-ready'); };
    el.addEventListener('transitionend', (e) => { if (e.target === el) fine(); });
    setTimeout(fine, 1100);
  };
  const timer = setTimeout(chiudi, 3600);
  el.addEventListener('click', chiudi);
  addEventListener('keydown', chiudi, { once: true });
})();
