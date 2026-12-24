// Couleur vive par compagnie, et cartes de passeport dessinées sur canvas.
const Tint = {
  own: {AF: '#3d6bff', TO: '#00d664', HV: '#00d664', TK: '#ff2d46', JQ: '#ff7a00', '3K': '#ffb200', EK: '#ff3b5c', U2: '#ff6200', EC: '#ff8a1f', MS: '#29a8ff', QR: '#e0246e', QF: '#ff1f2e', VA: '#ff4fc3', SQ: '#ffc400', GA: '#00c2b8', LH: '#ffcc00', BA: '#4d7dff', FR: '#ffe100', VY: '#ffd400', KL: '#00b4ff', TP: '#00d08a', LA: '#ff3d8b', B6: '#2f8bff', DL: '#ff3347', UA: '#3f7bff', AA: '#4aa3ff', EY: '#e3b341', TR: '#ffe600', NH: '#3e8bff', JL: '#ff2a3c'},
  pool: ['#00c8ff', '#ffe600', '#2bff88', '#ff4f6d', '#ff8a00', '#ff5fd2', '#5b8cff'],
  of(num) { const c = String(num).slice(0, 2); return this.own[c] || this.pool[(c.charCodeAt(0) * 7 + (c.charCodeAt(1) || 0)) % this.pool.length]; },
  ink(hex) { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 125 ? '#000' : '#fff'; }
};
const Card = {
  sizes: {carte: [1600, 1010, 'Carte de visite'], carre: [1400, 1400, 'Carré'], story: [1080, 1920, 'Story']},
  looks: {
    nuit: {name: 'Noir', bg: '#000000', land: '#24262e', ink: '#ffffff', soft: '#a7abb8', big: '#ffffff', multi: true, swatch: 'linear-gradient(135deg,#000 45%,#00c8ff 45% 60%,#ffe600 60% 75%,#ff1f2e 75%)'},
    bleu: {name: 'Bleu', bg: '#1746ff', land: '#3b66ff', ink: '#ffffff', soft: '#dbe4ff', big: '#ffe600', line: '#ffe600', swatch: '#1746ff'},
    orange: {name: 'Orange', bg: '#ff5a00', land: '#ff7e36', ink: '#000000', soft: '#2e1000', big: '#000000', line: '#000000', swatch: '#ff5a00'},
    acide: {name: 'Citron', bg: '#d4ff1f', land: '#b4e000', ink: '#000000', soft: '#2b3500', big: '#000000', line: '#000000', swatch: '#d4ff1f'},
    rose: {name: 'Rose', bg: '#ff3d9a', land: '#ff69b3', ink: '#000000', soft: '#3a0620', big: '#000000', line: '#000000', swatch: '#ff3d9a'}
  },
  world: null,
  // Image carrée pour partager une seule statistique
  async stat(cv, {bg, ink, kick, big, line, foot, art}) {
    await Promise.all(['800 40px "Inter Tight"', '600 40px "Inter Tight"'].map(f => document.fonts.load(f).catch(() => {}))); const c = cv.getContext('2d'); cv.width = cv.height = 1200;
    const g = c.createLinearGradient(0, 0, 1200, 1200); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); c.fillStyle = g; c.fillRect(0, 0, 1200, 1200); c.fillStyle = ink;
    const t = (s, y, px, w) => { do c.font = `${w} ${px}px "Inter Tight",Inter,Arial,sans-serif`; while (c.measureText(s).width > 1040 && (px -= 4) > 20); c.fillText(s, 80, y); };
    t(kick, 150, 56, 600); t(big, art ? 340 : 560, art ? 190 : 300, 800); t(line, art ? 420 : 660, 50, 600); t(foot, 1110, 40, 600);
    if (art) { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art); await i.decode(); const h = 1060 * i.height / i.width; c.drawImage(i, 70, 740 - h / 2, 1060, h); }
  },
  async draw(cv, {list, stats, name, label, size, look, unit}) {
    await Promise.all(['800 40px "Inter Tight"', '600 40px "Inter Tight"', '400 40px "B612 Mono"'].map(f => document.fonts.load(f).catch(() => {})));
    const [W, H] = this.sizes[size], L = this.looks[look], c = cv.getContext('2d'), wide = size === 'carte', p = 72, nf = n => Math.round(n).toLocaleString('fr-FR');
    cv.width = W; cv.height = H; c.fillStyle = L.bg; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
    const txt = (s, x, y, px, o = {}) => { let z = px; const f = () => c.font = `${o.w || 600} ${z}px ${o.mono ? '"B612 Mono",monospace' : '"Inter Tight",Inter,Arial,sans-serif'}`; f(); while (o.max && c.measureText(s).width > o.max && z > 18) { z -= 2; f(); }
      c.fillStyle = o.c || L.ink; c.textAlign = o.a || 'left'; c.fillText(s, x, y); return c.measureText(s).width; };
    // carte du monde cadrée sur les trajets
    const box = wide ? [W * .4, 0, W, H * .66] : size === 'carre' ? [0, 250, W, 820] : [0, 330, W, 1060];
    const pts = list.flatMap(v => { const g = d3.geoInterpolate([v.a.lon, v.a.lat], [v.b.lon, v.b.lat]); return d3.range(0, 1.01, .1).map(g); });
    const mid = d3.geoCentroid({type: 'MultiPoint', coordinates: pts}), m = 90, pr = d3.geoEquirectangular().rotate([-(mid[0] || 0), 0]);
    pr.fitExtent([[box[0] + m, box[1] + m + (wide ? 60 : 0)], [box[2] - m, box[3] - m]], {type: 'MultiPoint', coordinates: pts});
    const cap = (W / 360) * 57.3 * 9; if (pr.scale() > cap) { const at = pr(mid); pr.scale(cap); const n = pr(mid), t = pr.translate(); pr.translate([t[0] + at[0] - n[0], t[1] + at[1] - n[1]]); }
    pr.clipExtent([[0, 0], [W, Math.min(H, pr([-pr.rotate()[0], -58])[1])]]); const path = d3.geoPath(pr, c);
    c.beginPath(); path(this.world); c.fillStyle = L.land; c.fill();
    if (wide) { const g = c.createLinearGradient(W * .26, 0, W * .46, 0); g.addColorStop(0, L.bg); g.addColorStop(1, L.bg + '00'); c.fillStyle = g; c.fillRect(0, 0, W * .46, H); }
    c.lineCap = 'round'; const seen = new Set();
    for (const v of list) {
      const k = [v.from, v.to].sort().join(); if (seen.has(k)) continue; seen.add(k); const g = {type: 'LineString', coordinates: [[v.a.lon, v.a.lat], [v.b.lon, v.b.lat]]};
      c.strokeStyle = L.multi ? Tint.of(v.num) : L.line; if (L.multi) { c.globalAlpha = .25; c.lineWidth = 18; c.beginPath(); path(g); c.stroke(); c.globalAlpha = 1; } c.lineWidth = 6; c.beginPath(); path(g); c.stroke();
    }
    const marks = [], all = stats.ap.map(([k]) => pr([Core.byCode[k].lon, Core.byCode[k].lat])); for (const [code, n] of stats.ap) { const a = Core.byCode[code], q = pr([a.lon, a.lat]); if (!q) continue; c.beginPath(); c.arc(q[0], q[1], 9, 0, 7); c.fillStyle = L.ink; c.fill();
      c.font = '800 28px "Inter Tight",Arial,sans-serif'; const w = c.measureText(code).width, x = q[0] + w + 30 > W - 20 ? q[0] - w - 18 : q[0] + 18;
      if (marks.length < 12 && !all.some(d => d && d !== q && (d[0] !== q[0] || d[1] !== q[1]) && d[0] > x - 8 && d[0] < x + w + 8 && Math.abs(d[1] - q[1]) < 24) && !marks.some(b => Math.abs(b[0] - x) < 82 && Math.abs(b[1] - q[1]) < 36)) { marks.push([x, q[1]]); c.lineWidth = 7; c.strokeStyle = L.bg; c.lineJoin = 'round'; c.strokeText(code, x, q[1] + 10); txt(code, x, q[1] + 10, 28, {w: 800}); } }
    // textes
    const who = name.trim(), h = stats.ms / 36e5, foot = H - 58, mrzN = wide ? 44 : size === 'carre' ? 38 : 34;
    txt('Passeport de vol', p, 112, 38, {c: L.soft}); txt(label, W - p, 112, 38, {a: 'right', c: L.ink, w: 800});
    if (who) txt(who, p, 200, 84, {w: 800, max: wide ? W * .5 : W - 2 * p});
    const S = [[stats.n, stats.n > 1 ? 'vols' : 'vol'], [stats.cc.length, 'pays'], [stats.ap.length, 'aéroports'], [stats.al.length, stats.al.length > 1 ? 'compagnies' : 'compagnie'], [nf(h) + ' h', 'en l’air']];
    const tour = `${(stats.km / 40075).toLocaleString('fr-FR', {maximumFractionDigits: 1})} fois le tour de la Terre`;
    // logos des compagnies prises, de la plus fréquente à la moins fréquente
    const codes = new Map(); for (const v of list) { const u = Core.logo(v.num); if (u) codes.set(u, (codes.get(u) || 0) + 1); }
    const imgs = (await Promise.all([...codes].sort((a, b) => b[1] - a[1]).map(async ([u]) => { const i = new Image(); i.src = u; try { await i.decode(); return i; } catch {} }))).filter(Boolean);
    const logos = (y, s, max) => { const g = s * .2, room = Math.floor((max + g) / (s + g)), n = imgs.length > room ? room - 1 : imgs.length;
      imgs.slice(0, n).forEach((im, i) => { const x = p + i * (s + g), q = s * .15, b = s - 2 * q, r = im.width / im.height || 1, w = r > 1 ? b : b * r, h = r > 1 ? b / r : b; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, s, s, s * .22); c.fill(); c.drawImage(im, x + (s - w) / 2, y + (s - h) / 2, w, h); });
      if (n < imgs.length) txt('+' + (imgs.length - n), p + n * (s + g) + 6, y + s * .66, s * .42, {w: 800}); };
    const km = (y, px, max) => { const s = nf(stats.km * unit[0]); txt(s, p - 6, y, px, {w: 800, c: L.big, max}); txt(unit[2] + ', ' + tour, p, y + 58, 34, {c: L.soft, max: Math.max(max, 560)}); };
    const row = (items, y, px) => { const w = (W - 2 * p) / items.length; items.forEach(([n, l], i) => { txt(String(n), p + i * w, y, px, {w: 800, max: w - 16}); txt(l, p + i * w, y + 46, 32, {c: L.soft, max: w - 16}); }); };
    if (wide) { km(450, 190, W * .42); logos(556, 72, W - 2 * p); row(S, 760, 92); } else if (size === 'carre') { km(935, 220, W - 2 * p); logos(1024, 76, W - 2 * p); row(S, 1190, 88); } else { km(1215, 250, W - 2 * p); logos(1306, 84, W - 2 * p); row(S.slice(0, 3), 1500, 110); row(S.slice(3), 1670, 110); }
    const z = s => Core.norm(s).toUpperCase().replace(/[^A-Z0-9]+/g, '<'), mrz = (`VOL<${z(who || 'voyageur')}<<${stats.n}VOLS<${Math.round(stats.km * unit[0])}${unit[1].toUpperCase()}<${stats.ap.slice(0, 3).map(a => a[0]).join('<')}` + '<'.repeat(60)).slice(0, mrzN);
    c.font = '400 40px "B612 Mono",monospace'; txt(mrz, p, foot, 40 * (W - 2 * p) / c.measureText(mrz).width, {mono: true, w: 400});
  }
};
