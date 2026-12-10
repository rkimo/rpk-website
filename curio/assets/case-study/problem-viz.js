/* Curio case study: the Problem visual (built from problem-spiral.html, where it was mocked; the other endings are in problem-scroll.html).
   Films (each turned monochrome in a cool hue) flow through the algorithm, lose their colour as they homogenize, and go round the AI loop greyer and blurrier;
   with 04 the loop turns the way its arrows point, opens into a spiral, and everything is drawn into the black circle.
   ProblemViz(svg) builds it into an <svg viewBox="0 0 400 300"> and returns draw(t): t = 0 at 01, 1 at 02, 2 at 03,
   2.5 as 04 arrives, the spiral playing from 2.4 to 3.4, then the black circle alone. */
window.ProblemViz = function (svg) {
  const BX = 200, BY = 150;
  const STILLS = ['the-sweet-east','young-girls-of-rochefort','barton-fink','the-wicker-man','dont-look-now','stepford-wives','good-time','rosemarys-baby','performance']; // colour films, so draining the colour shows
  const POPULAR = ['basic-instinct','casino','goodfellas']; // what comes out: the same few, over and over
  const LILAC = ['#e4e0f6', '#bdb6e3', '#a29ad3'];
  const rng = (s) => () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (t) => t * t * (3 - 2 * t);
  const label = () => ''; // no labels, as in V8
  const line = (d, dash) => `<path d="${d}" style="fill:none;stroke:var(--grey);stroke-width:.7${dash ? ';stroke-dasharray:3 3' : ''}"/>`;
  const hidden = (x, y) => ({ x, y, r: 0, a: 0 });

  // positions at 01, 02, 03, 04 for every item
  // the varied films on the left, scattered by hand so they don't drift one way
  const SOURCES = [[62, 4, 12], [94, -6, 9], [46, 3, 13], [80, -3, 10], [106, 6, 11], [56, -5, 14], [90, 2, 9], [42, -4, 12], [74, 5, 10]]
    .map(([x, dy, r], i) => ({ x, y: 38 + i * 28 + dy, r, a: 1 }));
  // in 01 each of those films (and the first one in your feed) is turned monochrome in a cool hue, like the header's tinted bubbles: [shadow, highlight]
  const HUES = [['#2a1f45', '#d9ccf5'], ['#1b2a4f', '#c9d8f7'], ['#3a2d5c', '#e6ddf7'], ['#3e1f45', '#f0d3ee'], ['#232a5e', '#d3d8f8'], ['#1f1d4a', '#c8c3f0']];
  const LUM = [0.2126, 0.7152, 0.0722], ID = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
  const GRAY = [...LUM, 0, 0, ...LUM, 0, 0, ...LUM, 0, 0, 0, 0, 0, 1, 0];
  const duo = (pair) => { const c = pair.map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255)), m = [];
    for (let ch = 0; ch < 3; ch++) { const lo = c[0][ch], d = c[1][ch] - lo; m.push(LUM[0] * d, LUM[1] * d, LUM[2] * d, 0, lo); }
    return [...m, 0, 0, 0, 1, 0]; };
  const mixM = (a, b, t) => a.map((v, k) => (v + (b[k] - v) * t).toFixed(4)).join(' ');
  const GRID = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) GRID.push({ x: 300 + c * 30, y: BY - 30 + r * 30, r: 10, a: 1 });
  const loopSlot = (i) => { const a = (i / 13) * Math.PI * 2 + 0.25; return { x: BX + Math.cos(a) * 150, y: BY + Math.sin(a) * 104, r: 11, a: 1, deg: i / 12 }; };
  const FIELD = (() => { const r = rng(19); return Array.from({ length: 64 }, () => { const t = Math.pow(r(), 1.25), sp = 128 * Math.pow(1 - t, 1.6) + 5; return { x: 30 + t * 350, y: BY + (r() * 2 - 1) * sp, r: 1.6 * (1 - t) + 2.4, rs: 7.5 * (1 - t) + 3.5, tt: t, a: 1 }; }); })(); // r as dots, rs as stills

  const items = [];
  SOURCES.forEach((s, i) => items.push({ tone: duo(HUES[(i * 5) % HUES.length]), src: STILLS[i], out: false, keys: [s, s, i < 4 ? loopSlot(9 + i) : hidden(BX, BY), FIELD[i]] }));
  GRID.forEach((g, i) => items.push({ tone: i === 0 ? duo(HUES[1]) : null, src: POPULAR[i % 3], out: true, keys: [i === 0 ? { x: 332, y: BY, r: 15, a: 1 } : hidden(BX, BY), g, loopSlot(i), FIELD[9 + i]] }));
  for (let i = 18; i < 64; i++) items.push({ extra: true, src: FIELD[i].tt > 0.62 ? POPULAR[i % 3] : STILLS[i % STILLS.length], keys: [hidden(FIELD[i].x, FIELD[i].y), hidden(FIELD[i].x, FIELD[i].y), hidden(FIELD[i].x, FIELD[i].y), FIELD[i]] });

  // the lines and labels for each point, faded in and out with it
  const feed = SOURCES.map((p) => line(`M${p.x + p.r} ${p.y}C140 ${p.y} 150 ${BY} ${BX - 30} ${BY}`, 1)).join('');
  let arrows = ''; for (const a of [Math.PI * 0.32, Math.PI * 0.68, Math.PI * 1.32, Math.PI * 1.68]) {
    const x = BX + Math.cos(a) * 150, y = BY + Math.sin(a) * 104, t = Math.atan2(Math.cos(a) * 104, -Math.sin(a) * 150) + Math.PI;
    arrows += line(`M${x + Math.cos(t + 2.6) * 6} ${y + Math.sin(t + 2.6) * 6}L${x} ${y}L${x + Math.cos(t - 2.6) * 6} ${y + Math.sin(t - 2.6) * 6}`); }
  const funnel = (() => { const top = [], bot = []; for (let j = 0; j <= 20; j++) { const t = j / 20, x = 22 + t * 362, sp = 128 * Math.pow(1 - t, 1.6) + 8; top.push(`${x} ${BY - sp - 8}`); bot.push(`${x} ${BY + sp + 8}`); } return line(`M${top.join('L')}`) + line(`M${bot.join('L')}`); })();
  const LAYERS = [
    line(`M${BX + 30} ${BY}L314 ${BY}`, 1) + label(75, 20, 'Blogs, shops, people') + label(BX, BY + 50, 'Algorithm') + label(332, BY + 34, 'Your feed'),
    [BY - 30, BY, BY + 30].map((y) => line(`M${BX + 30} ${BY}C250 ${BY} 260 ${y} 289 ${y}`, 1)).join('') /* one line per row of three */ + label(75, 20, 'Varied') + label(330, BY + 62, 'Popular'),
    line(`M${BX + 30} ${BY}L350 ${BY}`) + line(`M50 ${BY}L${BX - 30} ${BY}`) + `<ellipse cx="${BX}" cy="${BY}" rx="150" ry="104" style="fill:none;stroke:var(--grey);stroke-width:.7"/>` + arrows + label(BX, BY + 46, 'AI') + label(BX, 292, 'Slop recommending slop'),
    '', // 04 is drawn per frame by the chosen version
  ];

  let html = `<defs><radialGradient id="blob"><stop offset="0" stop-color="#4f4e4a" stop-opacity=".85"/><stop offset=".4" stop-color="#6f6e69" stop-opacity=".55"/><stop offset="1" stop-color="#9c9b95" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="shade" cx=".38" cy=".33" r=".72"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient>`
    + `<filter id="gb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.9"/></filter>`
    + `<radialGradient id="lil" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${LILAC[0]}"/><stop offset=".6" stop-color="${LILAC[1]}"/><stop offset="1" stop-color="${LILAC[2]}"/></radialGradient>`
    // depth, after the header bubbles (lib/bubble.ts): across each bubble, the sharp picture hands over to a defocused copy,
    // so one side is crisp to the rim and the other is soft and spreads a little past it. The direction differs per bubble.
    + items.map((_, i) => { const a = i * 2.39996 + 0.7, c = Math.cos(a), sn = Math.sin(a);
      // the handover follows the orb's round edge: a circle shifted towards the crisp side, so the soft part is a crescent
      // along the rim, widest at this orb's angle and tapering to nothing round the other side
      const ox = (-c * 3).toFixed(2), oy = (-sn * 3).toFixed(2), rad = `gradientUnits="userSpaceOnUse" cx="${ox}" cy="${oy}" fx="${ox}" fy="${oy}" r="13"`;
      const lin = `gradientUnits="userSpaceOnUse" x1="${(-c * 10).toFixed(2)}" y1="${(-sn * 10).toFixed(2)}" x2="${(c * 10).toFixed(2)}" y2="${(sn * 10).toFixed(2)}"`;
      const box = 'maskUnits="userSpaceOnUse" x="-16" y="-16" width="32" height="32"';
      return `<radialGradient id="kg${i}" ${rad}><stop class="k1" offset="1" stop-color="#fff"/><stop class="k2" offset="1" stop-color="#000"/></radialGradient>`
        + `<mask id="km${i}" ${box}><rect x="-16" y="-16" width="32" height="32" fill="url(#kg${i})"/></mask>`
        + `<radialGradient id="rg${i}" ${rad}><stop offset=".5" stop-color="#000"/><stop offset=".72" stop-color="#fff"/></radialGradient>`
        + `<mask id="rm${i}" ${box}><rect x="-16" y="-16" width="32" height="32" fill="url(#rg${i})"/></mask>`
        + `<linearGradient id="sg${i}" ${lin}><stop offset=".3" stop-color="#000"/><stop offset=".6" stop-color="#fff"/></linearGradient>`
        + `<mask id="sm${i}" ${box}><rect x="-16" y="-16" width="32" height="32" fill="url(#sg${i})"/></mask>`; }).join('')
    + items.map((_, i) => `<clipPath id="c${i}"><circle r="10"/></clipPath><filter id="f${i}" x="-60%" y="-60%" width="220%" height="220%"><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"/><feGaussianBlur stdDeviation="0"/></filter>`).join('') + '</defs>';
  html += `<g id="feed">${feed}</g>` + LAYERS.map((l, i) => `<g class="layer">${l}</g>`).join('');
  html += `<circle id="box" cx="${BX}" cy="${BY}" r="30" style="fill:#0b0b0b"/>`;
  html += items.map((it, i) => `<g class="it"><g filter="url(#f${i})">`
    + `<g class="soft" mask="url(#sm${i})" style="opacity:0"><g mask="url(#rm${i})"><g filter="url(#gb)"><image href="assets/graph-stills/${it.src}.jpg" x="-10" y="-10" width="20" height="20" preserveAspectRatio="xMidYMid slice" clip-path="url(#c${i})"/><circle r="10" fill="url(#shade)"/></g></g></g>`
    + `<g mask="url(#km${i})"><image href="assets/graph-stills/${it.src}.jpg" x="-10" y="-10" width="20" height="20" preserveAspectRatio="xMidYMid slice" clip-path="url(#c${i})"/><circle class="sh" r="10" fill="url(#shade)" style="opacity:0"/></g>`
    + `<circle class="ob" r="10" fill="url(#lil)" style="opacity:0"/><circle class="gr" r="10" style="fill:#a9a8a3;opacity:0"/></g><circle class="bl" r="17" fill="url(#blob)" style="opacity:0"/><circle class="dt" r="10" style="fill:var(--ink);opacity:0"/></g>`).join('');
  svg.innerHTML = html;
  const layers = [...svg.querySelectorAll('.layer')], box = svg.querySelector('#box'), feedEl = svg.querySelector('#feed');
  const els = [...svg.querySelectorAll('.it')].map((g, i) => ({ g, img: g.querySelector('image'), ob: g.querySelector('.ob'), gr: g.querySelector('.gr'), soft: g.querySelector('.soft'), k1: svg.querySelector(`#kg${i} .k1`), k2: svg.querySelector(`#kg${i} .k2`), sh: g.querySelector('.sh'), dt: g.querySelector('.dt'), bl: g.querySelector('.bl'),
    sat: svg.querySelector(`#f${i} feColorMatrix`), blur: svg.querySelector(`#f${i} feGaussianBlur`) }));

  const mode = 'bw', ver = 'F', endAs = 'blobs';

  // Only touch the drawing when a value actually changes: every change to a filter, mask or gradient makes the browser
  // redraw the filtered pictures, which is what dropped frames on phones. Values are compared as the strings written.
  const memo = new WeakMap();
  const put = (el, key, v, css) => { v = String(v); let m = memo.get(el); if (!m) memo.set(el, m = {}); if (m[key] === v) return; m[key] = v; css ? (el.style[key] = v) : el.setAttribute(key, v); };
  const attr = (el, k, v) => put(el, k, v, false), css = (el, k, v) => put(el, k, v, true);
  const setHTML = (el, v) => { let m = memo.get(el); if (!m) memo.set(el, m = {}); if (m.html === v) return; m.html = v; el.innerHTML = v; };
  // a bubble that can't be seen is left out of drawing altogether (display:none), so its filters aren't run
  const show = (e, o) => { o = +o; css(e.g, 'display', o > 0.001 ? '' : 'none'); css(e.g, 'opacity', o > 0.001 ? (+o).toFixed(3) : '0'); };

  /* ---- 04: five versions of "getting more narrow". Each gives every dot a place for n = 0 (as 04 arrives) to n = 1 (fully narrowed);
     scrolling through 04 plays n from 0 to 1. g = how grey and faint a dot is (left out of discovery). ---- */
  const RND = (() => { const r = rng(31); return Array.from({ length: 64 }, () => [r(), r(), r()]); })();
  const lerp = (a, b, t) => a + (b - a) * t;
  const VERSIONS = {
    A: { // the current one: a wide field, the funnel closing in
      pos: (i, n) => { const F = FIELD[i]; return { x: F.x, y: BY + (F.y - BY) * (1 - 0.8 * n), r: F.r, g: 0 }; },
      layer: (n) => { const top = [], bot = []; for (let j = 0; j <= 20; j++) { const t = j / 20, x = 22 + t * 362, sp = (128 * Math.pow(1 - t, 1.6) + 8) * (1 - 0.8 * n) + 6; top.push(`${x} ${BY - sp - 4}`); bot.push(`${x} ${BY + sp + 4}`); }
        return line(`M${top.join('L')}`) + line(`M${bot.join('L')}`) + label(330, BY + 40, 'Discovery'); },
    },
    F: { // the funnel closing in, and about half the dots disappear on the way (each at its own moment)
      pos: (i, n) => { const q = VERSIONS.A.pos(i, n), k = RND[i][2]; return { ...q, o: k < 0.5 ? smooth(0.15 + k * 1.2, 0.3 + k * 1.2, n) : 0 }; },
      layer: (n) => VERSIONS.A.layer(n),
    },
  };

  // intro (0..1) builds the first picture in as point 01 arrives: the box, then the films one by one, then their lines
  function draw(t, intro = 1) { // t: 0 at 01, 1 at 02, 2 at 03, 3 as 04 arrives, 4 when 04 has fully narrowed
    const box0 = smooth(0, 0.35, intro), lines0 = smooth(0.45, 0.95, intro);
    if (t >= 2) { spiral(t); return; }
    setHTML(layers[2], LOOP0);
    const V = VERSIONS[ver], n = ease(clamp(t - 3)), tt = Math.min(3, t);
    const i0 = Math.min(2, Math.floor(tt)), f = ease(tt - i0);
    // lines belong to where the nodes are: they go as soon as the nodes start to move, and come in as the nodes arrive
    layers.forEach((l, i) => { css(l, 'opacity', ((tt <= i ? smooth(i - 0.2, i, tt) : 1 - smooth(i, i + 0.12, tt)) * (i === 0 ? lines0 : 1)).toFixed(3)); });
    css(feedEl, 'opacity', ((1 - smooth(1, 1.12, tt)) * lines0).toFixed(3)); // the lines from the films on the left stay through 01 and 02
    if (t > 2) setHTML(layers[3], V.layer(n));
    css(box, 'opacity', ((1 - smooth(2.2, 2.8, t)) * box0).toFixed(3)); attr(box, 'r', (30 * (0.7 + 0.3 * box0)).toFixed(2));
    // the blurred stills soften into gradient blobs on the way into 04; optionally they firm up into dots as it narrows
    const toBlob = mode === 'stills' ? 0 : smooth(2.0, 2.95, t), toDot = mode === 'stills' || endAs === 'blobs' ? 0 : smooth(3.3, 3.9, t), loopW = clamp(1 - Math.abs(t - 2) * 1.4);
    items.forEach((it, i) => {
      const e = els[i], q = V.pos(i, n), big = mode === 'stills' ? 2.4 : 1; // stills-only keeps them as small pictures
      const key = (k) => (k === 3 ? { x: q.x, y: q.y, r: q.r * big, a: 1 } : it.keys[k]);
      const a = key(i0), b = key(i0 + 1);
      const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, r = a.r + (b.r - a.r) * f;
      const inA = i < 9 ? smooth(0.15 + i * 0.06, 0.4 + i * 0.06, intro) : i === 9 ? smooth(0.8, 1, intro) : 1; // the films come in one by one, then the one in your feed
      const op = (a.a + (b.a - a.a) * f) * (1 - 0.72 * q.g * smooth(2.6, 3, t)) * (1 - (q.o ?? 0)) * inA;
      show(e, op); if (op <= 0.001) return; // out of sight: nothing else to update
      attr(e.g, 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(r / 10).toFixed(3)})`);
      // homogenized: what comes out drains during 02; everything has drained by 03
      const h = it.out ? smooth(0.35, 1.0, t) : smooth(1.3, 2.0, t);
      const deg = ((a.deg ?? 0) + ((b.deg ?? 0) - (a.deg ?? 0)) * f) * loopW; // further round the loop: greyer, blurrier
      // tinted films start in their hue; everything drains to black and white as it homogenizes
      attr(e.sat, 'values', mixM(it.tone || ID, GRAY, h)); css(e.ob, 'opacity', '0');
      css(e.gr, 'fill', '#a9a8a3'); css(e.gr, 'opacity', (deg * 0.75).toFixed(3));
      // depth only on the varied films on the left and the first one in your feed, fading as they lose their colour; the rest stay flat
      const dw = (!it.out || i === 9) && !it.extra ? 1 - h : 0;
      css(e.soft, 'opacity', dw.toFixed(3)); css(e.soft, 'display', dw > 0.001 ? '' : 'none'); css(e.sh, 'opacity', dw.toFixed(3));
      attr(e.k1, 'offset', (1 - 0.385 * dw).toFixed(3)); attr(e.k2, 'offset', (1 - 0.04 * dw).toFixed(3)); // fade from 8 to 12.5 out from the shifted centre
      attr(e.blur, 'stdDeviation', (deg * 2.6 * (10 / Math.max(r, 1))).toFixed(2));
      const pic = it.extra && mode !== 'stills' ? 0 : 1 - toBlob;
      css(e.g.firstElementChild, 'opacity', pic.toFixed(3)); css(e.g.firstElementChild, 'display', pic > 0.001 ? '' : 'none');
      css(e.bl, 'opacity', (toBlob * (1 - toDot)).toFixed(3));
      css(e.dt, 'opacity', String(toDot));
      css(e.dt, 'fill', q.g > 0.02 ? `color-mix(in srgb, #b4b3ad ${Math.round(q.g * 100)}%, var(--ink))` : 'var(--ink)');
    });
  }

  /* ---- the spiral ending: s runs 0 (the loop, at 03) to 1 (everything inside the black circle, the end of 04) ---- */
  const LOOP0 = layers[2].innerHTML, RX = 150, RY = 104;
  function spiral(t) {
    const s = smooth(2.4, 3.4, t); // with 04 (its text arrives at 2.5), starting just before
    layers.forEach((l, i) => { css(l, 'opacity', i === 2 ? '1' : '0'); });
    css(feedEl, 'opacity', '0');
    // One path, u = 0 (outer end) .. 1 (inner end). At m = 0 it is exactly the loop: one turn, its two ends meeting.
    // As m grows the inner end is drawn in towards the middle, so the loop opens into a single spiral that ends inside the dot.
    // The whole thing turns a little the way the arrows point, and the orbs ride along it, inward.
    const m = smooth(0, 0.6, s), T = 1 + 0.6 * m, W = 2 * Math.PI * 0.25 * ease(s), S = ease(s);
    const P = (u) => { const th = 0.25 - W - u * T * 2 * Math.PI, f = 1 - m * u; return { x: BX + Math.cos(th) * RX * f, y: BY + Math.sin(th) * RY * f, f }; };
    // the line is only drawn ahead of the last orb, so it is eaten up as they go in
    const u0 = Math.min(1, S), pts = [];
    for (let j = 0; j <= 300; j++) { const q = P(u0 + (1 - u0) * j / 300); pts.push(`${q.x.toFixed(1)} ${q.y.toFixed(1)}`); }
    // the arrows stay on their spot on the line and ride it inward with the orbs, pointing along it
    let arr = '';
    for (const a0 of [Math.PI * 0.32, Math.PI * 0.68, Math.PI * 1.32, Math.PI * 1.68]) {
      const start = ((((0.25 - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI), u = start + S;
      if (u >= 1) continue;
      const q = P(u), q2 = P(Math.min(1, u + 0.002)), d = Math.atan2(q2.y - q.y, q2.x - q.x), sz = 6 * (0.5 + 0.5 * q.f);
      const o = (1 - smooth(0.42, 0.26, q.f)).toFixed(2);
      arr += `<path d="M${q.x + Math.cos(d + 2.6) * sz} ${q.y + Math.sin(d + 2.6) * sz}L${q.x} ${q.y}L${q.x + Math.cos(d - 2.6) * sz} ${q.y + Math.sin(d - 2.6) * sz}" style="fill:none;stroke:var(--grey);stroke-width:.7;opacity:${o}"/>`;
    }
    setHTML(layers[2], (u0 < 1 ? `<path d="M${pts.join('L')}" style="fill:none;stroke:var(--grey);stroke-width:.7"/>` : '')
      + arr + `<g style="opacity:${(1 - smooth(0, 0.2, s)).toFixed(2)}">${line(`M${BX + 30} ${BY}L350 ${BY}`)}${line(`M50 ${BY}L${BX - 30} ${BY}`)}</g>`);
    css(box, 'opacity', '1');
    attr(box, 'r', (30 + 4 * smooth(0.6, 1, s)).toFixed(2)); // it takes them all in, and grows a little
    items.forEach((it, i) => {
      const e = els[i], k = it.keys[2];
      if (!k.a) { show(e, 0); return; }
      const a0 = Math.atan2((k.y - BY) / RY, (k.x - BX) / RX), deg = k.deg ?? 0;
      const start = ((((0.25 - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI); // its place along the loop
      const u = Math.min(1, start + S), q = P(u);
      const into = smooth(0.42, 0.26, q.f); // reaching the dot
      const r = 11 * (0.5 + 0.5 * q.f);
      show(e, 1 - into); if (1 - into <= 0.001) return;
      attr(e.g, 'transform', `translate(${q.x.toFixed(2)} ${q.y.toFixed(2)}) scale(${(r / 10).toFixed(3)})`);
      attr(e.sat, 'values', mixM(GRAY, GRAY, 0)); css(e.ob, 'opacity', '0');
      const dark = smooth(0.15, 0.7, 1 - q.f);
      css(e.gr, 'fill', `color-mix(in srgb, #0b0b0b ${Math.round(dark * 100)}%, #a9a8a3)`); css(e.gr, 'opacity', Math.max(deg * 0.75, dark).toFixed(3));
      css(e.soft, 'opacity', '0'); css(e.soft, 'display', 'none'); css(e.sh, 'opacity', '0'); attr(e.k1, 'offset', '1'); attr(e.k2, 'offset', '1');
      attr(e.blur, 'stdDeviation', (deg * 2.6 * (10 / Math.max(r, 1)) * (1 - dark)).toFixed(2));
      css(e.g.firstElementChild, 'opacity', '1'); css(e.g.firstElementChild, 'display', ''); css(e.bl, 'opacity', '0'); css(e.dt, 'opacity', '0');
    });
  }
  draw(0);
  return draw;
};
