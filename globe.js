const PLANE = "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.500-1 3.500 1v-1.500L13 19v-5.500z";
// Globe : canvas, projection orthographique, nuit réelle, trajets et avion.
const Globe = (() => {
  const cv = document.getElementById('globe'), cx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const pr = d3.geoOrthographic().clipAngle(90).precision(.4), path = d3.geoPath(pr, cx);
  let W = 0, H = 0, low, fine, borders, routes = [], focus = null, rot = [-10, -30, 0], zoom = 1, moving = false, tween = 0, raf = 0, rest = 0;
  const C = {sea: '#15171f', sea2: '#030305', land: '#3b3f4e', edge: '#6a7084', ink: '#ffffff'};
  function night(now) {
    const day = (now - Date.UTC(2000, 0, 1, 12)) / 864e5, r = Math.PI / 180, g = (357.529 + .98560028 * day) * r;
    const L = (280.459 + .98564736 * day + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r;
    const dec = Math.asin(Math.sin(e) * Math.sin(L)) / r, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / r, gmst = (18.697374558 + 24.06570982441908 * day) * 15;
    const lon = ((ra - gmst + 540) % 360 + 360) % 360 - 180;
    return [lon + 180, -dec];
  }
  const front = p => d3.geoDistance(p, [-rot[0], -rot[1]]) < Math.PI / 2 - .02;
  function draw() {
    raf = 0; if (!W || !low) return;
    const k = devicePixelRatio || 1; cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, W, H);
    const sky = H < 230, R = sky ? W * .8 : Math.min(W, H) * .43 * zoom; pr.translate([W / 2, sky ? R + 34 : H / 2 + (W > 700 ? 0 : -8)]).scale(R).rotate(rot);
    const [X, Y] = pr.translate(), fill = (g, c) => { cx.beginPath(); path(g); cx.fillStyle = c; cx.fill(); };
    const halo = cx.createRadialGradient(X, Y, R * .96, X, Y, R * 1.12); halo.addColorStop(0, '#2f7bffaa'); halo.addColorStop(1, '#2f7bff00');
    cx.fillStyle = halo; cx.beginPath(); cx.arc(X, Y, R * 1.12, 0, 7); cx.fill();
    const sea = cx.createLinearGradient(X - R, Y - R, X + R, Y + R); sea.addColorStop(0, C.sea); sea.addColorStop(1, C.sea2);
    fill({type: 'Sphere'}, sea); fill(!moving && fine ? fine : low, C.land);
    cx.beginPath(); path(borders); cx.strokeStyle = C.edge; cx.lineWidth = .6; cx.stroke();
    const n = night(Date.now()); for (const r of [90, 84, 78]) fill(d3.geoCircle().center(n).radius(r)(), '#00000040');
    const dots = new Map();
    for (const v of routes) {
      const on = focus && v.id === focus.id, A = [v.a.lon, v.a.lat], B = [v.b.lon, v.b.lat];
      cx.beginPath(); path({type: 'LineString', coordinates: [A, B]});
      cx.strokeStyle = Tint.of(v.num); cx.lineCap = 'round'; if (on || !focus) { cx.globalAlpha = .22; cx.lineWidth = on ? 12 : 7; cx.stroke(); } cx.globalAlpha = on || !focus ? 1 : .35; cx.lineWidth = on ? 3.5 : 2; cx.setLineDash(v.off ? [4, 5] : []); cx.stroke(); cx.setLineDash([]); cx.globalAlpha = 1;
      if (on || !focus) { dots.set(v.from, A); dots.set(v.to, B); }
    }
    const boxes = []; cx.font = '800 14px "Inter Tight", Inter, sans-serif'; cx.textBaseline = 'middle';
    for (const [code, p] of sky ? [] : dots) {
      if (!front(p)) continue; const [x, y] = pr(p);
      cx.beginPath(); cx.arc(x, y, focus ? 5 : 3.5, 0, 7); cx.fillStyle = C.ink; cx.fill();
      const w = cx.measureText(code).width, flip = focus && code === (focus.a.lon < focus.b.lon ? focus.from : focus.to), bx = flip ? x - w - 11 : x + 11;
      if (boxes.some(b => Math.abs(b[0] - bx) < w + 6 && Math.abs(b[1] - y) < 17)) continue;
      boxes.push([bx, y]); cx.lineWidth = 4; cx.strokeStyle = '#000000dd'; cx.lineJoin = 'round'; cx.strokeText(code, bx, y); cx.fillText(code, bx, y);
    }
    const now = Date.now();
    for (const v of routes) {
      if (v.off || now < v.d || now > v.r) continue;
      const g = d3.geoInterpolate([v.a.lon, v.a.lat], [v.b.lon, v.b.lat]), t = (now - v.d) / (v.r - v.d), p = g(t); if (!front(p)) continue;
      const [x, y] = pr(p), q0 = pr(g(Math.max(0, t - .01))), q1 = pr(g(Math.min(1, t + .01)));
      cx.save(); cx.translate(x, y); cx.rotate(Math.atan2(q1[1] - q0[1], q1[0] - q0[0]) + Math.PI / 2); cx.scale(1.35, 1.35); cx.translate(-12, -12);
      const pl = new Path2D(PLANE); cx.lineWidth = 3; cx.strokeStyle = '#000000'; cx.stroke(pl); cx.fillStyle = C.ink; cx.fill(pl); cx.restore();
    }
  }
  const ask = () => { raf ||= requestAnimationFrame(draw); };
  const busy = () => { moving = true; clearTimeout(rest); rest = setTimeout(() => { moving = false; ask(); }, 160); ask(); };
  function fly(to, z) {
    cancelAnimationFrame(tween); const from = [...rot], z0 = zoom, t0 = performance.now(), dl = ((to[0] - from[0] + 540) % 360 + 360) % 360 - 180;
    const step = t => { const u = calm.matches ? 1 : Math.min(1, (t - t0) / 900), e = d3.easeCubicInOut(u);
      rot = [from[0] + dl * e, from[1] + (to[1] - from[1]) * e, 0]; zoom = Math.exp(Math.log(z0) + (Math.log(z) - Math.log(z0)) * e); busy(); if (u < 1) tween = requestAnimationFrame(step); };
    tween = requestAnimationFrame(step);
  }
  function fit() {
    if (focus) { const m = d3.geoInterpolate([focus.a.lon, focus.a.lat], [focus.b.lon, focus.b.lat])(.5), ang = focus.km / 6371;
      return fly([-m[0], -m[1], 0], Math.max(1, Math.min(9, .62 / Math.sin(Math.min(1.5, ang / 2) )))); }
    if (routes.length) { const c = d3.geoCentroid({type: 'MultiPoint', coordinates: routes.flatMap(v => [[v.a.lon, v.a.lat], [v.b.lon, v.b.lat]])}); if (isFinite(c[0])) return fly([-c[0], -c[1] * .8, 0], 1); }
    fly([-10, -30, 0], 1);
  }
  const clampZ = z => Math.max(.8, Math.min(14, z)), pts = new Map();
  cv.addEventListener('pointerdown', e => { cancelAnimationFrame(tween); cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); });
  cv.addEventListener('pointermove', e => {
    const o = pts.get(e.pointerId); if (!o) return; const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    const g = pts.size > 1 && gap(); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (g) zoom = clampZ(zoom * gap() / g); else { const s = 57.3 / pr.scale(); rot = [rot[0] + (e.clientX - o[0]) * s, Math.max(-88, Math.min(88, rot[1] - (e.clientY - o[1]) * s)), 0]; } busy();
  });
  for (const x of ['pointerup', 'pointercancel']) cv.addEventListener(x, e => pts.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(tween); zoom = clampZ(zoom * Math.exp(-e.deltaY * .0015)); busy(); }, {passive: false});
  document.getElementById('zoom').addEventListener('click', e => { const z = e.target.dataset.z; if (z === '0') fit(); else if (z) fly(rot, clampZ(zoom * z)); });
  const ro = new ResizeObserver(() => { const r = cv.getBoundingClientRect(), k = devicePixelRatio || 1; W = r.width; H = r.height; cv.width = W * k; cv.height = H * k; ask(); }); ro.observe(cv);
  let sig = '';
  return {
    world(w) { Card.world = low = topojson.feature(w, w.objects.land); borders = topojson.mesh(w, w.objects.countries, (a, b) => a !== b); ask();
      fetch('land.json').then(r => r.json()).then(l => { Card.world = fine = topojson.feature(l, l.objects.land); ask(); }).catch(() => {}); document.fonts?.ready.then(ask); },
    show(list, f) { routes = list; focus = f || null; const s = (f?.id || '') + '|' + list.map(v => v.id + v.from + v.to).join(); if (s !== sig) { sig = s; fit(); } else ask(); },
    ask
  };
})();
