'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const SON = require('../js/sim.js');
const play = (cfg, before) => { const s = new SON.Sim(cfg, true); if (before) before(s); s.begin(); const len = []; let start = 0, n = 0; while (s.phase !== 'end' && n++ < 120000) { s.step(); for (const e of s.takeEvents()) { if (e.e === 'go') start = s.tick; if (e.e === 'over') len.push((s.tick - start) / 60); } } return { s, len }; };
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.02, `${m}: ${a} / ${b}`);

for (const mode of SON.TYPES) test(`${mode}: her tur 90 saniyeden kısa sürer ve maç biter`, () => {
  for (let i = 0; i < 3; i++) { const r = play({ mode, rounds: 3, count: 8, diff: 'normal', seed: 11 + i * 97 }); assert.equal(r.s.phase, 'end'); assert.equal(r.len.length, 3); r.len.forEach((x) => assert.ok(x < 90, `${x} sn`)); }
});

test('puanlar her turda dağıtılır, sıralama puana göredir', () => {
  const { s } = play({ mode: 'mix', rounds: 5, count: 8, diff: 'hard', seed: 5 }), k = s.ranking();
  for (let i = 1; i < k.length; i++) assert.ok(k[i - 1].score >= k[i].score); assert.ok(k[0].score >= 10);
});

test('hareketsiz oyuncu da turu sonsuza uzatmaz', () => { for (const mode of SON.TYPES) { const r = play({ mode, rounds: 3, count: 4, diff: 'easy', seed: 3 }, (s) => s.addPlayer({ pid: 'me', name: 'A', skin: 0 })); assert.equal(r.s.phase, 'end'); r.len.forEach((x) => assert.ok(x < 90)); } });

test('anlık görüntü: karşı taraf aynı yerden aynı sonuca yürür', () => {
  for (const mode of SON.TYPES) {
    const a = new SON.Sim({ mode, rounds: 3, count: 6, diff: 'normal', seed: 21 }, true); a.addPlayer({ pid: 'me', name: 'A', skin: 0 }); a.begin(); while (a.phase !== 'play') a.step(); for (let i = 0; i < 400 && a.phase === 'play'; i++) a.step();
    const snap = JSON.parse(JSON.stringify(a.snapshot())), b = new SON.Sim(snap.cfg, false); b.apply(snap); assert.ok(b.compatible(snap)); assert.ok(JSON.stringify(snap).length < 4000);
    assert.equal(b.type, a.type); assert.deepEqual([...b.gone], [...a.gone]); a.players.forEach((p, i) => near(b.players[i].x, p.x, mode));
    const p = a.players.find((q) => q.pid === 'me'), q = b.players.find((x) => x.pid === 'me'); if (p.out) continue;
    for (let i = 0; i < 12; i++) { a.setInput('me', [60, 20, i === 3 ? 1 : 0]); b.setInput('me', [60, 20, i === 3 ? 1 : 0]); a.step(); b.step(); } assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.6, mode + ' öngörü uzaklaştı');
  }
});

test('geç gelen bir botun yerini alır, o turu bekler, ayrılanın yerine bot geçer', () => {
  const s = new SON.Sim({ mode: 'sumo', rounds: 3, count: 6, diff: 'normal', seed: 8 }, true); s.addPlayer({ pid: 'me', name: 'A', skin: 0 }); s.begin(); while (s.phase !== 'play') s.step();
  s.addPlayer({ pid: 'b', name: 'B', skin: 1 }); assert.equal(s.players.length, 6); const p = s.players.find((q) => q.pid === 'b'); assert.ok(p.wait); const rn = s.rn; let n = 0; while (s.rn === rn && n++ < 9000) s.step(); assert.ok(!p.wait);
  s.removePlayer('b'); assert.equal(s.players.length, 6); assert.ok(p.bot);
});

test('Dayanma canlar bitince sona erer', () => { const { s } = play({ mode: 'mix', rounds: 1, count: 8, diff: 'normal', seed: 4, endless: true }, (q) => q.addPlayer({ pid: 'me', name: 'A', skin: 0 })); assert.equal(s.phase, 'end'); assert.equal(s.lives, 0); });
