// Remplace les services de Claude : les vols restent sur ce téléphone, l'appli marche hors connexion.
{
  const KEY = 'mes-vols', subs = new Set();
  const all = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const tell = () => { const o = all(), q = {metadata: {fromCache: false}, docs: Object.entries(o).map(([id, d]) => ({id, data: () => d}))}; for (const f of subs) f(q); };
  const save = o => { localStorage.setItem(KEY, JSON.stringify(o)); tell(); };
  const db = {collection: () => ({
    doc: id => ({async set(d) { const o = all(); o[id] = d; save(o); }, async delete() { const o = all(); delete o[id]; save(o); }}),
    onSnapshot(f, bad) { subs.add(f); setTimeout(() => { try { tell(); } catch (e) { bad(e); } }); }
  })};
  addEventListener('storage', e => { if (e.key === KEY) tell(); });
  // Feuille de partage du téléphone si possible, sinon téléchargement classique
  const downloads = {async save({filename, data}) {
    const f = new File([data], filename, {type: data.type});
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [f]})) return navigator.share({files: [f]});
    const u = URL.createObjectURL(f), a = Object.assign(document.createElement('a'), {href: u, download: filename}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000);
  }};
  function csv(t) {
    const rows = [[]]; let c = '', q = false;
    for (let i = 0; i < t.length; i++) { const x = t[i];
      if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
      else if (x === '"') q = true; else if (x === ',') { rows.at(-1).push(c); c = ''; } else if (x === '\n') { rows.at(-1).push(c); c = ''; rows.push([]); } else if (x !== '\r') c += x; }
    rows.at(-1).push(c); const h = rows.shift().map(s => s.replace(/^\ufeff/, '')); return rows.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] || ''])));
  }
  window.SOLO = {async read(file) {
    const t = await file.text(); if (/^\s*\[/.test(t)) return JSON.parse(t);
    const rows = csv(t); if (!rows.length || !('Gate Departure (Scheduled)' in rows[0])) throw Error('format');
    const icao = await (await fetch('icao.json')).json(), at = s => s.slice(0, 16);
    return rows.map(r => {
      const f = {num: (icao[r.Airline] || r.Airline) + r.Flight, from: r.From, to: r['Diverted To'] || r.To, dep: at(r['Gate Departure (Scheduled)'] || r['Take off (Scheduled)'] || r.Date + 'T00:00'), arr: at(r['Gate Arrival (Scheduled)'] || r['Landing (Scheduled)']),
        depNew: at(r['Gate Departure (Actual)']), arrNew: at(r['Gate Arrival (Actual)']), termD: r['Dep Terminal'], gate: r['Dep Gate'], termA: r['Arr Terminal'], gateA: r['Arr Gate'], ac: r['Aircraft Type Name'], ref: r.PNR, seat: r.Seat, cls: r['Cabin Class'], reg: r['Tail Number'], why: r['Flight Reason'], notes: r.Notes};
      if (f.depNew === f.dep) f.depNew = ''; if (f.arrNew === f.arr) f.arrNew = ''; if (f.dep.endsWith('T00:00') && !f.arr) f.notime = '1'; if (r.Canceled === 'true') f.status = 'cancelled'; return f;
    });
  }};
  window.claude = {use: async n => ({db, user: {id: async () => 'moi'}, downloads})[n] || null};
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));
}
