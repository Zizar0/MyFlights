// Fonctions pures : aéroports, fuseaux horaires, distances, statistiques.
const Core = {
  airports: [], byCode: {}, airlines: {}, logos: {}, land: {}, shapes: [],
  // Noms français des villes les plus courantes ; les autres gardent leur nom d'origine.
  fr: {LHR:'Londres',LGW:'Londres',STN:'Londres',LTN:'Londres',LCY:'Londres',EDI:'Édimbourg',BRU:'Bruxelles',CRL:'Charleroi',GVA:'Genève',BSL:'Bâle-Mulhouse',MLH:'Bâle-Mulhouse',BCN:'Barcelone',MAD:'Madrid',SVQ:'Séville',VLC:'Valence',AGP:'Malaga',PMI:'Palma de Majorque',FCO:'Rome',CIA:'Rome',MXP:'Milan',LIN:'Milan',BGY:'Milan Bergame',VCE:'Venise',NAP:'Naples',FLR:'Florence',LIS:'Lisbonne',ATH:'Athènes',JTR:'Santorin',CPH:'Copenhague',WAW:'Varsovie',KRK:'Cracovie',VIE:'Vienne',MUC:'Munich',FRA:'Francfort',CGN:'Cologne',HAM:'Hambourg',OTP:'Bucarest',KBP:'Kiev',TBS:'Tbilissi',CAI:'Le Caire',ALG:'Alger',RAK:'Marrakech',CMN:'Casablanca',TNG:'Tanger',FEZ:'Fès',DXB:'Dubaï',DWC:'Dubaï',AUH:'Abou Dabi',PEK:'Pékin',PKX:'Pékin',PVG:'Shanghai',SHA:'Shanghai',HKG:'Hong Kong',ICN:'Séoul',GMP:'Séoul',SIN:'Singapour',KUL:'Kuala Lumpur',SGN:'Hô Chi Minh-Ville',HAN:'Hanoï',MNL:'Manille',DEL:'New Delhi',BOM:'Bombay',DPS:'Bali Denpasar',MEX:'Mexico',HAV:'La Havane',YUL:'Montréal',YQB:'Québec',SFO:'San Francisco',MSY:'La Nouvelle-Orléans',RUN:'La Réunion',MRU:'Île Maurice',PTP:'Pointe-à-Pitre',FDF:'Fort-de-France',CAY:'Cayenne',PPT:'Papeete',NOU:'Nouméa',KEF:'Reykjavik',DUB:'Dublin',CDG:'Paris',ORY:'Paris',BVA:'Paris Beauvais',NCE:'Nice',LYS:'Lyon',MRS:'Marseille',ETM:'Eilat',MLE:'Malé',PPP:'Proserpine',AVV:'Melbourne Avalon',SEZ:'Mahé'},
  hubs: 'CDG ORY LHR JFK EWR FCO MXP HND NRT DXB PEK PVG ICN BKK IST LAX ORD YYZ GRU EZE BRU BCN',
  norm: s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(),
  async load() {
    const get = async f => { const r = await fetch(f); if (!r.ok) throw Error(f); return r.json(); };
    const [a, l, w, g, p] = await Promise.all([get('airports.json'), get('airlines.json'), get('world.json'), get('logos.json').catch(() => ({})), get('pays.json')]); this.logos = g; this.land = p; this.shapes = topojson.feature(w, w.objects.countries).features.filter(f => f.id !== '010');
    let cn; try { cn = new Intl.DisplayNames('fr', {type: 'region'}); } catch {}
    this.country = cc => cn?.of(cc) || cc;
    this.airports = a.map(([code, name, city, cc, lat, lon, tz, rank]) => {
      const c = this.fr[code] || city, country = cn?.of(cc) || cc;
      return {code, name, city: c, cc, country, lat, lon, tz, rank, key: this.norm([code, c, city, name, country].join(' '))};
    });
    this.byCode = Object.fromEntries(this.airports.map(x => [x.code, x])); this.airlines = l; return w;
  },
  find(q) {
    q = this.norm(q).trim(); if (!q) return [];
    const score = a => (a.code.toLowerCase() === q ? 100 : 0) + (this.norm(a.city).startsWith(q) ? 20 : 0) + (this.norm(a.city) === q ? 4 : 0) + (a.key.includes(' ' + q) ? 5 : 0) + a.rank * 6 + (this.hubs.includes(a.code) ? 3 : 0);
    return this.airports.filter(a => q.split(/\s+/).every(w => a.key.includes(w))).map(a => [score(a), a]).sort((x, y) => y[0] - x[0]).slice(0, 6).map(x => x[1]);
  },
  airline(num) { return this.airlines[String(num).slice(0, 2)] || ''; },
  // Logo de la compagnie en image, ou '' si on ne l'a pas
  logo(num) { const c = String(num ?? '').slice(0, 2), s = Object.hasOwn(this.logos, c) && this.logos[c]; if (!s) return ''; return this.uri[c] ||= 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }, uri: {},
  cleanNum: s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8),
  isLocal: s => /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s || '') && !isNaN(Date.parse(s + 'Z')),
  // Heure affichée à l'aéroport -> instant réel (gère l'heure d'été)
  offset(ms, tz) {
    const f = this._f ??= {}; f[tz] ??= new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'});
    const p = {}; for (const x of f[tz].formatToParts(ms)) p[x.type] = +x.value;
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
  },
  utc(local, tz) { const n = Date.parse(local + 'Z'); let t = n - this.offset(n, tz); return n - this.offset(t, tz); },
  local(ms, tz) { return new Date(ms + this.offset(ms, tz)).toISOString().slice(0, 16); },
  km(a, b) {
    const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
  },
  // Complète un vol enregistré avec tout ce qui se calcule
  view(f) {
    const a = this.byCode[f.from], b = this.byCode[f.to];
    if (!a || !b || !this.isLocal(f.dep)) return null;
    const km = this.km(a, b), sd = this.utc(f.notime ? f.dep.slice(0, 10) + 'T23:59' : f.dep, a.tz), guess = !this.isLocal(f.arr);
    const sa = guess ? sd + (km / 830 * 60 + 35) * 6e4 : this.utc(f.arr, b.tz);
    const d = this.isLocal(f.depNew) ? this.utc(f.depNew, a.tz) : sd;
    const r = this.isLocal(f.arrNew) ? this.utc(f.arrNew, b.tz) : sa + (d - sd);
    return {...f, a, b, km, sd, sa, d, r, guess, late: Math.round((d - sd) / 6e4), lateA: Math.round((r - sa) / 6e4), dur: Math.max(0, r - d), off: f.status === 'cancelled'};
  },
  phase: (v, now) => v.off ? (now > v.r ? 'past' : 'off') : now < v.d ? 'next' : now < v.r ? 'air' : 'past',
  connection(v, w) {
    if (v.off || w.off || v.notime || w.notime || v.to !== w.from) return null;
    const min = Math.round((w.d - v.r) / 6e4); return min > -180 && min < 1440 ? min : null;
  },
  stats(list) {
    const top = fn => { const m = new Map(); for (const v of list) for (const k of [fn(v)].flat()) if (k) m.set(k, (m.get(k) || 0) + 1); return [...m].sort((x, y) => y[1] - x[1]); };
    const s = [...list].sort((x, y) => y.km - x.km);
    return {n: list.length, km: d3.sum(list, v => v.km), ms: d3.sum(list, v => v.dur), ap: top(v => [v.from, v.to]), cc: top(v => [...new Set([v.a.country, v.b.country])]), al: top(v => this.airline(v.num)), rt: top(v => [v.from, v.to].sort().join(' – ')), ac: top(v => v.ac), long: s[0], short: s.at(-1)};
  }
};
