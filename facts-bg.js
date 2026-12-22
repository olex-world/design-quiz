// Фон сторінки «Фан Фактс»: напівпрозорі градієнтні смужки, що повільно літають під картками.
// Вектор (SVG), без зовнішніх бібліотек. Якщо в системі вимкнено анімацію — смужки стоять на місці.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const PAIRS = [['#E79263', '#D22718'], ['#7C5CFF', '#3BB2F6'], ['#22C55E', '#A3E635'], ['#F472B6', '#FB923C'], ['#FACC15', '#F97316'], ['#06B6D4', '#6366F1']];
  const N = innerWidth < 600 ? 7 : 12;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'facts-bg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  const defs = document.createElementNS(NS, 'defs'); svg.appendChild(defs);
  PAIRS.forEach((p, i) => {
    const g = document.createElementNS(NS, 'linearGradient');
    g.id = 'fbg' + i; g.setAttribute('x1', '0'); g.setAttribute('x2', '1'); g.setAttribute('y1', '0'); g.setAttribute('y2', '0');
    [[0, p[0], 0], [0.5, p[0], 1], [1, p[1], 1]].forEach(([o, c]) => { const s = document.createElementNS(NS, 'stop'); s.setAttribute('offset', o); s.setAttribute('stop-color', c); g.appendChild(s); });
    g.firstChild.setAttribute('stop-opacity', '0'); // хвіст смужки розчиняється
    defs.appendChild(g);
  });
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W = innerWidth, H = innerHeight;
  const bars = [];
  for (let i = 0; i < N; i++) {
    const r = document.createElementNS(NS, 'rect');
    const len = rnd(160, 420), th = rnd(10, 26);
    r.setAttribute('width', len); r.setAttribute('height', th); r.setAttribute('rx', th / 2);
    r.setAttribute('x', -len / 2); r.setAttribute('y', -th / 2);
    r.setAttribute('fill', 'url(#fbg' + (i % PAIRS.length) + ')');
    svg.appendChild(r);
    const ang = rnd(0, Math.PI * 2), sp = rnd(12, 34); // пікселів за секунду
    bars.push({ r, len, x: rnd(0, W), y: rnd(0, H), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, a: rnd(0, 360), va: rnd(-6, 6) });
  }
  const place = (b) => b.r.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.a.toFixed(1)})`);
  bars.forEach(place);
  document.body.prepend(svg);
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; });
  if (reduce) return;
  let last = 0, raf = 0;
  const tick = (t) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    for (const b of bars) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      const m = b.len / 2;
      if (b.x < -m) b.x = W + m; else if (b.x > W + m) b.x = -m;
      if (b.y < -m) b.y = H + m; else if (b.y > H + m) b.y = -m;
      place(b);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = 0; raf = requestAnimationFrame(tick); } });
})();
