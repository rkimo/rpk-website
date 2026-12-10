/* Curio case study: the Solution visual (built from solution-beats.html, where it was made).
   One drawing in six beats; a single outline carries through: the phone (fed by your apps) becomes
   the dial's ring, the ring stays for the cold-start beat, then becomes a block in the locked chain, then the Human / AI toggle,
   then Curio's node at the start of the arcs to what exists today and what doesn't exist yet.
   SolutionViz(container) draws into the container and returns draw(ts): ts runs 0..6 across the beats. */
window.SolutionViz = function (container) {
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const S = (w = 1.4) => `fill:none;stroke:var(--ink);stroke-width:${w}`;
  const G = 'fill:none;stroke:var(--soft);stroke-width:1.6';
  const ACC = 'var(--accent)';
  const glow = (x, y, r, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--ink);opacity:${o}"/>`; // the accent: a plain black dot
  const mono = (x, y, t, anchor = 'middle', fill = 'var(--grey)') => `<text x="${x}" y="${y}" text-anchor="${anchor}" style="font:500 9px var(--sans);letter-spacing:.08em;text-transform:uppercase;fill:${fill}">${t}</text>`;
  const PH = { w: 150, h: 316 };
  const ICON = {
    wave: (x, y) => `<path d="M${x - 9} ${y}h3M${x - 4} ${y - 7}v14M${x} ${y - 4}v7M${x + 4} ${y - 7}v10M${x + 8} ${y - 2}v4" style="${S(1.3)}"/>`,
    vinyl: (x, y) => `<circle cx="${x}" cy="${y}" r="9" style="${S(1.3)}"/><circle cx="${x}" cy="${y}" r="2.4" style="${S(1.2)}"/>`,
    book: (x, y) => `<rect x="${x - 7}" y="${y - 9}" width="14" height="18" rx="2" style="${S(1.3)}"/>`,
    article: (x, y) => `<rect x="${x - 7}" y="${y - 9}" width="14" height="18" rx="1.5" style="${S(1.2)}"/><path d="M${x - 4} ${y - 4}h8M${x - 4} ${y}h8M${x - 4} ${y + 4}h5" style="${S(1)}"/>`,
    play: (x, y) => `<rect x="${x - 9}" y="${y - 7.5}" width="18" height="15" rx="2.5" style="${S(1.3)}"/><path d="M${x - 2.5} ${y - 4}l6 4l-6 4z" style="${S(1.2)}"/>`,
  };
  const lines = (x, y, w1, w2) => `<path d="M${x} ${y - 3.5}h${w1}" style="${S(1.3)}"/><path d="M${x} ${y + 5}h${w2}" style="${G}"/>`;
  const P = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;

  /* ---- One drawing. A single outline carries through the beats and changes shape between them:
     the phone becomes the dial's ring, the ring becomes one block of the chain, that block becomes the toggle,
     and the toggle shrinks into the Curio dot of the diagram. Each beat's other pieces fade in once the shape has arrived. ---- */
  const SHAPES = [
    { cx: 330, cy: 200, w: 150, h: 316, rx: 30, fill: 0 },   // the phone (to the right, its sources on the left)
    { cx: 250, cy: 196, w: 236, h: 236, rx: 118, fill: 0 },  // the dial's ring
    { cx: 250, cy: 196, w: 236, h: 236, rx: 118, fill: 0 },  // the same ring: new titles come in around it
    { cx: 250, cy: 209, w: 58, h: 58, rx: 6, fill: 0 },      // the middle block of the chain
    { cx: 250, cy: 200, w: 176, h: 58, rx: 29, fill: 0 },    // the toggle
    { cx: 6, cy: 340, w: 14, h: 14, rx: 7, fill: 1 },       // Curio's node, at the start of the line
  ];
  const DIAG = { x: -30, s: 560 / 660, y: (400 - 420 * 560 / 660) / 2 }; // where the diagram sits in this drawing

  /* ---- 1: your apps on the left, in the diagram's style (a dot and a name each, thin grey lines), feed into the phone;
     the lines draw in, titles travel along them, and the feed fills and scrolls ---- */
  const KINDS = ['play', 'wave', 'vinyl', 'book', 'article'], W1 = [46, 78, 62, 48, 72, 58, 80, 54, 68, 50, 76, 60, 44, 70];
  const SOURCES = [['Netflix', 'play', 80], ['Spotify', 'vinyl', 140], ['Apple Podcasts', 'wave', 200], ['Kindle', 'book', 260], ['Substack', 'article', 320]];
  // the phone starts alone in the centre, then moves right as your apps fade in on its left
  const phoneCx = (u) => lerp(250, 330, smooth(0.02, 0.3, u));
  function beat1(u) {
    const cx = phoneCx(u), cy = 200, x0 = cx - PH.w / 2, y0 = cy - PH.h / 2, scroll = 150 * smooth(0.35, 0.95, u), draw = smooth(0.02, 0.35, u);
    let rows = '';
    for (let j = 0; j < 14; j++) { const y = y0 + 52 + j * 37 - scroll, a = smooth(0.2 + j * 0.03, 0.3 + j * 0.03, u); if (y < y0 + 20 || y > y0 + PH.h - 14) continue;
      rows += `<g style="opacity:${a.toFixed(2)}">${ICON[KINDS[j % 5]](x0 + 30, y)}${lines(x0 + 52, y, W1[j], W1[j] * 0.55)}</g>`; }
    // each source: a small icon, its name, a dot, and a curve into the left edge of the phone
    const ex = x0 - 4, ey = (k) => cy - 48 + k * 24, dx = 148;
    const bez = (k, t) => { const p0 = [dx, SOURCES[k][2]], p3 = [ex, ey(k)], p1 = [dx + 50, p0[1]], p2 = [ex - 50, p3[1]], m = 1 - t;
      return [0, 1].map((c) => m * m * m * p0[c] + 3 * m * m * t * p1[c] + 3 * m * t * t * p2[c] + t * t * t * p3[c]); };
    let src = '';
    SOURCES.forEach(([name, icon, y], k) => {
      const d = `M${dx} ${y}C${dx + 50} ${y} ${ex - 50} ${ey(k)} ${ex} ${ey(k)}`;
      src += `<path d="${d}" pathLength="1" style="fill:none;stroke:var(--grey);stroke-width:1;stroke-dasharray:1 1;stroke-dashoffset:${(1 - draw).toFixed(3)}"/>`
        + `<circle cx="${dx}" cy="${y}" r="5" style="fill:var(--ink)"/>`
        + `<text x="48" y="${y + 4}" style="font:400 11.5px var(--sans);fill:var(--ink)">${name}</text>`
        + `<g transform="translate(30 ${y}) scale(.85)">${ICON[icon](0, 0)}</g>`;
      // titles travelling along the line into the feed, while it fills
      if (u > 0.3 && u < 0.97) for (const off of [0]) { const t = ((u - 0.3) * 1.6 + off + k * 0.23) % 1, [px, py] = bez(k, t);
        src += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.4" style="fill:var(--ink);opacity:${(smooth(0, 0.15, t) * (1 - smooth(0.85, 1, t)) * (1 - smooth(0.82, 0.92, u))).toFixed(2)}"/>`; }
    });
    return `<defs><clipPath id="scr"><rect x="${x0 + 4}" y="${y0 + 26}" width="${PH.w - 8}" height="${PH.h - 34}" rx="24"/></clipPath></defs>`
      + `<g style="opacity:${smooth(0.04, 0.3, u).toFixed(3)}">${src}</g>` + `<path d="M${cx - 20} ${y0 + 14}h40" style="${S(1.3)}"/><g clip-path="url(#scr)">${rows}</g>`;
  }

  /* ---- 2: around and inside the ring: the needle turns from Comfort towards Explore; the reach widens and titles inside it light up ---- */
  const TITLES = Array.from({ length: 26 }, (_, i) => { const a = i * 2.39996 + 0.3, d = 18 + ((i * 11) % 26) / 25 * 98; return { a, d }; });
  function beat2(u) {
    const cx = 250, cy = 196, R = 118, v = lerp(0.08, 0.82, smooth(0.05, 0.9, u));
    let t = '';
    for (let i = 0; i <= 48; i++) { const a = Math.PI * (0.75 + i / 48 * 1.5), big = i % 8 === 0, mid = i % 4 === 0, r0 = R + 14, r1 = R + (big ? 34 : mid ? 28 : 22);
      t += `<path d="M${P(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)}L${P(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)}" style="fill:none;stroke:var(--ink);stroke-width:${big ? 1.4 : 0.8};opacity:${big ? 1 : 0.55}"/>`; }
    const reach = 22 + v * 92;
    const dots = TITLES.map(({ a, d }) => { const lit = 1 - smooth(reach - 4, reach + 2, d);
      return `<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${(2.4 + 1.2 * lit).toFixed(2)}" style="fill:${lit > 0.5 ? 'var(--ink)' : 'var(--soft)'}"/>`; }).join('');
    const na = Math.PI * (0.75 + v * 1.5), kx = cx + Math.cos(na) * (R - 4), ky = cy + Math.sin(na) * (R - 4);
    return t + dots + `<circle cx="${cx}" cy="${cy}" r="${reach.toFixed(1)}" style="fill:none;stroke:var(--grey);stroke-width:.9;stroke-dasharray:2 3"/>`
      + `<path d="M${cx} ${cy}L${P(kx, ky)}" style="${S(1.2)}"/><circle cx="${cx}" cy="${cy}" r="3.4" style="fill:var(--ink)"/>` + glow(kx.toFixed(1), ky.toFixed(1), 8)
      + mono(cx - R - 6, cy + R + 44, 'COMFORT', 'middle', v < 0.5 ? 'var(--ink)' : 'var(--grey)') + mono(cx + R + 6, cy + R + 44, 'EXPLORE', 'middle', v >= 0.5 ? 'var(--ink)' : 'var(--grey)');
  }

  /* ---- the dial also helps the algorithm: with the dial out at Explore, new titles appear outside the ring
     as open circles, lines link them in, and they fill orange as the system tries them ---- */
  const NEW = [[-2.35, 172], [-0.95, 176], [0.0, 186], [0.85, 170], [2.2, 176], [3.05, 184]];
  function beatCold(u) {
    const base = beat2(1); // the dial exactly as the last beat left it
    const cx = 250, cy = 196;
    let n = '';
    NEW.forEach(([a, r], i) => { const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, appear = smooth(0.02 + i * 0.05, 0.1 + i * 0.05, u),
      link = smooth(0.3 + i * 0.05, 0.42 + i * 0.05, u), fill = smooth(0.55 + i * 0.05, 0.62 + i * 0.05, u), ri = 40;
      const sx = cx + Math.cos(a) * ri, sy = cy + Math.sin(a) * ri, ex = lerp(sx, x - Math.cos(a) * 9, link), ey = lerp(sy, y - Math.sin(a) * 9, link);
      n += `<path d="M${P(sx, sy)}L${P(ex, ey)}" style="fill:none;stroke:var(--grey);stroke-width:.9;opacity:${link > 0 ? 0.8 : 0}"/>`
        + `<g style="opacity:${appear.toFixed(2)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" style="fill:var(--paper);stroke:var(--ink);stroke-width:1.1"/>`
        + `` + glow(x.toFixed(1), y.toFixed(1), 5.5, fill.toFixed(2)) + `</g>`; });
    return base + n;
  }

  /* ---- 3: the other blocks come in on either side of the middle one and link up; then the lock comes down ---- */
  function beat3(u) {
    const bw = 58, gap = 26, n = 5, x0 = 250 - (n * bw + (n - 1) * gap) / 2, y0 = 180, order = [2, 1, 3, 0, 4];
    let b = '';
    for (let i = 0; i < n; i++) { const x = x0 + i * (bw + gap), k = order.indexOf(i), a = i === 2 ? 1 : smooth(0.05 + k * 0.08, 0.14 + k * 0.08, u);
      if (i !== 2) b += `<rect x="${x}" y="${y0}" width="${bw}" height="${bw}" rx="6" style="fill:var(--paper);stroke:var(--ink);stroke-width:1;opacity:${(0.6 * a).toFixed(2)}"/>`;
      b += `<g style="opacity:${a.toFixed(2)}">` + [16, 26, 36].map((yy, j) => `<path d="M${x + 11} ${y0 + yy}h${[36, 28, 22][j]}" style="fill:none;stroke:var(--soft);stroke-width:1.2"/>`).join('') + '</g>';
      if (i < n - 1) { const kk = Math.max(order.indexOf(i), order.indexOf(i + 1)), l = smooth(0.1 + kk * 0.08, 0.18 + kk * 0.08, u);
        b += `<path d="M${x + bw} ${y0 + bw / 2}h${(gap * l).toFixed(1)}" style="${S(1)};opacity:.7"/>`; } }
    const drop = smooth(0.55, 0.8, u), lx = 250, ly = lerp(y0 - 90, y0 - 34, drop);
    b += `<g style="opacity:${smooth(0.5, 0.6, u).toFixed(2)}"><path d="M${lx - 9} ${ly}v-8a9 9 0 0 1 18 0v8" style="${S(1.2)}"/><rect x="${lx - 13}" y="${ly}" width="26" height="22" rx="3" style="fill:var(--paper);stroke:var(--ink);stroke-width:1.2"/></g>`;
    return b;
  }

  /* ---- 4: inside the toggle, the knob slides from Human to AI ---- */
  function beat4(u) {
    const tx = 250, ty = 200, tw = 176, th = 58, s = smooth(0.15, 0.7, u), kx = lerp(tx - tw / 2 + 29, tx + tw / 2 - 29, s);
    return mono(tx - tw / 2 + 29, ty - th / 2 - 14, 'HUMAN', 'middle', s < 0.5 ? 'var(--ink)' : 'var(--grey)') + mono(tx + tw / 2 - 29, ty - th / 2 - 14, 'AI', 'middle', s >= 0.5 ? 'var(--ink)' : 'var(--grey)')
      + `<circle cx="${kx.toFixed(1)}" cy="${ty}" r="21" style="${S(1.2)};fill:var(--paper)"/>` + glow(kx.toFixed(1), ty, 7);
  }

  /* ---- 5: grows with the times, as arcs along a line (her reference): the toggle shrinks into Curio's node at the start of the line;
     it sends three prongs to what exists today, then more nodes arrive for platforms that don't exist yet, linked in by
     more arcs. The line runs low and the arcs are full half-circles, so they have room. Each node is its own shape, slowly spinning. ---- */
  const BASE = 340, CUR = 6;
  const TODAY = [['MCP', 64, 'circle'], ['Mobile app', 126, 'circle'], ['Web', 186, 'circle']]; // today: close together, plain circles
  const FUTURE = [[254, 'diamond'], [314, 'star'], [374, 'square'], [434, 'plus'], [494, 'triangle']]; // next: spread out, each its own shape
  const ARCS_NEXT = [[CUR, 494], [CUR, 374], [186, 434], [254, 374], [126, 314], [374, 494]];
  const arc = (x1, x2) => { const r = (x2 - x1) / 2; return `M${x1} ${BASE}A${r} ${r} 0 0 1 ${x2} ${BASE}`; };
  const arcAt = (x1, x2, t) => { const r = (x2 - x1) / 2, a = Math.PI * (1 - t); return [x1 + r + Math.cos(a) * r, BASE - Math.sin(a) * r]; };
  // node shapes (star, square, triangle, diamond, circle, plus), centred on 0,0; drawn solid for today, open and dashed for what's next
  const SHAPE = {
    star: (r) => { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; d += `${k ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(2)} ${(Math.sin(a) * q).toFixed(2)}`; } return d + 'Z'; },
    square: (r) => `M${-r * 0.82} ${-r * 0.82}H${r * 0.82}V${r * 0.82}H${-r * 0.82}Z`,
    triangle: (r) => `M0 ${-r}L${r * 0.92} ${r * 0.62}L${-r * 0.92} ${r * 0.62}Z`,
    diamond: (r) => `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`,
    circle: (r) => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`,
    plus: (r) => { const w = r * 0.36; return `M${-w} ${-r}H${w}V${-w}H${r}V${w}H${w}V${r}H${-w}V${w}H${-r}V${-w}H${-w}Z`; },
  };
  const node = (kind, x, y, r, open, o, speed = 1) => { const delay = -((performance.now() / 1000) % (14 / speed)); // keep each spin's phase across redraws
    return `<g transform="translate(${x} ${y})" style="opacity:${o.toFixed(2)}"><path class="spin" d="${SHAPE[kind](r)}" style="${open ? 'fill:var(--paper);stroke:var(--ink);stroke-width:1;stroke-dasharray:2 1.6' : 'fill:var(--ink)'};animation-duration:${(14 / speed).toFixed(1)}s;animation-delay:${delay.toFixed(2)}s"/></g>`; };
  function beat5(u) {
    const draw = (d, t) => `<path d="${d}" pathLength="1" style="fill:none;stroke:var(--grey);stroke-width:1;stroke-dasharray:1 1;stroke-dashoffset:${(1 - t).toFixed(3)}"/>`;
    const lab = (x, t, o, grey) => `<text x="${x}" y="${BASE + 28}" text-anchor="middle" style="font:400 11px var(--sans);fill:${grey ? 'var(--grey)' : 'var(--ink)'};opacity:${o.toFixed(2)}">${t}</text>`;
    // two layers: every line (and the dots riding them) first, then every shape and label on top, so no line crosses a shape
    let ln = '', g = lab(CUR + 8, 'Curio', smooth(0.05, 0.16, u)); // its node is the shape the toggle became
    // Curio's own node is the morphing shape, which sits under this beat; redraw it here so the lines leaving it go behind it
    g += `<circle cx="${CUR}" cy="${BASE}" r="7" style="fill:var(--ink)"/>`;
    // today: Curio's three prongs
    TODAY.forEach(([name, x, kind], i) => { const t = smooth(0.14 + i * 0.05, 0.34 + i * 0.05, u);
      ln += draw(arc(CUR, x), t);
      g += node(kind, x, BASE, 7, false, smooth(0.3 + i * 0.04, 0.38 + i * 0.04, u), 1 + i * 0.3) + lab(x, name, smooth(0.32 + i * 0.04, 0.42 + i * 0.04, u)); });
    // next: more nodes, open and dashed (they don't exist yet), linked in by more arcs
    // each new arc draws in slowly, one after another, with a dot riding its tip that fades as it reaches the node
    ARCS_NEXT.forEach(([a, b], i) => { const t = clamp((u - 0.46 - i * 0.045) / 0.3);
      ln += draw(arc(a, b), t);
      if (t > 0 && t < 1) { const [px, py] = arcAt(a, b, t); ln += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.2" style="fill:var(--ink);opacity:${(smooth(0, 0.08, t) * (1 - smooth(0.88, 1, t))).toFixed(2)}"/>`; } });
    FUTURE.forEach(([x, kind], i) => { g += node(kind, x, BASE, 7, true, smooth(0.48 + i * 0.03, 0.55 + i * 0.03, u), 0.8 + (i % 3) * 0.35); });
    g += lab(374, 'Platforms that don’t yet exist', smooth(0.75, 0.85, u), true);
    // titles travelling along the arcs, as small circles
    // each travels its arc once, arriving at its node and fading there, so the beat ends with the dots gone
    // along today's three prongs: one each, slow, about half the beat's scroll to cross
    [[CUR, 64, 0.34], [CUR, 126, 0.38], [CUR, 186, 0.42]].forEach(([a, b, st]) => { const t = clamp((u - st) / 0.46);
      if (t <= 0 || t >= 1) return; const e = t * t * (3 - 2 * t), [px, py] = arcAt(a, b, e);
      ln += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.2" style="fill:var(--ink);opacity:${(smooth(0, 0.1, t) * (1 - smooth(0.85, 1, t))).toFixed(2)}"/>`; });
    return ln + g;
  }

  const BEATS = [beat1, beat2, beatCold, beat3, beat4, beat5];
  const frames = container;
  frames.innerHTML = `<div class="img on"><svg viewBox="0 0 500 400" role="img" aria-label="One drawing: a phone with its feed becomes a dial, the dial becomes a block in a locked chain, the block becomes a Human / AI toggle, and the toggle becomes the first dot of a diagram">`
    + `<defs><radialGradient id="amb" cx=".4" cy=".36" r=".7"><stop offset="0" stop-color="#fbeffd"/><stop offset=".45" stop-color="#e6b9f0"/><stop offset="1" stop-color="#a99ee0"/></radialGradient>`
    + `<radialGradient id="ambHalo"><stop offset="0" stop-color="#d9b8f2" stop-opacity=".55"/><stop offset=".5" stop-color="#efc4f5" stop-opacity=".22"/><stop offset="1" stop-color="#f4dfcd" stop-opacity="0"/></radialGradient></defs>`
    + `<rect id="morph" style="stroke:var(--ink)"/>` + BEATS.map((_, i) => `<g class="beat" data-i="${i}"></g>`).join('') + `<g id="flow"></g></svg></div>`; // the shape under each beat's pieces, so the tag's name sits on top
  const groups = [...frames.querySelectorAll('.beat')], morph = frames.querySelector('#morph');
  const last = BEATS.map(() => -1);
  const lastHtml = BEATS.map(() => '');

  // ts runs 0..5 across the beats (text k shows for ts in [k, k+1)). Around each change the shape morphs (k+0.84 .. k+1.08);
  // the old beat's pieces leave just before, the new beat's arrive just after, then its motion plays (u 0..1) and holds.
  function draw(ts) {
    tsNow = ts;
    const N = BEATS.length - 1, k = Math.min(N, Math.floor(ts));
    // the shape: between beats it eases from one to the next
    let i0 = 0, m = 0;
    for (let j = 0; j < N; j++) { const t = smooth(j + 0.84, j + 1.08, ts); if (t > 0 && t < 1) { i0 = j; m = t; } else if (t >= 1) { i0 = j + 1; m = 0; } }
    if (ts < 0.84) { i0 = 0; m = 0; }
    const A = i0 === 0 ? { ...SHAPES[0], cx: phoneCx(clamp((ts - 0.14) / 0.62)) } : SHAPES[i0], B = SHAPES[Math.min(N, i0 + 1)]; // the phone's place follows beat 1
    const L = (key) => lerp(A[key], B[key], m), w = L('w'), h = L('h'), f = L('fill');
    morph.setAttribute('x', (L('cx') - w / 2).toFixed(2)); morph.setAttribute('y', (L('cy') - h / 2).toFixed(2));
    morph.setAttribute('width', w.toFixed(2)); morph.setAttribute('height', h.toFixed(2)); morph.setAttribute('rx', Math.min(L('rx'), w / 2, h / 2).toFixed(2));
    morph.style.fill = f > 0.5 ? 'var(--ink)' : 'transparent'; morph.style.strokeWidth = lerp(1.3, 0, f).toFixed(2);
    if (i0 === 3 && m === 0) morph.style.strokeWidth = '1.5'; // the middle block, a touch heavier
    // each beat's own pieces
    groups.forEach((g, i) => {
      // where the shape doesn't change (the dial into the cold-start beat), the pieces cross over instead of leaving first
      const same = (j) => j > 0 && j <= N && SHAPES[j].w === SHAPES[j - 1].w && SHAPES[j].h === SHAPES[j - 1].h;
      const inA = i === 0 ? 1 : same(i) ? smooth(i - 0.14, i - 0.04, ts) : smooth(i + 0.06, i + 0.16, ts);
      const outA = i === N ? 1 : same(i + 1) ? 1 - smooth(i + 0.9, i + 0.98, ts) : 1 - smooth(i + 0.78, i + 0.86, ts);
      const a = Math.min(inA, outA), u = clamp((ts - i - 0.14) / 0.62);
      g.style.opacity = a.toFixed(3); g.style.display = a > 0.001 ? '' : 'none';
      if (a > 0.001 && Math.abs(u - last[i]) > 0.0005) { const h = BEATS[i](u); if (h !== lastHtml[i]) { g.innerHTML = h; lastHtml[i] = h; } last[i] = u; }
    });
  }
  /* once the last beat's lines are drawn, titles keep flowing along them on their own clock (like the spinning shapes):
     one small circle per line, slowly, fading in at Curio's end and out at the far node */
  const flow = frames.querySelector('#flow');
  let tsNow = 0;
  const FLOW_ARCS = () => [...TODAY.map(([, x], i) => [CUR, x, 0.3 + i * 0.05]), ...ARCS_NEXT.map(([a, b], i) => [a, b, 0.46 + i * 0.045])];
  function flowLoop(now) {
    const i5 = BEATS.length - 1, vis = +groups[i5].style.opacity || 0, u = clamp((tsNow - i5 - 0.14) / 0.62);
    let out = '';
    if (vis > 0.01 && !matchMedia('(prefers-reduced-motion: reduce)').matches) FLOW_ARCS().forEach(([a, b, st], k) => {
      const est = smooth(st + 0.3, st + 0.36, u); if (est <= 0) return; // only on lines that are fully drawn, after their own dot has arrived
      const len = Math.PI * (b - a) / 2, dur = 2.2 + len / 90; // longer lines take longer, so speeds look alike
      if (![1, 3, 5, 8].includes(k)) return; // only some lines carry one, so it stays calm
      const c = ((now / 1000) / dur + k * 0.37) % 1.5; if (c >= 1) return; // and each rests a while between trips
      const t = c, [px, py] = arcAt(a, b, t);
      out += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.2" style="fill:var(--ink);opacity:${(vis * est * smooth(0, 0.1, t) * (1 - smooth(0.9, 1, t))).toFixed(2)}"/>`; });
    if (out !== lastFlow) { flow.innerHTML = out; lastFlow = out; }
    if (onScreen) requestAnimationFrame(flowLoop); else looping = false;
  }
  // the loop only runs while the drawing is on screen
  let lastFlow = '', onScreen = true, looping = true;
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((en) => {
    onScreen = en.isIntersecting; if (onScreen && !looping) { looping = true; requestAnimationFrame(flowLoop); }
  })).observe(container);
  requestAnimationFrame(flowLoop);
  draw(0);
  return draw;
};
