/*
 * Son Kalan simülasyonu: gökyüzündeki platformlarda ayakta kalma turları. DOM ve three.js bilmez.
 * Düzlem xz, y yukarı; y = 0 en üst platformun üstü. Bütün süreler adımla (1/60 sn) sayılır.
 * Kollar, küçülen halkalar ve renk çağrıları tur saatinin (rt) saf işlevidir: istemci aynı sonucu kendisi bulur.
 * Düğmeler: 1 zıpla, 2 atıl (çarptığını iter).
 */
(function (root) {
  'use strict';
  const K = root.K || require('./kit/core.js');
  const SON = root.SON && root.SON.TYPES ? root.SON : require('./data.js');
  const { clamp, angDiff, r3, STEP, Rng } = K;

  const PR = 0.42, SPEED = 6.2, GRAV = 26, JUMP = 9.2, DASH_V = 13.5, DASH_T = 11, DASH_CD = 84;
  const HEX = 1.12, HEXW = HEX * Math.sqrt(3), LAYER = 6, TILE = 2, FUSE = 36;
  const INTRO = 210, COUNT = 180, OVER = 150, TABLE = 270, LIMIT = 78 * 60;
  const POLE = 0.9, BEAM = 0.18, LOW_TOP = 0.5, HIGH_Y = 0.22, BUMP_R = 0.75;
  const DIFF = { easy: { skill: 0.12, heat: 0.92 }, normal: { skill: 0.45, heat: 1 }, hard: { skill: 0.9, heat: 1.1 } };
  const KEYS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'f', 'ix', 'iz', 'b', 'pb', 'buf', 'coy', 'gr', 'da', 'cd', 'ad', 'st', 'hb', 'lh', 'lt', 'lo', 'out', 'pl', 'gain', 'score', 'wins', 'ko', 'rko', 'wait'];
  const TIMERS = ['buf', 'coy', 'da', 'cd', 'st', 'hb', 'lt'], NEAR = [[0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]];
  const FLAGS = { bot: 1, away: 2 };

  /** Saf karma: aynı girdiler her yerde aynı 0..1 sayısını verir. */
  const hash = (a, b, c = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

  // ------------------------------------------------------------------ arenalar
  function hexGrid(R) {
    const list = [], map = new Map();
    for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) if (Math.abs(q + r) <= R) { map.set(q * 100 + r, list.length); list.push({ q, r, x: HEXW * (q + r / 2), z: HEX * 1.5 * r }); }
    const at = (x, z) => {
      const r = z / (HEX * 1.5), q = x / HEXW - r / 2, s = -q - r; let a = Math.round(q), b = Math.round(r); const c = Math.round(s), da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - s);
      if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c;
      const i = map.get(a * 100 + b); return i === undefined ? -1 : i;
    };
    return { list, at };
  }
  const GRIDS = {};
  /** Turun değişmeyen tarifi: tür, tohum, kişi sayısı ve ısıdan (tempo) kurulur. */
  function buildArena(type, seed, count, heat) {
    const A = { type, seed, count, heat, killY: -7 }, big = count > 6 ? 1 : count > 4 ? 0.9 : 0.78;
    if (type === 'petek') {
      const R = count > 6 ? 7 : count > 4 ? 6 : 5; A.R = R; A.grid = GRIDS[R] || (GRIDS[R] = hexGrid(R)); A.n = A.grid.list.length; A.layers = 3; A.killY = -LAYER * 2 - 5;
      A.fuse = Math.round(FUSE / heat); A.storm = Math.round(38 * 60 / heat); A.spawn = R * HEXW * 0.62;
    } else if (type === 'renk') {
      const N = count > 6 ? 9 : count > 4 ? 8 : 7; A.N = N; A.half = N * TILE / 2; A.spawn = A.half * 0.62; A.cyc = []; A.maps = [];
      let t = 60;
      for (let k = 0; ; k++) {
        const call = Math.round(Math.max(1.12, 4.1 * Math.pow(0.88, k)) / heat * 60), last = t > 66 * 60;
        A.cyc.push({ k, at: t, call, drop: t + call, back: t + call + 84, end: t + call + 138, last }); t += call + 138; if (last) break;
      }
      const safe = [16, 13, 11, 9, 7, 6, 5, 4, 3, 3, 2, 2, 2], sc = N * N / 81;
      A.cyc.forEach((c, k) => {
        const n = Math.max(1, Math.round((safe[k] || 1) * sc)), idx = [];
        for (let i = 0; i < N * N; i++) idx.push([hash(seed, k + 1, i), i]); idx.sort((a, b) => a[0] - b[0]);
        const cs = [0, 1, 2, 3, 4].map((x) => [hash(seed, k + 1, 900 + x), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
        c.color = cs[0]; const map = new Uint8Array(N * N);
        // Çağrılacak renk kadar az bulunan iki renk daha var; sayıya bakıp tahmin etmek işe yaramasın.
        idx.forEach(([, i], j) => { map[i] = j < n ? cs[0] : j < n * 2 ? cs[1] : j < n * 3 ? cs[2] : cs[3 + (j & 1)]; });
        A.maps.push(map);
      });
    } else {
      const sumo = type === 'sumo';
      A.rings = (sumo ? [10.4, 8.8, 7.4, 6.1, 4.9, 3.8, 2.8, 1.8] : [9.4, 7.9, 6.5, 5.2, 4]).map((r) => r * (sumo ? big : 0.88 + big * 0.12));
      A.times = (sumo ? [11, 20, 29, 38, 47, 56, 65, 74] : [40, 49, 58, 66, 74]).map((s) => Math.round(s * 60 / heat));
      A.spawn = A.rings[0] * (sumo ? 0.66 : 0.56);
      if (sumo) A.bump = [0, 1, 2].map((i) => ({ a: hash(seed, 7) * 6.283 + i * 2.0944, dir: hash(seed, 8) < 0.5 ? -1 : 1 }));
      else { A.dir = hash(seed, 9) < 0.5 ? -1 : 1; A.a0 = -A.dir * Math.PI / count; A.high = Math.round(13 * 60 / heat); A.second = Math.round(27 * 60 / heat); }
    }
    return A;
  }
  /** Halkalı platformun o anki yarıçapı. */
  function radius(A, rt) { let i = 0; while (i < A.times.length && rt >= A.times[i]) i++; return i >= A.rings.length ? 0 : A.rings[i]; }
  /** Sıradaki halkanın düşmesine kalan adım (halka yoksa -1). */
  function nextShrink(A, rt) { for (let i = 0; i < A.times.length; i++) if (rt < A.times[i]) return A.times[i] - rt; return -1; }
  function bumpers(A, rt) {
    const R = radius(A, rt); if (R < 3.2) return [];
    // Yörünge, halka düşmeden önce yumuşakça içeri çekilir.
    let k = R; const nx = nextShrink(A, rt); if (nx >= 0 && nx < 90) k = K.lerp(radius(A, rt + nx), R, nx / 90);
    return A.bump.map((b) => { const a = b.a + b.dir * rt / 60 * 0.55 * A.heat; return { x: Math.cos(a) * k * 0.55, z: Math.sin(a) * k * 0.55 }; });
  }
  /** Dönen kollar: { a (açı), w (açısal hız), high, ext (0..1 açılma) } */
  function beams(A, rt) {
    const t = rt / 60 * A.heat, ramp = t < 2 ? t * t / 4 : t - 1, w0 = 1.0, ac = 0.042, out = [];
    const a = A.a0 + A.dir * (w0 * ramp + ac * t * t / 2), w = A.dir * (w0 * Math.min(1, t / 2) + ac * t);
    out.push({ a, w, high: false, ext: 1 });
    out.push({ a: a + Math.PI, w, high: false, ext: clamp((rt - A.second) / 90, 0, 1) });
    const h = Math.max(0, (rt - A.high) / 60 * A.heat);
    out.push({ a: A.a0 + Math.PI - A.dir * (0.75 * h + 0.011 * h * h), w: -A.dir * (0.75 + 0.022 * h), high: true, ext: clamp((rt - A.high) / 90, 0, 1) });
    return out;
  }
  /** Renk turunun anı: { c (döngü), ph: 'wait'|'call'|'drop'|'back', left } */
  function colorAt(A, rt) {
    for (const c of A.cyc) {
      if (rt < c.at) return { c, ph: 'wait', left: c.at - rt };
      if (rt < c.drop) return { c, ph: 'call', left: c.drop - rt };
      if (rt < c.back || c.last) return { c, ph: 'drop', left: Math.max(0, c.back - rt) };
      if (rt < c.end) return { c: A.cyc[c.k + 1], ph: 'back', left: c.end - rt };
    }
    return { c: A.cyc[A.cyc.length - 1], ph: 'drop', left: 0 };
  }

  class Sim {
    constructor(cfg, authority) {
      this.cfg = cfg; this.authority = authority; this.rng = new Rng(cfg.seed); this.players = []; this.nextId = 1; this.tick = 0; this.ev = [];
      this.phase = 'intro'; this.pt = INTRO; this.rt = 0; this.rn = 0; this.stage = 1; this.lives = 3; this.epts = 0; this.passed = 0; this.need = 1; this.hu = 0; this.order = []; this.winners = [];
      this.type = 'petek'; this.rs = 1; this.gone = new Uint8Array(0); this.act = new Map(); this.A = null;
    }
    compatible(s) { return s.cfg.seed === this.cfg.seed && s.cfg.count === this.cfg.count && s.cfg.rounds === this.cfg.rounds; }
    bodies() { return this.players; }
    emit(e, o) { this.ev.push(Object.assign({ e }, o)); }
    takeEvents() { return this.ev.splice(0); }
    byId(id) { return this.players.find((p) => p.id === id); }
    alive() { return this.players.filter((p) => !p.out); }
    ranking() { return this.players.slice().sort((a, b) => b.score - a.score || b.wins - a.wins || a.id - b.id); }
    placeOf(p) { return 1 + this.players.filter((q) => q.score > p.score || (q.score === p.score && q.wins > p.wins)).length; }

    // ------------------------------------------------------------------ oyuncular
    mk(o) {
      const p = { id: this.nextId++, pid: '', name: '', skin: 0, bot: false, away: false }; for (const k of KEYS) p[k] = 0;
      Object.assign(p, o); p.key = 'p' + p.id; this.players.push(p); return p;
    }
    botName() { const used = new Set(this.players.map((p) => p.name)), free = K.BOT_NAMES.filter((n) => !used.has(n)); return free.length ? this.rng.pick(free) : 'Bot ' + this.nextId; }
    addPlayer(i) {
      const live = this.rn > 0 && (this.phase === 'play' || this.phase === 'over'), kept = i.kept ? { score: i.kept.score | 0, wins: i.kept.wins | 0, ko: i.kept.ko | 0 } : null;
      const base = Object.assign({ pid: i.pid, name: i.name, skin: (i.skin | 0) % SON.LOOKS.length, bot: false, away: false }, kept);
      // Süren tura girilmez: yeri tur bitene kadar bot tutar, yeni gelen izler.
      const bot = this.players.filter((p) => p.bot).sort((a, b) => b.out - a.out || a.score - b.score)[0];
      if (bot) { Object.assign(bot, base, { wait: live ? 1 : 0 }); if (!live) { bot.ix = bot.iz = bot.b = 0; delete bot.brain; } return bot; }
      const p = this.mk(base);
      if (this.rn > 0) { if (live) { p.wait = 1; p.out = 1; p.pl = this.players.length; p.y = this.A.killY - 5; } else this.place(p, this.players.length - 1, this.players.length); }
      return p;
    }
    removePlayer(pid) {
      const p = this.players.find((q) => q.pid === pid); if (!p) return null;
      const kept = { score: p.score, wins: p.wins, ko: p.ko };
      Object.assign(p, { bot: true, away: false, wait: 0, pid: 'bot' + p.id, name: this.botName() }); return kept;
    }
    setInput(pid, q) { const p = this.players.find((x) => x.pid === pid); if (p && !p.away && !p.wait && !p.bot) { p.ix = q[0] / 100; p.iz = q[1] / 100; p.b = q[2]; } }
    begin() {
      const used = new Set(this.players.map((p) => p.skin)), skins = this.rng.shuffle(SON.LOOKS.map((_, i) => i)).sort((a, b) => used.has(a) - used.has(b)); let k = 0;
      while (this.players.length < this.cfg.count) { const id = this.nextId; this.mk({ bot: true, pid: 'bot' + id, name: this.botName(), skin: skins[k++ % skins.length] }); }
      if (this.cfg.mode !== 'mix') this.order = [this.cfg.mode]; else while (this.order.length < 28) { const s = this.rng.shuffle(SON.TYPES); if (s[0] !== this.order[this.order.length - 1]) this.order.push(...s); }
      this.startRound();
    }

    // ------------------------------------------------------------------ tur akışı
    heatNow() { return this.cfg.endless ? Math.min(1.6, 0.9 + 0.045 * (this.stage - 1)) : DIFF[this.cfg.diff].heat; }
    skill() { return this.cfg.endless ? Math.min(0.95, 0.12 + 0.075 * (this.stage - 1)) : DIFF[this.cfg.diff].skill; }
    startRound() {
      this.rn++; this.type = this.order[(this.rn - 1) % this.order.length]; this.rs = 1 + this.rng.int(1e9); this.rt = 0; this.hu = 0; this.winners = []; this.passed = 0;
      this.need = this.cfg.endless ? (this.stage < 4 ? 3 : this.stage < 8 ? 2 : 1) : 1;
      this.setArena(); const n = this.players.length, off = this.rng.int(n);
      this.players.forEach((p, i) => { p.wait = 0; p.out = 0; p.pl = 0; p.gain = 0; p.rko = 0; delete p.brain; this.place(p, (i + off) % n, n); });
      this.phase = 'intro'; this.pt = INTRO; this.emit('round', { n: this.rn, t: this.type });
    }
    setArena() {
      this.A = buildArena(this.type, this.rs, this.cfg.count, this.heatNow());
      this.gone = new Uint8Array(this.type === 'petek' ? this.A.n * 3 : 0); this.act = new Map();
    }
    place(p, i, n) {
      const a = i / n * Math.PI * 2; let x = Math.cos(a) * this.A.spawn, z = Math.sin(a) * this.A.spawn;
      if (this.type === 'petek') { const t = this.A.grid.list[this.A.grid.at(x, z)]; if (t) { x = t.x; z = t.z; } }
      Object.assign(p, { x, y: 0, z, vx: 0, vy: 0, vz: 0, f: Math.atan2(-z, -x), ix: 0, iz: 0, b: 0, pb: 0, buf: 0, coy: 0, gr: 1, da: 0, cd: 0, ad: 0, st: 0, hb: 0, lh: 0, lt: 0, lo: 0 });
    }
    get hurry() { return this.hu > 150; }
    step() {
      this.tick++;
      if (this.phase === 'intro') { if (--this.pt <= 0) { this.phase = 'count'; this.pt = COUNT; this.emit('count', { n: 3 }); } return; }
      if (this.phase === 'count') { this.pt--; if (this.pt > 0 && this.pt % 60 === 0) this.emit('count', { n: this.pt / 60 }); if (this.pt <= 0) { this.phase = 'play'; this.pt = 0; this.emit('go'); } return; }
      if (this.phase === 'play') {
        const humans = this.players.some((p) => !p.bot);
        // Oynayan insan kalmadıysa tur saati iki kat hızlanır, izleyen beklemesin.
        if (humans && !this.players.some((p) => !p.bot && !p.wait && !p.away && !p.out)) this.hu++; else this.hu = 0;
        this.rt += this.hurry ? 2 : 1;
        if (this.authority) for (const p of this.players) if (!p.out && (p.bot || p.away || p.wait)) this.think(p);
        this.move(true); this.hazards(); if (this.type === 'petek') this.tiles();
        if (this.authority) this.judge();
        return;
      }
      if (this.phase === 'over') { this.move(false); if (--this.pt <= 0 && this.authority) this.afterRound(); return; }
      if (this.phase === 'table') { if (--this.pt <= 0 && this.authority) this.startRound(); }
    }
    judge() {
      const A = this.A, left = [], live = this.alive();
      for (const p of live) if (p.y < A.killY) left.push(p);
      if (left.length) {
        const rest = live.length - left.length;
        for (const p of left) {
          p.out = 1; p.pl = rest + 1; const by = p.lt > 0 ? this.byId(p.lh) : null, ok = by && by !== p;
          if (ok) { by.ko++; by.rko++; }
          this.emit('out', { p: p.pid, n: p.name, by: ok ? by.pid : '', bn: ok ? by.name : '', left: rest, x: r3(p.x), z: r3(p.z), y: r3(p.y) });
        }
      }
      const me = this.cfg.endless && this.players.find((p) => !p.bot), n = live.length - left.length;
      if (n <= this.need || (me && me.out)) this.finishRound();
    }
    finishRound() {
      for (const p of this.alive()) p.pl = 1;
      this.winners = this.players.filter((p) => p.pl === 1).map((p) => p.pid);
      if (this.cfg.endless) {
        const me = this.players.find((p) => !p.bot); this.passed = me && !me.out ? 1 : 0;
        if (this.passed) { me.gain = 100 + 20 * (this.stage - 1) + 25 * me.rko; this.epts += me.gain; me.score = this.epts; me.wins++; this.stage++; } else this.lives--;
      } else for (const p of this.players) { p.gain = SON.POINTS[p.pl - 1] || 0; p.score += p.gain; if (p.pl === 1) p.wins++; }
      this.phase = 'over'; this.pt = OVER; this.emit('over', { w: this.winners, t: this.type, ok: this.passed });
    }
    afterRound() {
      if (this.cfg.endless ? this.lives <= 0 : this.rn >= this.cfg.rounds) { this.phase = 'end'; this.pt = 0; this.emit('end'); return; }
      this.phase = 'table'; this.pt = this.cfg.endless ? 150 : TABLE; this.emit('table');
    }

    // ------------------------------------------------------------------ zemin
    /** (x,z) noktasında lay katında basılacak yer var mı? */
    solid(x, z, lay = 0) {
      const A = this.A;
      if (this.type === 'petek') { const i = A.grid.at(x, z); return i >= 0 && !this.gone[lay * A.n + i]; }
      if (this.type === 'renk') { const i = Math.floor((x + A.half) / TILE), j = Math.floor((z + A.half) / TILE); if (i < 0 || j < 0 || i >= A.N || j >= A.N) return false; const c = colorAt(A, this.rt); return c.ph !== 'drop' || (!c.c.last && A.maps[c.c.k][j * A.N + i] === c.c.color); }
      return Math.hypot(x, z) < radius(A, this.rt) + 0.1;
    }
    support(p, lay) { if (this.solid(p.x, p.z, lay)) return true; if (this.type !== 'petek' && this.type !== 'renk') return false; for (const [a, b] of NEAR) if (this.solid(p.x + a, p.z + b, lay)) return true; return false; }

    // ------------------------------------------------------------------ hareket
    move(live) {
      const dt = STEP, P = this.players, layers = this.type === 'petek' ? 3 : 1;
      for (const p of P) {
        if (p.out) continue;
        for (const k of TIMERS) if (p[k] > 0) p[k]--;
        let ix = p.ix, iz = p.iz; const press = p.b & ~p.pb; p.pb = p.b; if (!live) ix = iz = 0;
        const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
        if (live && press & 1) p.buf = 8;
        if (p.gr) { p.coy = 6; p.ad = 0; }
        if (p.buf > 0 && p.coy > 0 && !p.st) { p.vy = JUMP; p.gr = 0; p.buf = p.coy = 0; this.emit('jump', { p: p.pid }); }
        if (live && press & 2 && !p.cd && !p.st && !p.ad) { if (l > 0.2) p.f = Math.atan2(iz, ix); p.da = DASH_T; p.cd = DASH_CD; if (!p.gr) { p.ad = 1; p.vy = Math.max(p.vy, 2.5); } p.vx = Math.cos(p.f) * DASH_V; p.vz = Math.sin(p.f) * DASH_V; this.emit('dash', { p: p.pid }); }
        if (!p.da) {
          const tx = p.st ? 0 : ix * SPEED, tz = p.st ? 0 : iz * SPEED, sp = Math.hypot(p.vx, p.vz), acc = (p.st ? (p.gr ? 16 : 2) : p.gr ? (sp > SPEED + 1 ? 45 : 62) : 27) * dt, dx = tx - p.vx, dz = tz - p.vz, d = Math.hypot(dx, dz), k = d > acc ? acc / d : 1;
          p.vx += dx * k; p.vz += dz * k; if (l > 0.12 && !p.st) p.f += angDiff(p.f, Math.atan2(iz, ix)) * 0.24;
        }
        p.f = angDiff(0, p.f);
        p.x += p.vx * dt; p.z += p.vz * dt;
        const y0 = p.y; if (!p.gr) p.vy = Math.max(-24, p.vy - GRAV * dt); p.y += p.vy * dt;
        let on = false;
        for (let L = 0; L < layers; L++) { const top = -LAYER * L; if (p.vy <= 0 && y0 >= top - 0.02 && p.y <= top + 0.001 && this.support(p, L)) { const fall = p.vy; on = true; p.y = top; p.vy = 0; p.lo = Math.max(p.lo, L); if (!p.gr && fall < -4) this.emit('land', { p: p.pid }); break; } }
        p.gr = on ? 1 : 0;
        if (this.type === 'kol' && p.y < 3 && p.y > -1) { const d = Math.hypot(p.x, p.z) || 0.01, o = POLE + PR - d; if (o > 0) { p.x += p.x / d * o; p.z += p.z / d * o; } }
      }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], c = P[j]; if (a.out || c.out || Math.abs(a.y - c.y) > 1.5) continue;
        const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || 0.01, reach = PR * 2 + (a.da || c.da ? 0.28 : 0); if (d >= reach) continue;
        const nx = dx / d, nz = dz / d;
        if (live) { const ha = a.da > 0 && Math.cos(a.f) * nx + Math.sin(a.f) * nz > 0.35, hc = c.da > 0 && Math.cos(c.f) * nx + Math.sin(c.f) * nz < -0.35; if (ha) this.shove(a, c, nx, nz); if (hc) this.shove(c, a, -nx, -nz); }
        const o = PR * 2 - d; if (o > 0) { a.x -= nx * o / 2; a.z -= nz * o / 2; c.x += nx * o / 2; c.z += nz * o / 2; }
      }
    }
    knock(p, vx, vz, vy, st) { p.vx = vx; p.vz = vz; p.vy = vy; p.gr = 0; p.coy = 0; p.da = 0; p.st = st; }
    shove(a, c, nx, nz) {
      const k = this.type === 'sumo' ? 10.5 + Math.min(4, this.rt / 900) : 9;
      const mx = nx * 0.6 + Math.cos(a.f) * 0.4, mz = nz * 0.6 + Math.sin(a.f) * 0.4, l = Math.hypot(mx, mz) || 1;
      this.knock(c, mx / l * k, mz / l * k, 4, 24); c.lh = a.id; c.lt = 150; a.da = 0; a.vx *= 0.25; a.vz *= 0.25; this.emit('hit', { p: a.pid, q: c.pid, x: r3(c.x), y: r3(c.y), z: r3(c.z) });
    }
    hazards() {
      const A = this.A;
      if (this.type === 'sumo') {
        for (const b of bumpers(A, this.rt)) for (const p of this.players) {
          if (p.out || p.hb || p.y > 1.3 || p.y < -0.6) continue; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 0.01;
          if (d < BUMP_R + PR) { this.knock(p, dx / d * 10, dz / d * 10, 4.5, 18); p.hb = 20; this.emit('bump', { p: p.pid, x: r3(b.x), z: r3(b.z) }); }
        }
      } else if (this.type === 'kol') {
        for (const b of beams(A, this.rt)) {
          if (b.ext < 0.15) continue; const c = Math.cos(b.a), s = Math.sin(b.a), len = A.rings[0] * b.ext;
          for (const p of this.players) {
            if (p.out || p.hb || p.y < -0.6) continue; const along = p.x * c + p.z * s, off = Math.abs(-p.x * s + p.z * c);
            if (along < 0.4 || along > len || off > BEAM + PR * 0.75) continue;
            if (b.high ? p.y < HIGH_Y || p.y > 2.4 || b.ext < 1 : p.y > LOW_TOP) continue;
            const g = Math.sign(b.w), v = 6.5 + Math.min(7, Math.abs(b.w) * along * 0.5), r = Math.hypot(p.x, p.z) || 1;
            this.knock(p, -s * g * v + p.x / r * 3.5, c * g * v + p.z / r * 3.5, b.high ? 1 : 5.5, 32); p.hb = 45; this.emit('beam', { p: p.pid, x: r3(p.x), y: r3(p.y), z: r3(p.z) });
          }
        }
      }
    }
    tiles() {
      const A = this.A, hit = (i, f) => { if (i >= 0 && !this.gone[i] && !this.act.has(i)) this.act.set(i, f); };
      for (const p of this.players) {
        if (p.out || !p.gr) continue; const L = Math.round(-p.y / LAYER); let i = A.grid.at(p.x, p.z);
        if (i < 0 || this.gone[L * A.n + i]) for (const [a, b] of NEAR) { const j = A.grid.at(p.x + a, p.z + b); if (j >= 0 && !this.gone[L * A.n + j]) { i = j; break; } }
        if (i >= 0) hit(L * A.n + i, A.fuse);
      }
      // Fırtına: süre uzadıkça taşlar kendiliğinden düşer, sonunda hepsi gider.
      if (this.rt > A.storm) { const gap = Math.max(3, 26 - Math.floor((this.rt - A.storm) / 90)); if (this.tick % gap === 0) hit(Math.floor(hash(this.rs, this.tick, 3) * A.n * 3), 55); }
      if (this.rt >= LIMIT) for (let i = 0; i < A.n * 3; i++) hit(i, 30);
      for (const [i, t] of this.act) if (t <= 1) { this.act.delete(i); this.gone[i] = 1; } else this.act.set(i, t - 1);
    }

    // ------------------------------------------------------------------ anlık görüntü
    snapshot() {
      let g = ''; for (let i = 0; i < this.gone.length; i += 4) g += (this.gone[i] | this.gone[i + 1] << 1 | this.gone[i + 2] << 2 | this.gone[i + 3] << 3).toString(16);
      const a = []; for (const [i, t] of this.act) a.push(i, t);
      return { cfg: this.cfg, t: this.tick, ph: this.phase, pt: this.pt, rt: this.rt, rn: this.rn, ty: this.type, rs: this.rs, ht: this.A.heat, hu: this.hu, o: this.order, w: this.winners, ni: this.nextId, en: [this.stage, this.lives, this.epts, this.passed, this.need], g, a,
        p: this.players.map((p) => [p.id, p.pid, p.name, p.skin, (p.bot ? FLAGS.bot : 0) | (p.away ? FLAGS.away : 0), KEYS.map((k) => r3(p[k]))]) };
    }
    apply(s) {
      const re = !this.A || s.rs !== this.rs || s.ty !== this.type || s.rn !== this.rn;
      this.tick = s.t; this.phase = s.ph; this.pt = s.pt; this.rt = s.rt; this.rn = s.rn; this.type = s.ty; this.rs = s.rs; this.hu = s.hu; this.order = s.o.slice(); this.winners = s.w.slice(); this.nextId = s.ni;
      [this.stage, this.lives, this.epts, this.passed, this.need] = s.en;
      if (re) { this.A = buildArena(s.ty, s.rs, s.cfg.count, s.ht); this.gone = new Uint8Array(s.ty === 'petek' ? this.A.n * 3 : 0); }
      for (let i = 0; i < this.gone.length; i++) this.gone[i] = parseInt(s.g[i >> 2], 16) >> (i & 3) & 1;
      this.act = new Map(); for (let i = 0; i < s.a.length; i += 2) this.act.set(s.a[i], s.a[i + 1]);
      const old = new Map(this.players.map((p) => [p.id, p]));
      this.players = s.p.map((a) => { const p = old.get(a[0]) || { id: a[0], key: 'p' + a[0] }; [p.id, p.pid, p.name, p.skin] = a; p.bot = Boolean(a[4] & FLAGS.bot); p.away = Boolean(a[4] & FLAGS.away); KEYS.forEach((k, i) => { p[k] = a[5][i]; }); return p; });
    }

    // ------------------------------------------------------------------ botlar (yalnız yetkili tarafta)
    think(p) {
      const B = p.brain || (p.brain = { t: 0, a: this.rng.range(0, 6.283), k: -1, wait: 0, tx: p.x * 0.5, tz: p.z * 0.5, go: 1, r: 4, da: 0 });
      const o = p.st ? { x: 0, z: 0, b: 0 } : BOTS[this.type](this, p, B, clamp(this.skill() + ((p.id * 7) % 5 - 2) * 0.05, 0.05, 1));
      p.ix = o.x; p.iz = o.z; p.b = o.b;
    }
    near(p, d) { let best = null; for (const q of this.players) if (q !== p && !q.out && Math.abs(q.y - p.y) < 1) { const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; best = q; } } return best; }
    pickTarget(p, s) { let best = 1e9, id = 0; for (const q of this.players) if (q !== p && !q.out && q.gr) { const v = Math.hypot(q.x - p.x, q.z - p.z) - Math.hypot(q.x, q.z) * 0.5 * s + this.rng.next() * 3; if (v < best) { best = v; id = q.id; } } return id; }
  }

  const unit = (x, z, b) => { const l = Math.hypot(x, z); return l > 1 ? { x: x / l, z: z / l, b } : { x, z, b }; };
  const toward = (p, q, b) => { const l = Math.hypot(q.x - p.x, q.z - p.z) || 1; return { x: (q.x - p.x) / l, z: (q.z - p.z) / l, b }; };
  /** Her tür için: (sim, oyuncu, beyin, beceri 0..1) -> giriş */
  const BOTS = {
    petek(S, p, B, s) {
      const A = S.A, lay = clamp(Math.round(-p.y / LAYER), 0, 2), rng = S.rng, off = lay * A.n; let b = 0;
      const val = (x, z) => { const i = A.grid.at(x, z); if (i < 0 || S.gone[off + i]) return -1; const t = S.act.get(off + i); return t === undefined ? 1 : t / 60; };
      if (--B.t <= 0) {
        B.t = Math.round(rng.range(5, 8) + (1 - s) * 9); let best = -1e9;
        for (let i = 0; i < 18; i++) {
          const a = i / 18 * 6.283 + rng.next() * 0.3, c = Math.cos(a), n = Math.sin(a); let v = Math.cos(angDiff(a, B.a)) * 0.6 + rng.next() * (1 - s) * 5;
          for (const [d, w] of [[1.1, 6], [2, 4], [3.2, 2], [4.6, 1.2]]) { const q = val(p.x + c * d, p.z + n * d); v += q < 0 ? -w : q < 1 ? (q * SPEED > d + 0.3 ? 0 : -w * 0.7) : w * 0.2; }
          for (let j = 0; j < 6; j++) if (val(p.x + c * 4 + Math.cos(j * 1.047) * 2, p.z + n * 4 + Math.sin(j * 1.047) * 2) === 1) v += 0.45;
          for (const q of S.players) if (q !== p && !q.out && Math.abs(q.y - p.y) < 2) { const d = Math.hypot(q.x - p.x - c * 2.5, q.z - p.z - n * 2.5); if (d < 2) v -= (2 - d) * 0.8; }
          if (v > best) { best = v; B.a = a; }
        }
        // Yavaş yürüyen daha az taş harcar.
        B.go = s > 0.4 ? 0.72 + rng.next() * 0.28 : 1;
      }
      const c = Math.cos(B.a), n = Math.sin(B.a);
      if (p.gr && val(p.x + c * 0.75, p.z + n * 0.75) < 0) {
        const far = val(p.x + c * 3.6, p.z + n * 3.6) > 0 || val(p.x + c * 2.7, p.z + n * 2.7) > 0;
        if (far) { if (rng.next() < 0.25 + s * 0.6) b |= 1; } else B.t = 0;
        B.go = 1;
      }
      // Usta bot taş harcamamak için sıçrayarak gider.
      if (p.gr && s > 0.2 && val(p.x + c * 4.1 * B.go, p.z + n * 4.1 * B.go) === 1 && rng.next() < s * 0.07) b |= 1;
      if (!p.gr && p.vy < -2 && s > 0.35 && !p.cd && val(p.x + c * 0.5, p.z + n * 0.5) < 0 && val(p.x + c * 2.2, p.z + n * 2.2) > 0 && rng.next() < s * 0.3) b |= 2;
      return { x: c * B.go, z: n * B.go, b };
    },
    renk(S, p, B, s) {
      const A = S.A, st = colorAt(A, S.rt), rng = S.rng, c = st.c; let b = 0;
      if (st.ph === 'call' && B.k !== c.k) {
        if (B.k2 !== c.k) { B.k2 = c.k; B.wait = Math.round((0.95 - s * 0.7 + rng.next() * (0.5 - s * 0.32)) * 60 * (1 - Math.min(0.45, c.k * 0.035))); }
        if (--B.wait <= 0) {
          B.k = c.k; let best = 1e9; const wrong = rng.next() < (1 - s) * 0.035;
          for (let i = 0; i < A.N * A.N; i++) {
            if ((A.maps[c.k][i] === c.color) === wrong) continue;
            const x = (i % A.N + 0.5) * TILE - A.half, z = (Math.floor(i / A.N) + 0.5) * TILE - A.half; let v = Math.hypot(x - p.x, z - p.z) + rng.next() * (1 - s) * 5;
            for (const q of S.players) if (q !== p && !q.out && Math.hypot(q.x - x, q.z - z) < 1.3) v += 0.9;
            if (v < best) { best = v; B.tx = x + rng.range(-0.45, 0.45); B.tz = z + rng.range(-0.45, 0.45); }
          }
        }
      }
      if (st.ph === 'back' && B.k3 !== c.k) { B.k3 = c.k; if (rng.next() < 0.6) { B.tx = rng.range(-0.5, 0.5) * A.half; B.tz = rng.range(-0.5, 0.5) * A.half; } }
      const dx = B.tx - p.x, dz = B.tz - p.z, d = Math.hypot(dx, dz);
      if (st.ph === 'call' && B.k === c.k && d > 3 && d / SPEED * 60 > st.left - 8 && !p.cd && p.gr && rng.next() < s * 0.2) b |= 2;
      if (st.ph === 'drop' && !p.cd && p.gr && rng.next() < 0.0008 + s * 0.005) { const q = S.near(p, 1.5); if (q) return toward(p, q, 2); }
      const k = d < 0.2 ? 0 : Math.min(1, d * 1.6); return { x: dx / (d || 1) * k, z: dz / (d || 1) * k, b };
    },
    sumo(S, p, B, s) {
      const A = S.A, rng = S.rng, r = Math.hypot(p.x, p.z), nx = nextShrink(A, S.rt); let R = radius(A, S.rt), b = 0; if (nx >= 0 && nx < 40 + s * 110) R = radius(A, S.rt + nx);
      const safe = Math.max(0, R - 1.1 - (1 - s) * 0.2);
      if (--B.t <= 0) { B.t = Math.round(9 + (1 - s) * 22 + rng.int(6)); B.q = S.pickTarget(p, s); B.n = rng.range(-1, 1) * (1 - s) * 0.7; }
      let x = 0, z = 0; const q = B.q && S.byId(B.q);
      if (r > safe) { x = -p.x / r; z = -p.z / r; if (r > safe + 1 && !p.cd && rng.next() < s * 0.08) b |= 2; }
      else if (q && !q.out) {
        // Hedefin iç yanına geç, sonra dışarı doğru it.
        const qr = Math.hypot(q.x, q.z) || 0.1, ux = q.x / qr, uz = q.z / qr, dx = q.x + q.vx * 0.12 - p.x, dz = q.z + q.vz * 0.12 - p.z, d = Math.hypot(dx, dz) || 0.01, push = (dx * ux + dz * uz) / d;
        if (d < 2.3 && !p.cd && Math.abs(q.y - p.y) < 1 && (push > 0.2 || qr < 2) && rng.next() < 0.03 + s * 0.14) { const a = Math.atan2(dz, dx) + B.n * 0.8; return { x: Math.cos(a), z: Math.sin(a), b: 2 }; }
        const rest = p.cd > 30, gx = rest ? Math.cos(B.a) * 1.5 - p.x * 1.3 : q.x - ux * 1.5 - p.x, gz = rest ? Math.sin(B.a) * 1.5 - p.z * 1.3 : q.z - uz * 1.5 - p.z, k = Math.min(1, Math.hypot(gx, gz)), a = Math.atan2(gz, gx) + B.n;
        x = Math.cos(a) * k; z = Math.sin(a) * k;
        if (r > safe * 0.6 && p.gr) for (const o of S.players) if (o !== p && !o.out && o.da > 4 && Math.hypot(o.x - p.x, o.z - p.z) < 2.6 && rng.next() < s * 0.22) b |= 1;
      }
      for (const m of bumpers(A, S.rt)) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 0.01; if (d < 2.3 && s > 0.2) { x += dx / d * (2.3 - d) * 1.6 * s; z += dz / d * (2.3 - d) * 1.6 * s; } }
      return unit(x, z, b);
    },
    kol(S, p, B, s) {
      const A = S.A, rng = S.rng, a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z), nx = nextShrink(A, S.rt), Rn = nx >= 0 && nx < 60 + s * 80 ? radius(A, S.rt + nx) : radius(A, S.rt), bs = beams(A, S.rt); let b = 0;
      const eta = (m) => { let d = (a - m.a) * Math.sign(m.w || 1) % (Math.PI * 2); if (d < 0) d += Math.PI * 2; return d / Math.max(0.05, Math.abs(m.w)); };
      let low = 9, high = 9; for (const m of bs) if (m.ext > 0.15) { const e = eta(m); if (m.high) high = Math.min(high, e); else low = Math.min(low, e); }
      const w = Math.abs(bs[0].w), lead = 0.27 + 0.5 / Math.max(2, w * r) + (B.err || 0);
      if (!B.armed && low > Math.max(0.5, lead + 0.05)) { B.armed = 1; B.err = (rng.next() + rng.next() - 1) * (0.05 + (1 - s) * 0.3); B.skip = rng.next() < 0.012 + (1 - s) * 0.05; }
      if (B.armed && low < lead && p.gr) { B.armed = 0; if (!B.skip && !(high < 0.55 && s > 0.6 && low > 0.16)) b |= 1; }
      if (--B.t <= 0) { B.t = 30 + rng.int(60); B.r = rng.range(2.6, 5.6); B.da = rng.range(-0.5, 0.5); }
      // Yüksek ve alçak kol aynı anda gelecekse aradan kaç.
      let turn = B.da * 0.5; if (Math.abs(high - low) < 0.45 && low < 1.6) turn = Math.sign(bs[0].w) * (0.4 + s * 0.6);
      if (!p.cd && p.gr && low > 0.8 && rng.next() < 0.002 + s * 0.01) { const q = S.near(p, 2); if (q && Math.hypot(q.x, q.z) > r) return toward(p, q, 2); }
      const dr = clamp((Math.min(B.r, Math.max(1.6, Rn - 1.1)) - r) * 1.4, -1, 1);
      return unit(Math.cos(a) * dr - Math.sin(a) * turn, Math.sin(a) * dr + Math.cos(a) * turn, b);
    },
  };

  Object.assign(SON, { Sim, buildArena, radius, nextShrink, bumpers, beams, colorAt, hash, PR, SPEED, HEX, HEXW, LAYER, TILE, POLE, BEAM, BUMP_R, DASH_CD, DIFF, INTRO, COUNT, TABLE, OVER });
  root.SON = SON;
  if (typeof module === 'object' && module.exports) module.exports = SON;
})(typeof window !== 'undefined' ? window : globalThis);
