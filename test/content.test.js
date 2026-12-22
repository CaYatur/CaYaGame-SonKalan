'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const SON = require('../js/sim.js');
const ROOT = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const tr = JSON.parse(read('locales/tr.json')), en = JSON.parse(read('locales/en.json')), m = JSON.parse(read('cayagame.json')), js = read('js/game.js');

test('iki dilde aynı anahtarlar var, boş metin yok', () => { assert.deepEqual(Object.keys(tr).sort(), Object.keys(en).sort()); for (const o of [tr, en]) for (const [k, v] of Object.entries(o)) assert.ok(String(v).trim(), k); });
test('kodun istediği metinler dosyada', () => {
  const keys = new Set(); for (const x of js.matchAll(/'((?:hud|hint|feed|end|res|col|help|btn|menu|stat|results)\.[\w.]+)'/g)) keys.add(x[1]);
  for (const t of SON.TYPES) keys.add('type.' + t).add('type.' + t + '.rule').add('type.' + t + '.help').add('opt.mode.' + t).add('opt.mode.' + t + '.desc');
  SON.LOOKS.forEach((l, i) => { keys.add('look.' + i); if (l.need) keys.add('look.need.' + l.need[0]); }); m.achievements.forEach((a) => keys.add('ach.' + a.id).add('ach.' + a.id + '.desc')); m.leaderboards.forEach((b) => keys.add('lb.' + b.id));
  assert.deepEqual([...keys].filter((k) => !(k in tr)), []);
});
test('cayagame.json kod ve dosyalarla uyumlu', () => {
  for (const f of [m.entry, m.media.icon, m.media.cover, ...m.media.screenshots, m.identity.defaultAvatar, m.descriptionFiles.tr, m.descriptionFiles.en, ...SON.LOOKS.map((l) => l.img)]) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  for (const a of m.achievements) assert.ok(js.includes(`'${a.id}'`), a.id); for (const b of m.leaderboards) assert.ok(js.includes(`submit('${b.id}'`), b.id);
  assert.ok(m.summary.tr.length <= 200 && m.summary.en.length <= 200 && m.tags.length <= 8);
});
test('sitenin denetleyicisinden (varsa) geçer', { skip: !process.env.GAMECAYADEV_PATH && 'GAMECAYADEV_PATH verilmedi' }, () => {
  const { validate } = require(path.join(process.env.GAMECAYADEV_PATH, 'src/games/manifest.js')), files = new Set();
  (function walk(d) { for (const f of fs.readdirSync(d)) { if (f === '.git' || f === 'node_modules') continue; const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.add(path.relative(ROOT, p).split(path.sep).join('/')); } })(ROOT);
  const r = validate(m, { hasFile: (p) => files.has(p) }); assert.deepEqual(r.errors, []); assert.deepEqual(r.warnings, []);
});
