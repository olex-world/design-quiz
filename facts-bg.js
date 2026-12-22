// Фон сторінки «Фан Фактс»: напівпрозорі SVG-стрічки (ріббони), що літають під картками,
// обертаються, вигинаються хвилею і перекручуються навколо своєї осі — видно то лицьовий, то зворотний бік.
// Градієнт повільно йде по колу кольорів. Лише вектор + невеликий скрипт, без картинок і бібліотек.
// Якщо в системі вимкнено анімацію — стрічки стоять на місці. Коли вкладка прихована — пауза.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const N = innerWidth < 600 ? 6 : 10;
  const S = 28; // точок уздовж стрічки
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Насиченість і світлота підібрані так, щоб на будь-якому відтінку сірий текст на фоні мав контраст ≥ 4,5:1
  const hsl = (h) => `hsl(${(((h % 360) + 360) % 360).toFixed(0)} 85% 58%)`;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'facts-bg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  const defs = document.createElementNS(NS, 'defs'); svg.appendChild(defs);
  let W = innerWidth, H = innerHeight;

  function grad(id, len) {
    const g = document.createElementNS(NS, 'linearGradient');
    g.id = id; g.setAttribute('gradientUnits', 'userSpaceOnUse');
    g.setAttribute('x1', -len / 2); g.setAttribute('x2', len / 2); g.setAttribute('y1', 0); g.setAttribute('y2', 0);
    const stops = [0, 0.15, 0.85, 1].map((o) => { const s = document.createElementNS(NS, 'stop'); s.setAttribute('offset', o); g.appendChild(s); return s; });
    stops[0].setAttribute('stop-opacity', '0'); stops[3].setAttribute('stop-opacity', '0'); // кінці розчиняються
    defs.appendChild(g);
    return stops;
  }

  const bars = [];
  for (let i = 0; i < N; i++) {
    const len = rnd(220, 480), th = rnd(16, 34);
    const grp = document.createElementNS(NS, 'g');
    const back = document.createElementNS(NS, 'path'), front = document.createElementNS(NS, 'path');
    back.setAttribute('fill', `url(#fbgb${i})`); front.setAttribute('fill', `url(#fbgf${i})`);
    grp.append(back, front); svg.appendChild(grp);
    const ang = rnd(0, TAU), sp = rnd(12, 32);
    bars.push({
      grp, back, front, len, th,
      sf: grad('fbgf' + i, len), sb: grad('fbgb' + i, len),
      x: rnd(0, W), y: rnd(0, H), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      a: rnd(0, 360), va: rnd(-8, 8),                                      // обертання, град/с
      hue: rnd(0, 360), vh: rnd(8, 18) * (Math.random() < 0.5 ? -1 : 1),  // рух по колу кольорів, град/с
      ph: rnd(0, TAU), wv: rnd(0.3, 0.7), amp: rnd(0.06, 0.16),            // хвиля вигину
      turns: rnd(0.6, 1.6), tw: rnd(0.5, 1.1) * (Math.random() < 0.5 ? -1 : 1), tph: rnd(0, TAU) // перекручування
    });
  }

  const f = (n) => n.toFixed(1);
  function draw(b, t) {
    const L = b.len, A = b.amp * L;
    const P = [];
    for (let i = 0; i < S; i++) {
      const u = i / (S - 1), x = (u - 0.5) * L;
      const k = u * Math.PI * 1.6 + b.ph + t * b.wv;
      const y = A * Math.sin(k);
      const dy = A * Math.cos(k) * Math.PI * 1.6 / L;                         // нахил центральної лінії
      const nl = Math.hypot(1, dy), nx = -dy / nl, ny = 1 / nl;               // нормаль
      const taper = Math.min(1, Math.sin(Math.PI * u) * 2.2);
      const w = (b.th / 2) * taper * Math.cos(u * TAU * b.turns + b.tph + t * b.tw); // знак = який бік видно
      P.push([x, y, nx, ny, w]);
    }
    let dF = '', dB = '';
    let seg = [P[0]];
    const flush = () => {
      if (seg.length < 2) return;
      const s = seg.reduce((m, p) => m + p[4], 0) >= 0;
      let d = '';
      seg.forEach((p, j) => { d += (j ? 'L' : 'M') + f(p[0] + p[2] * p[4]) + ' ' + f(p[1] + p[3] * p[4]); });
      for (let j = seg.length - 1; j >= 0; j--) { const p = seg[j]; d += 'L' + f(p[0] - p[2] * p[4]) + ' ' + f(p[1] - p[3] * p[4]); }
      d += 'Z';
      if (s) dF += d; else dB += d;
    };
    for (let i = 1; i < S; i++) {
      const p0 = P[i - 1], p1 = P[i];
      if ((p0[4] < 0) !== (p1[4] < 0)) {                                     // перекрут: ширина проходить через нуль
        const r = p0[4] / (p0[4] - p1[4]);
        const z = p0.map((v, j) => v + (p1[j] - v) * r); z[4] = 0;
        seg.push(z); flush(); seg = [z];
      }
      seg.push(p1);
    }
    flush();
    b.front.setAttribute('d', dF); b.back.setAttribute('d', dB);
    b.grp.setAttribute('transform', `translate(${f(b.x)} ${f(b.y)}) rotate(${f(b.a)})`);
    // лицьовий бік — градієнт h → h+70, зворотний — зсунутий по колу кольорів, щоб перекрут читався
    b.sf[0].setAttribute('stop-color', hsl(b.hue)); b.sf[1].setAttribute('stop-color', hsl(b.hue));
    b.sf[2].setAttribute('stop-color', hsl(b.hue + 70)); b.sf[3].setAttribute('stop-color', hsl(b.hue + 70));
    b.sb[0].setAttribute('stop-color', hsl(b.hue + 150)); b.sb[1].setAttribute('stop-color', hsl(b.hue + 150));
    b.sb[2].setAttribute('stop-color', hsl(b.hue + 220)); b.sb[3].setAttribute('stop-color', hsl(b.hue + 220));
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
