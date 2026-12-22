/* Son Kalan: seçenekler, gösterge, olaylar, istatistik ve başarımlar. */
(function () {
  'use strict';
  const K = window.K, SON = window.SON, { $, el, clear } = K;
  const css = (p) => SON.LOOKS[p.skin % SON.LOOKS.length].shirt;
  const DEF = { mode: 'mix', rounds: 5, count: 8, diff: 'normal', locals: 1 };
  const isTouch = () => document.documentElement.classList.contains('touch');
  const many = (app) => Boolean(app.session && app.session.mes && app.session.mes.length > 1);
  const locals = (app, sim) => ((app.session && app.session.mes) || (app.session ? [app.session.me] : [])).map((id) => sim.players.find((p) => p.pid === id)).filter(Boolean);

  // ------------------------------------------------------------------ tur içi küçük notlar
  let run = { sim: null };
  const track = (sim) => { if (run.sim !== sim) run = { sim, first: 0, swept: true, rounds: 0, low: 0 }; return run; };

  // ------------------------------------------------------------------ gösterge
  let hud = null;
  const setText = (n, v) => { v = String(v); if (n.textContent !== v) n.textContent = v; };
  function buildHud(app, sim) {
    const t = app.t, big = el('b', { class: 'sk-n' }), left = el('span', { class: 'sk-side' }), right = el('span', { class: 'sk-side r' }), unit = el('small');
    clear($('hud-top')).append(el('div', { class: 'sk-bar' }, [left, el('span', { class: 'sk-mid' }, [big, unit]), right]));
    ['sk-call', 'sk-card', 'sk-table'].forEach((id) => { const o = $(id); if (o) o.remove(); });
    const ico = el('img', { alt: '', width: 40, height: 40 }), nm = el('b'), bar = el('i'), call = el('div', { id: 'sk-call', class: 'sk-call', hidden: true }, [ico, el('div', {}, [nm, el('span', { class: 'sk-time' }, [bar])])]);
    const card = el('div', { id: 'sk-card', class: 'sk-card', hidden: true }), table = el('div', { id: 'sk-table', class: 'sk-table', hidden: true });
    $('hud').append(call, card, table);
    const L = locals(app, sim), dash = L.map((p, i) => { const f = el('i'), box = el('div', { class: 'sk-dash' + (L.length > 1 ? ' many' : '') }, [L.length > 1 ? el('b', { class: 'l' + i, text: app.nameOf(p) }) : el('span', { text: t('btn.dash') }), el('span', { class: 'sk-cd' }, [f])]); return { f, box }; });
    clear($('hud-bottom')).append(el('div', { class: 'sk-dashes' }, dash.map((d) => d.box)));
    hud = { sim, lang: app.G.i18n.lang, big, left, right, unit, call, ico, nm, bar, card, table, dash, card_: '', table_: '', ck: '' };
  }
  const ruleOf = (app, sim) => app.t('type.' + sim.type + '.rule');
  function drawCard(app, sim) {
    const on = sim.phase === 'intro', key = on ? sim.rn + sim.type + app.G.i18n.lang : ''; if (key === hud.card_) return; hud.card_ = key; hud.card.hidden = !on; if (!on) return; const t = app.t;
    clear(hud.card).append(el('small', { text: sim.cfg.endless ? t('hud.stage', { n: sim.stage }) : t('hud.round', { n: sim.rn, m: sim.cfg.rounds }) }), el('b', { text: t('type.' + sim.type) }), el('p', { text: ruleOf(app, sim) + (sim.cfg.endless ? ' ' + t(sim.need > 1 ? 'hud.goal' : 'hud.goal1', { n: sim.need }) : '') }));
    hud.card.classList.remove('in'); void hud.card.offsetWidth; hud.card.classList.add('in');
  }
  function drawTable(app, sim, L) {
    const on = sim.phase === 'table', key = on ? sim.rn + app.G.i18n.lang : ''; if (key === hud.table_) return; hud.table_ = key; hud.table.hidden = !on; if (!on) return; const t = app.t, box = clear(hud.table);
    if (sim.cfg.endless) { box.append(el('h2', { text: t(sim.passed ? 'end.pass' : 'end.fail') }), el('p', { text: t('end.lives', { n: sim.lives }) + ' · ' + t('end.points', { n: app.G.i18n.number(sim.epts) }) })); return; }
    box.append(el('h2', { text: t('hud.standings') }), el('ol', {}, sim.ranking().map((p, i) => el('li', { class: L.includes(p) ? 'me' : '', style: { animationDelay: i * 45 + 'ms' } }, [el('span', { class: 'rk', text: sim.placeOf(p) }), el('i', { style: { background: css(p) } }), el('span', { class: 'nm', text: app.nameOf(p) }), el('span', { class: 'gain' + (p.pl === 1 ? ' top' : ''), text: '+' + p.gain }), el('b', { text: p.score })]))));
  }
  function drawHud(app, sim, me) {
    const t = app.t, r = track(sim), L = locals(app, sim); if (!hud || hud.sim !== sim || !hud.big.isConnected || hud.lang !== app.G.i18n.lang || hud.dash.length !== L.length) buildHud(app, sim);
    const live = sim.phase === 'intro' || sim.phase === 'count' ? sim.players.length : sim.alive().length, show = sim.phase !== 'end' && sim.phase !== 'table' && sim.phase !== 'intro';
    hud.big.parentNode.parentNode.hidden = !show; if (hud.big.textContent !== String(live)) { setText(hud.big, live); hud.big.classList.remove('hit'); void hud.big.offsetWidth; hud.big.classList.add('hit'); }
    setText(hud.unit, t('hud.left')); if (sim.cfg.endless) { setText(hud.left, t('hud.stage', { n: sim.stage })); setText(hud.right, t('hud.lives', { n: sim.lives })); } else { setText(hud.left, t('hud.round', { n: sim.rn, m: sim.cfg.rounds })); setText(hud.right, t('type.' + sim.type)); }
    drawCard(app, sim); drawTable(app, sim, L);
    // Renk çağrısı
    const c = sim.type === 'renk' && sim.phase === 'play' ? SON.colorAt(sim.A, sim.rt) : null, on = Boolean(c && c.ph === 'call'); hud.call.hidden = !on;
    if (on) { const k = c.c.k + hud.lang; if (hud.ck !== k) { hud.ck = k; hud.ico.src = SON.symbolIcon(c.c.color, SON.COLORS[c.c.color]); setText(hud.nm, t('color.' + c.c.color)); hud.bar.style.background = SON.COLORS[c.c.color]; } hud.bar.style.transform = `scaleX(${(c.left / c.c.call).toFixed(3)})`; }
    // Atılma dolumu
    L.forEach((p, i) => { const d = hud.dash[i], k = 1 - p.cd / SON.DASH_CD; d.f.style.transform = `scaleX(${k.toFixed(3)})`; d.box.classList.toggle('ready', k >= 1); d.box.classList.toggle('off', Boolean(p.out || p.wait)); }); $('hud-bottom').hidden = !show || sim.phase === 'over';
    // Kısa ipuçları
    let note = ''; if (me && !many(app)) { if (sim.phase === 'play' && me.wait) note = t('hud.wait'); else if (sim.phase === 'play' && me.out) note = t(isTouch() ? 'hud.outTouch' : 'hud.out'); else if (sim.phase === 'count' && app.stats.games < 2) note = t(isTouch() ? 'hint.touch' : 'hint.keys'); else if (sim.phase === 'play' && (sim.type === 'sumo' || sim.type === 'kol') && !me.out) { const n = SON.nextShrink(sim.A, sim.rt); if (n > 0 && n < 110) note = t('hud.shrink'); } }
    app.note(note); if (me && sim.type === 'petek' && sim.phase === 'play' && !me.out) r.low = Math.max(r.low, me.lo);
    app.sound.loop('wind', sim.phase === 'end' ? 0.01 : 0.03, 320 + (me && !me.gr ? Math.min(500, Math.abs(me.vy) * 30) : 0));
  }

  // ------------------------------------------------------------------ olaylar
  function onEvent(app, e, me, sim) {
    const s = app.sound, t = app.t, r = track(sim), st = app.stats, own = !many(app) && me, at = (p) => { const q = sim.players.find((x) => x.pid === p); return q && me && q !== me ? K.clamp(1 - Math.hypot(q.x - me.x, q.z - me.z) / 16, 0.12, 0.7) : 1; }, pan = e.x === undefined ? 0 : K.clamp(e.x / 14, -0.7, 0.7);
    switch (e.e) {
      case 'round': r.low = 0; s.play('card'); break;
      case 'count': app.banner(String(e.n), '', 850); s.play('beep'); break;
      case 'go': app.banner(t('hud.go'), '', 700); s.play('go'); break;
      case 'jump': s.play('jump', 0.7 * at(e.p)); break;
      case 'land': s.play('land', 0.6 * at(e.p)); break;
      case 'dash': s.play('dash', at(e.p)); break;
      case 'hit': s.play('hit', Math.max(at(e.p), at(e.q)), pan); break;
      case 'bump': s.play('boing', at(e.p), pan); break;
      case 'beam': s.play('beam', at(e.p), pan); break;
      case 'out': {
        const nm = (pid, n) => { const q = sim.players.find((x) => x.pid === pid); return el('b', { style: { color: q ? css(q) : '#fff' }, text: n || app.nameOf(q) }); };
const mv = own && e.p === me.pid, mb = own && e.by === me.pid, fell = [nm(e.p, e.n), el('span', { text: ' ' + t(mv ? 'feed.outMe' : 'feed.out') })];
        if (!sim.cfg.endless || mv) app.feed(e.by ? [nm(e.by, e.bn), el('span', { text: ' ' + t(mb ? 'feed.pushMe' : 'feed.push') + ' ' })].concat(fell) : fell); s.play('out', e.p === (me && me.pid) ? 1 : 0.5, pan);
        if (own && e.p === me.pid) app.banner(sim.cfg.endless ? t('hud.elim') : t('hud.place', { n: e.left + 1 }), '', 1500);
        if (own && e.by === me.pid && e.p !== me.pid) { st.ko++; if (st.ko >= 50) app.unlock('shove-50'); if (me.rko >= 3) app.unlock('triple-shove'); app.submit('ko', st.ko); }
        break;
      }
      case 'over': {
        r.rounds++; const w = (e.w || []).map((id) => sim.players.find((p) => p.pid === id)).filter(Boolean), won = me && (e.w || []).includes(me.pid) && !me.wait;
        if (sim.cfg.endless) { app.banner(t(e.ok ? 'end.pass' : 'end.fail'), e.ok ? '+' + me.gain : '', 1900); s.play(e.ok ? 'round' : 'lose'); if (e.ok) { st.stage = Math.max(st.stage, sim.stage - 1); if (st.stage >= 5) app.unlock('endure-5'); if (st.stage >= 10) app.unlock('endure-10'); app.saveStats(); } break; }
        app.banner(own && won ? t('hud.wonRound') : w.length === 1 ? t('hud.roundTo', { name: app.nameOf(w[0]) }) : t('hud.roundTie'), '', 1900); s.play('round');
        if (own) {
          if (r.rounds === 1 && sim.rn === 1) r.first = me.pl; if (!won) r.swept = false;
          if (won) { st.rounds++; st['w_' + e.t]++; app.unlock('first-round'); for (const y of SON.TYPES) if (st['w_' + y] >= 5) app.unlock('master-' + y); if (e.t === 'petek' && r.low < 2) app.unlock('high-ground'); app.submit('rounds', st.rounds); }
          app.saveStats();
        }
        break;
      }
      case 'table': s.play('card'); break;
    }
  }

  function onEnd(app, sim, me, online) {
    const t = app.t, st = app.stats, r = track(sim), num = (n) => app.G.i18n.number(n);
    if (sim.cfg.endless) {
      st.games++; const best = sim.epts > st.best; st.best = Math.max(st.best, sim.epts); app.submit('dayanma', st.best);
      return { title: t(best && sim.epts ? 'end.record' : 'end.over'), sub: t('end.best', { n: num(st.best) }), head: [t('col.player'), t('col.stage'), t('col.points')], rows: [{ me: true, pid: me.pid, bot: false, color: css(me), cells: [app.nameOf(me), sim.stage, num(sim.epts)] }], won: best && sim.epts > 0, delay: 3200 };
    }
    const place = me ? sim.placeOf(me) : 0, won = place === 1, one = !many(app);
    if (one && me) {
      st.games++; if (won) { st.wins++; app.unlock('first-win'); if (st.wins >= 10) app.unlock('champion'); if (online) app.unlock('online-win'); if (sim.cfg.diff === 'hard' && sim.players.some((p) => p.bot)) app.unlock('hard-win'); if (r.swept && r.rounds >= 3 && r.rounds === sim.cfg.rounds) app.unlock('clean-sweep'); if (r.first === sim.players.length) app.unlock('comeback'); app.submit('wins', st.wins); }
    }
    const top = sim.ranking()[0];
    return { title: one ? t(won ? 'results.win' : 'results.lose') : t('res.winner', { name: app.nameOf(top) }), sub: one && !won ? t('res.place', { n: place, m: sim.players.length }) : '', head: [t('col.player'), t('col.points'), t('col.rounds'), t('col.shoves')], rows: sim.ranking().map((p) => ({ me: p === me, pid: p.pid, bot: p.bot, color: css(p), cells: [app.nameOf(p), p.score, p.wins, p.ko] })), won: one ? won : true, delay: 5200 };
  }

  window.GAME = {
    slug: 'son-kalan',
    options: [
      { id: 'mode', type: 'seg', values: ['mix'].concat(SON.TYPES), desc: true },
      { id: 'locals', type: 'seg', values: [1, 2, 3, 4], desc: true, show: (c, online) => !online },
      { id: 'rounds', type: 'seg', values: [3, 5, 7] },
      { id: 'count', type: 'seg', values: [4, 6, 8] },
      { id: 'diff', type: 'seg', values: ['easy', 'normal', 'hard'], label: (a, v) => a.t('diff.' + v) },
    ],
    localMax: 4,
    normalize(c) { const o = Object.assign({}, DEF); for (const x of this.options) if (c && x.values.includes(c[x.id])) o[x.id] = c[x.id]; return o; },
    createSim: (c, a) => new SON.Sim(c, a), predictEvents: ['jump', 'land', 'dash'], snapDist: 4,
    tiles: [{ id: 'dayanma', run: (app) => app.startLocal({ mode: 'mix', rounds: 1, count: 8, diff: 'normal', locals: 1, endless: true }, { kind: 'endless' }) }],
    looks: SON.LOOKS,
    buttons: [{ bit: 1, keys: ['Space'], keys2: ['Enter', 'Numpad0'], mouse: 0, pad: [0], label: 'btn.jump' }, { bit: 2, keys: ['ShiftLeft', 'KeyE', 'KeyF'], keys2: ['ShiftRight', 'NumpadDecimal'], mouse: 2, pad: [2, 1, 7], label: 'btn.dash' }],
    sounds: {
      jump: [['sine', 320, 620, 0.13, 0.2]], land: [['sine', 170, 80, 0.09, 0.26], ['noise', 700, 260, 0.07, 0.1]], dash: [['noise', 500, 2400, 0.17, 0.32], ['sine', 260, 520, 0.12, 0.12]],
      hit: [['sine', 210, 70, 0.16, 0.5], ['noise', 1400, 400, 0.09, 0.4], ['triangle', 680, 340, 0.09, 0.16]], boing: [['sine', 190, 540, 0.16, 0.36], ['sine', 540, 250, 0.2, 0.22, 0.14]], beam: [['triangle', 300, 90, 0.2, 0.42], ['noise', 2200, 600, 0.12, 0.34]],
      crack: [['noise', 420, 90, 0.7, 0.55], ['sine', 90, 36, 0.6, 0.45]], out: [['sine', 760, 130, 0.55, 0.22]], card: [['sine', 440, 660, 0.12, 0.14], ['sine', 660, 880, 0.14, 0.12, 0.1]], round: [['triangle', 523, 523, 0.12, 0.26], ['triangle', 784, 784, 0.12, 0.26, 0.11], ['triangle', 1046, 1046, 0.32, 0.26, 0.22]],
    },
    View: SON.View,
    stats: { games: 0, wins: 0, rounds: 0, ko: 0, best: 0, stage: 0, w_petek: 0, w_renk: 0, w_sumo: 0, w_kol: 0 },
    statLine: (app) => app.t('stat.line', { w: app.stats.wins, r: app.stats.rounds, k: app.stats.ko }),
    boards: [{ id: 'wins', mine: (s) => s.wins }, { id: 'rounds', mine: (s) => s.rounds }, { id: 'ko', mine: (s) => s.ko }, { id: 'dayanma', mine: (s) => s.best }],
    achievements: ['first-round', 'first-win', 'champion', 'master-petek', 'master-renk', 'master-sumo', 'master-kol', 'high-ground', 'triple-shove', 'shove-50', 'clean-sweep', 'comeback', 'hard-win', 'online-win', 'endure-5', 'endure-10'],
    help: (app) => [
      [app.t('help.goal'), ['help.goal.1', 'help.goal.2', 'help.goal.3'].map((k) => app.t(k))],
      [app.t('help.types'), SON.TYPES.map((k) => app.t('type.' + k) + ': ' + app.t('type.' + k + '.help'))],
      [app.t('help.controls'), ['help.kb', 'help.pad', 'help.touch', 'help.local'].map((k) => app.t(k))],
      [app.t('help.endless'), [app.t('help.endless.1'), app.t('help.endless.2')]],
    ],
    onEvent, hud: drawHud, onEnd,
    attract() { const s = new SON.Sim({ mode: 'mix', rounds: 7, count: 8, diff: 'normal', seed: (Date.now() & 0xffffff) + 1 }, true); s.order = ['kol', 'renk', 'sumo', 'petek']; s.begin(); s.phase = 'play'; s.pt = 0; return s; },
  };
})();
