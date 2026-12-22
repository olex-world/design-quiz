// Фон сторінки «Фан Фактс»: напівпрозорі градієнтні стрічки, що повільно літають під картками,
// обертаються, плавно змінюють форму, а їхній градієнт іде по колу кольорів.
// Лише SVG + кілька рядків JS: жодних картинок чи бібліотек, ~3 КБ.
// Якщо в системі вимкнено анімацію — стрічки стоять на місці. Коли вкладка прихована — пауза.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const N = innerWidth < 600 ? 7 : 12;
  const SAMPLES = 7; // точок уздовж кожного краю стрічки
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Насиченість і світлота підібрані так, щоб на будь-якому відтінку сірий текст на фоні мав контраст ≥ 4,5:1
  const hsl = (h) => `hsl(${((h % 360) + 360) % 360.0} 85% 58%)`;
  const rnd = (a, b) => a + Math.random() * (b - a);

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'facts-bg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  const defs = document.createElementNS(NS, 'defs'); svg.appendChild(defs);
  let W = innerWidth, H = innerHeight;
  const bars = [];
  for (let i = 0; i < N; i++) {
    const g = document.createElementNS(NS, 'linearGradient');
    g.id = 'fbg' + i;
    const stops = [0, 0.5, 1].map((o) => { const s = document.createElementNS(NS, 'stop'); s.setAttribute('offset', o); g.appendChild(s); return s; });
    stops[0].setAttribute('stop-opacity', '0'); // хвіст стрічки розчиняється
    defs.appendChild(g);
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('fill', 'url(#fbg' + i + ')');
    svg.appendChild(p);
    const ang = rnd(0, Math.PI * 2), sp = rnd(12, 34);
    const len = rnd(180, 420), th = rnd(10, 26);
    // gradientUnits=userSpaceOnUse: градієнт іде вздовж стрічки, навіть коли вона вигинається
    g.setAttribute('gradientUnits', 'userSpaceOnUse');
    g.setAttribute('x1', -len / 2); g.setAttribute('x2', len / 2); g.setAttribute('y1', 0); g.setAttribute('y2', 0);
    bars.push({
      p, stops, len, th,
      x: rnd(0, W), y: rnd(0, H), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      a: rnd(0, 360), va: rnd(-6, 6),
      hue: rnd(0, 360), vh: rnd(8, 18) * (Math.random() < 0.5 ? -1 : 1), // градусів кольорового кола за секунду
      ph: rnd(0, 6.28), wv: rnd(0.35, 0.8), amp: rnd(0.08, 0.2), // хвиля вигину
      tp: rnd(0, 6.28), tv: rnd(0.4, 0.9) // «дихання» товщини
    });
  }

  // Замкнений контур через точки з плавними кривими (Catmull-Rom → кубічні Безьє)
  function smooth(pts) {
    const n = pts.length; let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + 'Z';
  }

  function draw(b, t) {
    const top = [], bot = [], L = b.len, A = b.amp * L;
    for (let i = 0; i < SAMPLES; i++) {
      const u = i / (SAMPLES - 1), x = (u - 0.5) * L;
      const cy = A * Math.sin(u * Math.PI * 1.6 + b.ph + t * b.wv);       // вигин центральної лінії
      const taper = Math.sin(Math.PI * (0.06 + u * 0.88));                  // кінці тонші
      const half = (b.th / 2) * taper * (1 + 0.45 * Math.sin(u * 5 + b.tp + t * b.tv));
      top.push([x, cy - half]); bot.unshift([x, cy + half]);
    }
    b.p.setAttribute('d', smooth(top.concat(bot)));
    b.p.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.a.toFixed(1)})`);
    b.stops[0].setAttribute('stop-color', hsl(b.hue));
    b.stops[1].setAttribute('stop-color', hsl(b.hue));
    b.stops[2].setAttribute('stop-color', hsl(b.hue + 70));
  }

  bars.forEach((b) => draw(b, 0));
  document.body.prepend(svg);
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; });
  if (reduce) return;

  let last = 0, raf = 0, T = 0;
  const tick = (now) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; T += dt;
    for (const b of bars) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.hue += b.vh * dt;
      const m = b.len / 2;
      if (b.x < -m) b.x = W + m; else if (b.x > W + m) b.x = -m;
      if (b.y < -m) b.y = H + m; else if (b.y > H + m) b.y = -m;
      draw(b, T);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
  });
})();
