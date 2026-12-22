/* Son Kalan görünümü: dört arena, kürsü, kamera, düşme ve itme etkileri. Simülasyonu yalnız okur. */
(function (root) {
  'use strict';
  const K = root.K, T = root.THREE, SON = root.SON, { TILE, LAYER, HEX, HEXW, hash } = SON;
  const V3 = (x, y, z) => new T.Vector3(x, y, z), UP = V3(0, 1, 0);
  const _m = new T.Matrix4(), _p = V3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _s = V3(), _e = new T.Euler(), _c = new T.Color(), _c2 = new T.Color(), _a = V3(), _f = V3();
  const MARKS = ['#ffe066', '#7ce7ff', '#ff9ad5', '#a7f070'];

  // ------------------------------------------------------------------ geometri yardımcıları
  /** Yalnız konum ve normal kalsın ki parçalar birleşebilsin. */
  const bare = (g) => { if (g.index) g = g.toNonIndexed(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); return g; };
  function tint(g, color, k = 1) { g = bare(g); _c.set(color).multiplyScalar(k); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
  const merge = (l) => T.mergeGeometries(l), join = (l) => T.mergeGeometries(l.map(bare));
  const cyl = (r1, r2, h, s = 24, open = false) => new T.CylinderGeometry(r1, r2, h, s, 1, open);
  /** Pahlı levha: şekil xz düzleminde, üstü y = top. */
  function plate(shape, thick, bevel, top = 0, seg = 2, curve = 8) { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.001, thick - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: curve }); g.rotateX(Math.PI / 2); g.translate(0, top - bevel, 0); return g; }
  function hexShape(r) { const s = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; }
  function wedge(r0, r1, half, gap) { const s = new T.Shape(), a1 = half - gap / r1, a0 = r0 > 0.05 ? half - gap / r0 : 0; s.absarc(0, 0, r1 - gap, -a1, a1, false); if (r0 > 0.05) s.absarc(0, 0, r0 + gap, a0, -a0, true); else s.lineTo(0, 0); s.closePath(); return s; }
  function gear(r, teeth, depth) { const s = new T.Shape(); for (let i = 0; i < teeth; i++) for (const [o, q] of [[-0.3, r], [-0.18, r + depth], [0.18, r + depth], [0.3, r]]) { const a = (i + o) / teeth * Math.PI * 2; s[i === 0 && o === -0.3 ? 'moveTo' : 'lineTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); for (let i = 0; i < 6; i++) { const h = new T.Path(), a = i / 6 * Math.PI * 2; h.absarc(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.2, 0, Math.PI * 2, true); s.holes.push(h); } return s; }

  // ------------------------------------------------------------------ simgeler
  function symbolPath(g, name, x, y, r) {
    g.beginPath();
    if (name === 'circle') g.arc(x, y, r * 0.86, 0, 7);
    if (name === 'square') { const q = r * 0.76; g.roundRect(x - q, y - q, q * 2, q * 2, r * 0.2); }
    if (name === 'triangle') { for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.0944; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + r * 0.14 + Math.sin(a) * r); } g.closePath(); }
    if (name === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r * 1.04; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + r * 0.06 + Math.sin(a) * q); } g.closePath(); }
    if (name === 'heart') { g.moveTo(x, y + r * 0.88); g.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.85, y - r * 1.15, x, y - r * 0.42); g.bezierCurveTo(x + r * 0.85, y - r * 1.15, x + r * 1.5, y - r * 0.1, x, y + r * 0.88); g.closePath(); }
  }
  /** Oyuncak ağaç: kalın gövde, üç yumuşak top. */
  function toyTree(leaf, s = 1, seed = 0) {
    const g = new T.Group(), b = (r, x, y, z, k) => tint(new T.SphereGeometry(r, 32, 22).scale(1, 0.92, 1).translate(x, y, z), leaf, k), m = K.mesh(merge([tint(cyl(0.13, 0.2, 1.1, 20).translate(0, 0.5, 0), '#a9765a'), b(0.72, 0, 1.55, 0, 1), b(0.5, 0.48, 1.25, 0.18, 0.93), b(0.46, -0.46, 1.32, -0.1, 0.97)]), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.7, clearcoat: 0.12 }));
    g.add(m); g.scale.setScalar(s); g.rotation.y = seed * 2.4; return g;
  }
  const icons = {};
  /** Gösterge için simge resmi (data URL). */
  function symbolIcon(i, color) { const k = i + color; if (!icons[k]) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = color; g.strokeStyle = color; g.lineJoin = 'round'; g.lineWidth = 7; symbolPath(g, SON.SYMBOLS[i], 48, 48, 36); g.fill(); g.stroke(); icons[k] = c.toDataURL(); } return icons[k]; }

  // ------------------------------------------------------------------ kıyafet parçaları: her kıyafette bir iki iri, temiz hacim
  function dress(h, look) {
    const st = (o) => new T.MeshPhysicalMaterial(Object.assign({ vertexColors: true, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45 }, o)), add = (par, list, m) => { const x = K.mesh(merge(list), m || st()); x.castShadow = false; par.add(x); return x; };
    const ball = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => tint(new T.SphereGeometry(r, 24, 16).scale(sx, sy, sz).translate(x, y, z), c);
    const X = look.extra, H = h.head, B = h.hip;
    if (X === 'propeller') { add(H, [ball(0.045, 0, 0.625, 0, '#ffd166')]); const p = add(H, [-1, 1].map((s) => tint(K.rbox(0.26, 0.022, 0.1, 0.011).rotateX(s * 0.28).translate(s * 0.15, 0, 0), '#ffd166'))); p.position.y = 0.675; h.spin = p; }
    if (X === 'pack') add(B, [tint(K.rbox(0.2, 0.36, 0.38, 0.09).translate(-0.31, 0.25, 0), '#ffb03a'), tint(K.rbox(0.1, 0.16, 0.26, 0.045).translate(-0.42, 0.18, 0), '#ffd166')]);
    if (X === 'frog') for (const s of [-1, 1]) add(H, [ball(0.125, 0.08, 0.6, s * 0.17, look.shirt), ball(0.09, 0.135, 0.62, s * 0.18, '#fdfff5'), ball(0.045, 0.205, 0.63, s * 0.185, '#16181d', 0.5)], st({ roughness: 0.3 }));
    if (X === 'bunny') { h.ears = [-1, 1].map((s) => { const e = add(H, [tint(new T.CapsuleGeometry(0.075, 0.26, 8, 20).scale(0.62, 1, 1).translate(0, 0.19, 0), '#ffffff'), tint(new T.CapsuleGeometry(0.04, 0.21, 8, 16).scale(0.4, 1, 1).translate(0.036, 0.19, 0), '#ff9ecb')]); e.position.set(-0.03, 0.53, s * 0.13); e.rotation.x = s * 0.18; return e; }); add(B, [ball(0.095, -0.27, 0.02, 0, '#ffffff')]); }
    if (X === 'bee') { add(H, [-1, 1].flatMap((s) => [tint(cyl(0.014, 0.014, 0.16, 10).rotateX(s * 0.35).translate(0.05, 0.64, s * 0.12), '#2b2b35'), ball(0.045, 0.05, 0.73, s * 0.15, '#ffc62e')])); h.wings = [-1, 1].map((s) => { const w = K.mesh(new T.SphereGeometry(0.22, 24, 14).scale(0.14, 1.1, 0.7).translate(0, 0.14, s * 0.12), new T.MeshPhysicalMaterial({ color: '#eaf8ff', roughness: 0.15, transparent: true, opacity: 0.7, clearcoat: 1 }), -0.27, 0.3, s * 0.06, false); B.add(w); return w; }); }
    if (X === 'wizard') { const pts = [], n = 14; for (let i = 0; i <= n; i++) pts.push(new T.Vector2(0.3 * Math.pow(1 - i / n, 0.85) + 0.02, i / n * 0.55)); pts.push(new T.Vector2(0.0001, 0.57)); const g = new T.LatheGeometry(pts, 36), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) - y * y * 0.55); } g.computeVertexNormals(); const w = add(H, [tint(g, '#6d3fe0'), tint(new T.TorusGeometry(0.33, 0.085, 14, 44).rotateX(Math.PI / 2).scale(1, 0.4, 1.02), '#6d3fe0'), tint(new T.TorusGeometry(0.29, 0.032, 12, 40).rotateX(Math.PI / 2).translate(0, 0.055, 0), '#ffd166')], st({ side: T.DoubleSide })); w.position.set(-0.03, 0.46, 0); w.rotation.z = 0.14; }
    if (X === 'astro') { const g = K.mesh(new T.SphereGeometry(0.44, 36, 24), new T.MeshPhysicalMaterial({ color: '#cfe9ff', roughness: 0.04, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false }), 0, 0.31, 0, false); g.renderOrder = 3; H.add(g); add(H, [tint(new T.TorusGeometry(0.2, 0.05, 14, 40).rotateX(Math.PI / 2).translate(0, -0.035, 0), '#ff8a3d')]); add(B, [tint(K.rbox(0.2, 0.38, 0.4, 0.09).translate(-0.32, 0.25, 0), '#dfe6ef')]); }
    if (X === 'cape') { const g = new T.PlaneGeometry(0.62, 0.74, 8, 10); g.rotateY(-Math.PI / 2); g.translate(0, -0.37, 0); const c = K.mesh(g, new T.MeshStandardMaterial({ color: '#d92638', roughness: 0.7, side: T.DoubleSide }), -0.2, 0.43, 0, false); B.add(c); h.cape = c; h.cape0 = g.attributes.position.array.slice(); add(B, [tint(new T.TorusGeometry(0.19, 0.045, 14, 36).rotateX(Math.PI / 2).translate(0, 0.44, 0), '#ffd84d')]); }
  }
  function makeHuman(i) {
    const l = SON.LOOKS[i % SON.LOOKS.length], h = new K.Human({ shirt: l.shirt, shirt2: l.extra === 'bee' ? '#2b2b35' : l.sock, pattern: l.extra === 'bee' ? 'hoops' : 'plain', shorts: l.shorts, sock: l.sock, shoe: l.extra === 'astro' ? '#ff8a3d' : '#f7f8fb', skin: [0, 2, 0, 0, 1, 1, 0, 2][i % 8], hair: l.hair, hat: l.hat, style: l.style, gloves: l.extra === 'astro' ? '#ffffff' : l.extra === 'bee' ? '#2b2b35' : undefined, sleeve: l.extra === 'astro' ? 'long' : 'short' });
    // Gölgeyi yalnız büyük parçalar düşürsün: çizim sayısı azalır.
    h.g.traverse((m) => { m.castShadow = false; }); const cast = (m) => { m.castShadow = true; }; cast(h.hip.children[0]); cast(h.head.children[0]); for (const a of h.arms) cast(a.e.children[0]); for (const l of h.legs) { cast(l.children[0]); cast(l.e.children[0]); }
    dress(h, l); return h;
  }

  // ------------------------------------------------------------------ sanat yönetimi: her tür için gök ve ışık
  const SKY = {
    petek: { top: '#3d6fd0', bottom: '#ffe2c6', ground: '#b9b6dc', sun: [-0.55, 0.66, 0.42], sunColor: '#ffe2b8', sunPower: 3.1, clouds: 0.45, cloudColor: '#fff6ee', hemiSky: '#fff0e4', hemiGround: '#8f7f9c', hemi: 0.55, env: 0.85, range: 17, fog: [70, 280], fogColor: '#d9cfe0', grade: { exposure: 0.98, saturation: 1.04, contrast: 0.2 } },
    renk: { top: '#1f7fe0', bottom: '#c9f0ff', ground: '#8fd3ee', sun: [0.5, 0.85, 0.4], sunColor: '#fff3d8', sunPower: 3.3, clouds: 0.42, hemiSky: '#dff3ff', hemiGround: '#7d8a9a', hemi: 0.4, env: 0.85, range: 16, fog: [70, 300], fogColor: '#c3ecff', grade: { exposure: 0.95, saturation: 1.04, contrast: 0.24 } },
    sumo: { top: '#2f86c4', bottom: '#fff0e0', ground: '#8fcbd6', sun: [0.62, 0.66, -0.3], sunColor: '#ffe0bd', sunPower: 3.2, clouds: 0.4, hemiSky: '#fff3ea', hemiGround: '#8c8a90', hemi: 0.55, env: 0.85, range: 16, fog: [70, 260], fogColor: '#cfe6e6', grade: { exposure: 0.98, saturation: 1.04, contrast: 0.2 } },
    kol: { top: '#3b3fa8', bottom: '#ffc3cf', ground: '#8f7fd0', sun: [-0.5, 0.62, 0.5], sunColor: '#ffe0d2', sunPower: 2.7, clouds: 0.45, cloudColor: '#ffe1ea', stars: 0.6, hemiSky: '#e2dcff', hemiGround: '#6d5fa0', hemi: 0.6, env: 0.85, range: 16, fog: [70, 260], fogColor: '#c9a9dc', grade: { exposure: 0.98, saturation: 1.02, contrast: 0.2, bloom: 0.3 } },
    end: { top: '#2f7fe6', bottom: '#ffe9c9', ground: '#a9d8ea', sun: [0.45, 0.62, 0.65], sunColor: '#ffe3b0', sunPower: 3.4, clouds: 0.45, hemi: 0.45, env: 0.85, range: 11, fog: [60, 260], fogColor: '#e9e6da', grade: { exposure: 1, saturation: 1.04, contrast: 0.24 } },
  };
  const CAM = { petek: { d: 15, a: 0.86, c: 0.12 }, renk: { d: 17.5, a: 0.74, c: 0.42 }, sumo: { d: 16.5, a: 0.74, c: 0.4 }, kol: { d: 16.5, a: 0.76, c: 0.5 } }, NEAR = 9;

  /** Düşen parça: hızlanarak iner, yana yatar, sonunda küçülüp kaybolur. */
  function fallPose(x, y, z, t, seed, out) {
    const tx = hash(seed, 1) - 0.5, tz = hash(seed, 2) - 0.5, k = Math.max(0, 1 - Math.max(0, t - 0.75) / 0.45);
    _e.set(tx * t * 2.6, 0, tz * t * 2.6); return out.compose(_p.set(x, y - 11 * t * t, z), _q.setFromEuler(_e), _s.setScalar(k));
  }

  class View {
    constructor(stage, app) { this.stage = stage; this.app = app; this.humans = new Map(); this.t = 0; }
    /** Aynı cihazdaki herkes tek kamerada: mes yerel oyuncuların listesi. */
    setSim(sim, me, mes) {
      this.sim = sim; this.me = me; this.mes = (mes && mes.length ? mes : [me]).filter(Boolean); if (this.stage.views !== 1) this.stage.split(1);
      this.C = { f: V3(0, 0, 0), d: 20, a: 0.8, y: 0, init: false }; this.spec = 0; this.pb = 0; this.lay = [1, 1, 1]; this.key = ''; this.sync();
    }
    yaw() { return 0; }
    locals() { return this.mes.map((id) => this.sim.players.find((p) => p.pid === id)).filter(Boolean); }
    /** Kameranın çerçevelediği oyuncular: oynayan yereller, hepsi elendiyse izlenen kişi. */
    watched() {
      const S = this.sim, L = this.locals(), on = L.filter((p) => !p.out && !p.wait); if (on.length || !L.length) return on;
      const live = S.players.filter((q) => !q.out); if (!live.length) return L.slice(0, 1); let s = live.find((q) => q.id === this.spec);
      if (!s) { s = live.find((q) => q.id === L[0].lh) || live[0]; this.spec = s.id; } return [s];
    }
    sync() { const S = this.sim, end = S.phase === 'end', key = end ? 'end' : S.rn + S.type + S.rs; if (key === this.key || !S.A) return; this.key = key; this.build(end ? 'end' : S.type); }
    get idle() { const p = this.sim.phase; return p === 'intro' || p === 'count'; }

    // ------------------------------------------------------------------ sahne
    build(kind) {
      this.kind = kind; this.born = 0; this.upd = []; this.scene = this.stage.reset(SKY[kind]); this.A = this.sim.A; this.bump = null; this.layers = null;
      this.pool = []; for (let i = 0; i < 12; i++) { const r = new T.Mesh(new T.RingGeometry(0.72, 1, 40), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); r.rotation.x = -Math.PI / 2; r.visible = false; r.renderOrder = 4; this.scene.add(r); this.pool.push({ m: r, t: 9, life: 1, s: 1 }); }
      this.mark = this.mes.map((_, i) => { const g = new T.Group(), c = MARKS[i % 4], a = K.ring(new T.Color(c).multiplyScalar(1.5), 0.52, 0.62, 0.95), b = K.ring(c, 0.62, 0.86, 0.22); a.renderOrder = b.renderOrder = 3; g.add(a, b); g.tip = new T.Mesh(new T.ConeGeometry(0.13, 0.2, 4).rotateX(Math.PI), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.4) })); this.scene.add(g, g.tip); g.visible = g.tip.visible = false; return g; });
      this['build_' + kind](); this.C.init = false; this.lay = [1, 1, 1];
    }
    add(m) { this.scene.add(m); return m; }
    sky(spots, o) { this.add(K.clouds(spots, o)); }
    islands(list, o) { for (const [x, y, z, r, seed] of list) { const g = K.island(r, Object.assign({ seed, trees: 3 }, o)); g.position.set(x, y, z); g.traverse((n) => { n.castShadow = false; }); this.add(g); this.upd.push(() => { g.position.y = y + Math.sin(this.t * 0.35 + seed * 1.7) * 0.35; }); } }
    /** Alttaki bulut denizi. */
    sea(y, size, o) { const s = []; for (let i = 0; i < 20; i++) { const a = i * 2.399, d = 6 + Math.sqrt(i) * 8.5; s.push([Math.cos(a) * d, y + hash(i, 5) * 2.4, Math.sin(a) * d - 6, size * (0.8 + hash(i, 6) * 0.7)]); } this.sky(s, Object.assign({ opacity: 0.42, puffs: 9 }, o)); }

    build_petek() {
      const A = this.A, G = A.grid.list, R = HEX * 0.965, cols = [['#ffc65c', '#ffd27a', '#ffb947'], ['#ff8d80', '#ff9f92', '#fb7c72'], ['#5fcbbd', '#7ad8ca', '#49bdae']];
      const geo = merge([tint(plate(hexShape(R), 0.46, 0.1, 0, 4), '#ffffff', 0.9), tint(plate(hexShape(R * 0.72), 0.03, 0.012, 0.012), '#ffffff', 1.08)]);
      const C = A.R * HEXW + 1.55, corner = (i) => [Math.cos(i * Math.PI / 3) * C, Math.sin(i * Math.PI / 3) * C];
      this.layers = [0, 1, 2].map((L) => {
        const grp = new T.Group(); this.add(grp); const m = K.pbr('plastic', '#ffffff', { world: 0.3, bump: 0.12, vertexColors: true, clearcoat: 0.5, clearcoatRoughness: 0.3, transparent: true }), im = new T.InstancedMesh(geo, m, G.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(T.DynamicDrawUsage); grp.add(im);
        const base = G.map((g, i) => new T.Color(cols[L][(g.q - g.r + 60) % 3]).multiplyScalar(0.94 + hash(i, L, 4) * 0.1)); G.forEach((g, i) => { im.setMatrixAt(i, _m.makeTranslation(g.x, -LAYER * L, g.z)); im.setColorAt(i, base[i]); });
        // Çerçeve: altı kiriş, köşe başlıkları, fenerler ve alt kata inen sütunlar.
        const gold = [], dark = [], lamp = [], y = -LAYER * L - 0.2;
        for (let i = 0; i < 6; i++) {
          const [x, z] = corner(i), [x2, z2] = corner(i + 1), a = Math.atan2(z2 - z, x2 - x), put = (g, dy = 0) => g.rotateY(-a).translate((x + x2) / 2, y + dy, (z + z2) / 2);
          dark.push(put(K.rbox(C, 0.42, 0.5, 0.16))); dark.push(cyl(0.62, 0.52, 0.62, 40).translate(x, y, z)); gold.push(new T.TorusGeometry(0.6, 0.05, 12, 40).rotateX(Math.PI / 2).translate(x, y + 0.3, z));
          lamp.push(new T.SphereGeometry(0.34, 28, 20).translate(x, y + 0.5, z)); const h = L < 2 ? LAYER - 0.9 : 7; dark.push(cyl(0.17, 0.17, h, 20).translate(x, y - h / 2 - 0.3, z));
        }
        const mg = new T.MeshStandardMaterial({ color: '#e7ad4c', metalness: 1, roughness: 0.28, transparent: true }), md = K.pbr('paint', '#fff1dc', { world: 0.4, clearcoat: 0.4, transparent: true }), ml = new T.MeshStandardMaterial({ color: '#fff1cf', emissive: '#ffb347', emissiveIntensity: 2.1, transparent: true });
        grp.add(K.mesh(join(gold), mg), K.mesh(join(dark), md), K.mesh(join(lamp), ml, 0, 0, 0, false)); return { grp, im, base, mats: [m, mg, md, ml], fall: new Map(), hot: new Set(), gone: new Uint8Array(G.length), op: 1 };
      });
      const isl = K.island(12, { seed: 11, trees: 0, depth: 13, grass: '#a9c46c', rock: '#c9a493', rock2: '#8f7280' }); isl.position.y = -LAYER * 2 - 9; this.add(isl);
      this.islands([[-34, -9, -34, 7, 3], [36, -4, -40, 6, 5], [6, -13, -58, 11, 8]], { grass: '#a9c46c', leaf: '#f0a25a', rock: '#c9a493', rock2: '#8f7280' });
      this.sea(-26, 9, { lit: '#fff6ee', shade: '#c9b4d6' }); this.sky([[-40, 3, -70, 11], [34, 8, -84, 14], [0, 14, -110, 18], [-70, 12, -50, 12]], { lit: '#fff8f0', shade: '#cdbbdc', opacity: 0.5 });
      this.upd.push((dt) => this.tickPetek(dt));
    }
    tickPetek(dt) {
      const S = this.sim, A = this.A, G = A.grid.list, n = A.n; if (S.gone.length !== n * 3) return;
      this.layers.forEach((L, l) => {
        let dm = false, dc = false; const off = l * n, top = -LAYER * l, rest = (i) => { L.im.setMatrixAt(i, _m.makeTranslation(G[i].x, top, G[i].z)); L.im.setColorAt(i, L.base[i]); dm = dc = true; };
        for (let i = 0; i < n; i++) if (S.gone[off + i] !== L.gone[i]) {
          L.gone[i] = S.gone[off + i]; L.hot.delete(i); rest(i);
          if (L.gone[i]) { L.fall.set(i, 0); if (hash(i, S.tick) < 0.5) this.stage.puff(G[i].x, top - 0.2, G[i].z, { n: 2, size: 0.7, color: '#ffe2c0', alpha: 0.28, life: 0.6 }); } else L.fall.delete(i);
        }
        for (const [k, t] of S.act) if (k >= off && k < off + n) {
          const i = k - off, u = K.clamp(1 - t / 50, 0, 1), w = 0.025 + u * 0.03; L.hot.add(i);
          _e.set((hash(i, S.tick) - 0.5) * w, 0, (hash(i, S.tick, 2) - 0.5) * w); L.im.setMatrixAt(i, _m.compose(_p.set(G[i].x + (hash(i, S.tick, 3) - 0.5) * w * 1.5, top - 0.03 - u * 0.05, G[i].z), _q.setFromEuler(_e), _s.setScalar(1)));
          L.im.setColorAt(i, _c.copy(L.base[i]).lerp(_c2.setRGB(2.1, 0.62, 0.3), 0.3 + u * 0.6)); dm = dc = true;
        }
        for (const i of L.hot) if (!S.act.has(off + i)) { L.hot.delete(i); if (!L.gone[i]) rest(i); }
        for (const [i, t] of L.fall) { const q = t + dt; dm = true; if (q > 1.3) { L.fall.delete(i); L.im.setMatrixAt(i, _m.makeScale(0, 0, 0)); } else { L.fall.set(i, q); L.im.setMatrixAt(i, fallPose(G[i].x, top - 0.08, G[i].z, q, i + off, _m)); } }
        if (dm) L.im.instanceMatrix.needsUpdate = true; if (dc) L.im.instanceColor.needsUpdate = true;
        // Alt kattaysan üst katlar silikleşir.
        const o = this.lay[l]; if (Math.abs(L.op - o) > 0.004) { L.op = o; const solid = o > 0.98; L.mats.forEach((m) => { m.opacity = o; m.depthWrite = solid; }); L.grp.children.forEach((c, k) => { c.castShadow = solid && k < 3; c.renderOrder = solid ? 0 : 2; }); }
      });
    }

    build_renk() {
      const A = this.A, N = A.N, H = A.half, n = N * N, body = merge([tint(K.rbox(1.93, 0.5, 1.93, 0.13, 3).translate(0, -0.25, 0), '#ffffff')]);
      this.tm = new T.InstancedMesh(body, K.pbr('plastic', '#ffffff', { world: 0.3, bump: 0.1, vertexColors: true, clearcoat: 0.6, clearcoatRoughness: 0.25 }), n); this.tm.castShadow = this.tm.receiveShadow = true; this.tm.frustumCulled = false; for (let i = 0; i < n; i++) this.tm.setColorAt(i, _c.set('#fff')); this.add(this.tm);
      this.sym = SON.SYMBOLS.map((s) => {
        const tex = K.canvasTex(128, 128, (g) => { g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 9; symbolPath(g, s, 64, 64, 34); g.fill(); g.shadowColor = 'transparent'; g.stroke(); });
        const im = new T.InstancedMesh(new T.PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2).translate(0, 0.008, 0), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), n); im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.renderOrder = 1; this.add(im); return im;
      });
      this.tile = Array.from({ length: n }, () => ({ s: 1, t: 9 }));
      // Taşıyıcı çerçeve: beyaz gövde, parlak dikiş, köşe kuleleri.
      const w = H * 2 + 1.3, fr = [], tr = [], lt = [];
      for (let i = 0; i < 4; i++) { const r = (g) => g.rotateY(i * Math.PI / 2), q = H + 0.42; fr.push(r(K.rbox(w + 0.6, 0.62, 0.6, 0.14).translate(0, -0.34, q)), r(cyl(0.62, 0.74, 1.1, 28).translate(q, -0.5, q))); tr.push(r(K.rbox(w - 0.5, 0.1, 0.12, 0.04).translate(0, -0.36, H + 0.72)), r(new T.TorusGeometry(0.66, 0.06, 10, 32).rotateX(Math.PI / 2).translate(q, -0.1, q)), r(cyl(0.3, 0.52, 2.2, 20).translate(q, -2.1, q))); lt.push(r(K.rbox(w - 0.9, 0.035, 0.09, 0.015).translate(0, -0.015, q)), r(new T.SphereGeometry(0.4, 24, 12, 0, 6.29, 0, 1.4).translate(q, 0.05, q))); }
      this.add(K.mesh(join(fr), K.pbr('paint', '#f6f4ef', { world: 0.3, bump: 0.15, clearcoat: 0.5, clearcoatRoughness: 0.3 }))); this.add(K.mesh(join(tr), K.pbr('paint', '#5b6b88', { world: 0.3, bump: 0.15, clearcoat: 0.4 })));
      this.seam = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.8 }); this.add(K.mesh(join(lt), this.seam, 0, 0, 0, false, false));
      // Büyük ekranlar
      this.cv = document.createElement('canvas'); this.cv.width = 768; this.cv.height = 336; this.ct = new T.CanvasTexture(this.cv); this.ct.colorSpace = T.SRGBColorSpace; this.ct.anisotropy = 8; this.cvKey = '';
      const sm = new T.MeshBasicMaterial({ map: this.ct, color: new T.Color(1.12, 1.12, 1.12) }), shell = K.pbr('paint', '#f6f4ef', { world: 0.3, bump: 0.15, clearcoat: 0.5 }), chrome = shell;
      for (const [x, z, a] of [[-H - 5.6, -H * 0.62, 0.8], [H + 5.6, -H * 0.62, -0.8]]) { const g = new T.Group(), f = new T.Group(); g.position.set(x, 0.1, z); g.rotation.y = a; f.rotation.x = -0.16; g.add(f); f.add(new T.Mesh(new T.PlaneGeometry(9.6, 4.2), sm), K.mesh(K.rbox(10.5, 5.1, 0.7, 0.3, 4), shell, 0, 0, -0.37), K.mesh(join([cyl(0.34, 0.34, 5, 24).translate(0, -4.6, -0.4), cyl(0.9, 1, 0.4, 32).translate(0, -6.6, -0.4)]), chrome)); this.add(g); const i = K.island(4.6, { seed: 20 + Math.round(Math.abs(x)), trees: 2, treeScale: 0.8, depth: 6 }); i.position.set(x - Math.sin(a) * 0.8, -6.4, z - Math.cos(a) * 0.8); this.add(i); }
      this.islands([[-36, -8, -40, 8, 3], [38, -5, -46, 7, 4], [2, -10, -66, 12, 6]], { leaf: '#5cae4a' });
      this.sea(-17, 9, { lit: '#ffffff', shade: '#a9d5f0' }); this.sky([[-46, 4, -74, 12], [40, 7, -88, 14], [-4, 12, -120, 18]], { lit: '#ffffff', shade: '#b4d6f0', opacity: 0.5 });
      this.upd.push((dt) => this.tickRenk(dt));
    }
    tickRenk(dt) {
      const S = this.sim, A = this.A, N = A.N, c = SON.colorAt(A, this.idle ? 0 : S.rt), map = A.maps[c.c.k], cnt = [0, 0, 0, 0, 0], call = c.ph === 'call', warn = call ? K.clamp(1 - c.left / 40, 0, 1) : 0, pulse = 0.5 + 0.5 * Math.sin(this.t * 9);
      for (let i = 0; i < N * N; i++) {
        const Q = this.tile[i], col = map[i], me = col === c.c.color, ok = c.ph !== 'drop' || (!c.c.last && me), x = (i % N + 0.5) * TILE - A.half, z = (Math.floor(i / N) + 0.5) * TILE - A.half;
        if (Boolean(Q.s) !== ok) { Q.s = ok ? 1 : 0; Q.t = ok ? -hash(i, c.c.k) * 0.14 : 0; } Q.t += dt;
        if (ok) { const r = K.clamp(Q.t / 0.24, 0, 1), e = 1 - Math.pow(1 - r, 3), sh = me ? 0 : warn * 0.035; _e.set((hash(i, S.tick) - 0.5) * sh, 0, (hash(i, S.tick, 2) - 0.5) * sh); _m.compose(_p.set(x, (e - 1) * 2.4 - (me ? 0 : warn * 0.05), z), _q.setFromEuler(_e), _s.setScalar(0.4 + e * 0.6)); }
        else if (Q.t < 1.3) fallPose(x, -0.05, z, Q.t, i + c.c.k * 99, _m); else _m.makeScale(0, 0, 0);
        this.tm.setMatrixAt(i, _m); _c.set(SON.COLORS[col]); if (me && (call || (c.ph === 'drop' && ok))) _c.multiplyScalar(1.05 + pulse * 0.35); else if (call) _c.multiplyScalar(1 - warn * 0.32); this.tm.setColorAt(i, _c);
        this.sym[col].setMatrixAt(cnt[col]++, _m);
      }
      this.tm.instanceMatrix.needsUpdate = this.tm.instanceColor.needsUpdate = true; this.sym.forEach((m, i) => { m.count = cnt[i]; m.instanceMatrix.needsUpdate = true; });
      this.seam.emissive.lerp(_c.set(call || c.ph === 'drop' ? SON.COLORS[c.c.color] : '#ffffff'), Math.min(1, dt * 10));
      const key = c.ph + c.c.k + (call ? '/' + Math.ceil(c.left / 6) : ''); if (key !== this.cvKey) { this.cvKey = key; this.drawScreen(c); }
    }
    drawScreen(c) {
      const g = this.cv.getContext('2d'), w = 768, h = 336, on = c.ph === 'call' || c.ph === 'drop';
      if (on) { const col = SON.COLORS[c.c.color], sy = SON.SYMBOLS[c.c.color], gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 460); gr.addColorStop(0, col); gr.addColorStop(1, '#' + _c.set(col).multiplyScalar(0.45).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalAlpha = 0.13; g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { symbolPath(g, sy, 40 + (i % 7) * 115, 60 + Math.floor(i / 7) * 215, 30); g.fill(); } g.globalAlpha = 1; symbolPath(g, sy, w / 2, h / 2 - 14, 98); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.roundRect(60, h - 46, w - 120, 22, 11); g.fill(); g.fillStyle = '#fff'; const k = c.ph === 'call' ? c.left / c.c.call : 0; if (k > 0.02) { g.beginPath(); g.roundRect(60, h - 46, (w - 120) * k, 22, 11); g.fill(); } }
      else { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#24304f'); gr.addColorStop(1, '#121a30'); g.fillStyle = gr; g.fillRect(0, 0, w, h); SON.COLORS.forEach((q, i) => { g.fillStyle = q; symbolPath(g, SON.SYMBOLS[i], 128 + i * 128, h / 2, 42); g.fill(); }); }
      g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); this.ct.needsUpdate = true;
    }

    /** Halka halka küçülen yuvarlak platform. */
    ringFloor(o) {
      const A = this.A, SEG = 12, R = A.rings.concat(0), half = Math.PI / SEG; this.disc = A.rings.map((r1, i) => {
        const r0 = R[i + 1], s = o.style(i), parts = [tint(plate(wedge(r0, r1, half, 0.012), o.thick, 0.05, 0, 3, 6), s.top)];
        const off = o.stagger ? (i % 2) * half : 0, im = new T.InstancedMesh(merge(parts), o.mat, SEG); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; for (let k = 0; k < SEG; k++) { im.setMatrixAt(k, _m.makeRotationY(k / SEG * Math.PI * 2 + off)); im.setColorAt(k, _c.setScalar(0.95 + hash(i, k) * 0.09)); } this.add(im); return { im, t: -1, i, r: (r0 + r1) / 2, off };
      });
      this.upd.push((dt) => {
        const S = this.sim, rt = this.idle ? 0 : S.rt, nx = SON.nextShrink(A, rt);
        for (const D of this.disc) {
          const at = A.times[D.i];
          if (rt >= at) {
            if (D.t < 0) { D.t = 0; if (rt - at < 20) { this.stage.shake(0.35); this.app.sound.play('crack', 0.8); for (let k = 0; k < 12; k++) this.stage.puff(Math.cos(k * 0.524) * D.r, -0.2, Math.sin(k * 0.524) * D.r, { n: 2, size: 1.1, color: o.dust, alpha: 0.35, life: 1 }); } }
            if (D.t < 2) { D.t += dt; for (let k = 0; k < SEG; k++) { const a = k / SEG * Math.PI * 2 + D.off, t = Math.max(0, D.t - hash(k, D.i) * 0.16), cs = Math.cos(a), sn = Math.sin(a); _q.setFromAxisAngle(UP, a); _q2.setFromAxisAngle(_a.set(sn, 0, cs), -t * (0.5 + hash(k, 3) * 0.8)); D.im.setMatrixAt(k, _m.compose(_p.set(cs * t * 1.2, -10 * t * t, -sn * t * 1.2), _q2.multiply(_q), _s.setScalar(Math.max(0, 1 - Math.max(0, t - 0.9) / 0.6)))); } D.im.instanceMatrix.needsUpdate = true; }
          } else if (nx >= 0 && nx < 130 && at === rt + nx) {
            const u = 1 - nx / 130, bl = 0.5 + 0.5 * Math.sin(this.t * (8 + u * 14)), w = 0.012 * u; for (let k = 0; k < SEG; k++) { _m.makeRotationY(k / SEG * Math.PI * 2 + D.off); _m.setPosition((hash(k, S.tick) - 0.5) * w * 3, -u * 0.05 + (hash(k, S.tick, 2) - 0.5) * w * 2, (hash(k, S.tick, 4) - 0.5) * w * 3); D.im.setMatrixAt(k, _m); D.im.setColorAt(k, _c.setScalar(1).lerp(_c2.set(o.hot).multiplyScalar(1.7), bl * (0.25 + u * 0.55))); } D.im.instanceColor.needsUpdate = D.im.instanceMatrix.needsUpdate = true;
          }
        }
      });
    }

    build_sumo() {
      const A = this.A, clay = ['#f6e2bf', '#ec8f78'];
      this.ringFloor({ thick: 0.62, dust: '#e8cfa4', hot: '#ff5a3c', mat: K.pbr('plastic', '#ffffff', { world: 0.3, bump: 0.15, vertexColors: true, clearcoat: 0.2, clearcoatRoughness: 0.5 }), style: (i) => ({ top: clay[i % 2] }) });
      // Saman ip: en dıştaki sağlam halkayı sarar.
      const rm = K.pbr('fabric', '#f2dfb0', { repeat: [60, 1], bump: 2.5 }), ropes = A.rings.slice(0, 6).map((r) => { const pts = []; for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; pts.push(V3(Math.cos(a) * (r - 0.02), 0, Math.sin(a) * (r - 0.02))); } const m = K.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 160, 0.13, 10, true), rm, 0, -0.24, 0); this.add(m); return m; });
      this.upd.push(() => { const i = this.idle ? 0 : A.times.filter((t) => this.sim.rt >= t).length; ropes.forEach((m, k) => { m.visible = k === i; }); });
      // Tamponlar: kırmızı beyaz yaylı mantarlar
      const pr = [[0.0001, 1.12], [0.3, 1.11], [0.56, 1.0], [0.72, 0.78], [0.75, 0.55], [0.66, 0.46], [0.42, 0.42], [0.36, 0.2], [0.5, 0.06], [0.58, 0.0]].reverse().map((p) => new T.Vector2(p[0], p[1])), cm = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12 }), gm = new T.MeshStandardMaterial({ color: '#f1b63f', metalness: 1, roughness: 0.25 });
      this.bump = A.bump.map(() => {
        const g = new T.Group(), cap = tint(new T.LatheGeometry(new T.CatmullRomCurve3(pr.map((p) => V3(p.x, p.y, 0))).getPoints(34).map((p) => new T.Vector2(Math.max(0.0001, p.x), p.y)), 44), '#e23b34'), P = cap.attributes.position, C = cap.attributes.color;
        for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3; if (y < 0.45 || y > 1.05 || (y > 0.52 && y < 0.62)) { _c.set(y < 0.45 ? '#f0dcb4' : '#fff6e6'); for (let k = 0; k < 3; k++) C.setXYZ(i + k, _c.r, _c.g, _c.b); } }
        g.add(K.mesh(cap, cm), K.mesh(new T.TorusGeometry(0.735, 0.05, 12, 48).rotateX(Math.PI / 2).translate(0, 0.68, 0), gm)); g.hit = 0; g.s = 1; this.add(g); return g;
      });
      this.upd.push((dt) => { const l = SON.bumpers(A, this.idle ? 0 : this.sim.rt); this.bump.forEach((g, i) => { if (l[i]) g.position.set(l[i].x, 0, l[i].z); g.hit = Math.max(0, g.hit - dt * 4); g.s = l[i] ? 1 : Math.max(0, g.s - dt * 3); g.visible = g.s > 0; g.scale.set(g.s * (1 + g.hit * 0.18), g.s * (1 - g.hit * 0.25), g.s * (1 + g.hit * 0.18)); g.rotation.y += dt * 0.7; }); });
      // Altındaki kaya ada, kapılar ve kiraz ağaçları
      const pink = { leaf: '#f59ab8', grass: '#8fb65a', rock: '#9c7a68', rock2: '#5f4a4c' }, isl = K.island(9, Object.assign({}, pink, { seed: 4, trees: 0, depth: 12 })); isl.position.y = -4.2; this.add(isl);
      const col = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; col.push(cyl(0.2, 0.26, 3.8, 14).translate(Math.cos(a) * 2.2, -2.5, Math.sin(a) * 2.2)); } this.add(K.mesh(join(col), K.pbr('wood', '#9a5a3c', { world: 0.9 })));
      const top = K.rbox(6.4, 0.42, 0.7, 0.12, 2), TP = top.attributes.position; for (let i = 0; i < TP.count; i++) TP.setY(i, TP.getY(i) + Math.pow(Math.abs(TP.getX(i)) / 3.2, 2.4) * 0.34); top.computeVertexNormals();
      const tor = new T.Group(); tor.add(K.mesh(join([cyl(0.24, 0.3, 5, 18).translate(-1.95, 2.5, 0), cyl(0.24, 0.3, 5, 18).translate(1.95, 2.5, 0), K.rbox(5, 0.36, 0.34, 0.08).translate(0, 3.9, 0), K.rbox(0.36, 0.7, 0.24, 0.06).translate(0, 4.45, 0)]), K.pbr('paint', '#d63a2e', { world: 0.4, clearcoat: 0.5 })), K.mesh(join([top.translate(0, 5.05, 0), cyl(0.36, 0.4, 0.5, 18).translate(-1.95, 0.25, 0), cyl(0.36, 0.4, 0.5, 18).translate(1.95, 0.25, 0)]), K.pbr('paint', '#2b2326', { world: 0.4 }))); tor.position.set(0, -3.4, -18.5); tor.scale.setScalar(1.05); this.add(tor);
      const back = K.island(7.5, Object.assign({ seed: 9, trees: 0, depth: 9 }, pink)); back.position.set(0, -3.4, -21); this.add(back);
      for (const s of [-1, 1]) { const i = K.island(5, Object.assign({ seed: 14 + s, trees: 0, depth: 7 }, pink)); i.position.set(s * 18.5, -3.6, -9); this.add(i); }
      for (const [x, y, z, s, c] of [[-4.2, -3.4, -20, 2.1, '#ffb3cb'], [4.4, -3.4, -20.5, 2.3, '#ffc4d6'], [-0.4, -3.4, -24.5, 2.4, '#ffb3cb'], [-19.5, -3.6, -10, 2, '#ffc4d6'], [-16.6, -3.6, -11.5, 1.4, '#ffb3cb'], [19, -3.6, -10.5, 2.1, '#ffb3cb'], [16.2, -3.6, -10.6, 1.3, '#ffc4d6']]) { const t = toyTree(c, s, x); t.position.set(x, y, z); this.add(t); }
      this.lanterns(A.rings[0] + 2.4, 6);
      this.islands([[-40, -8, -44, 8, 3], [42, -6, -48, 8, 5]], pink);
      this.sea(-17, 9, { lit: '#ffffff', shade: '#a9cdd8' }); this.sky([[-44, 5, -80, 13], [42, 7, -86, 14], [0, 15, -125, 19]], { lit: '#ffffff', shade: '#b4d3dc', opacity: 0.5 });
      this.upd.push((dt) => { if (!this.app.settings.reduced && Math.random() < dt * 5) this.stage.burst((Math.random() - 0.5) * 34, 5 + Math.random() * 4, -14 + Math.random() * 24, { n: 1, speed: 0.8, size: 0.13, life: 5, grav: 0.35, colors: ['#ffc1d6', '#ff9dbf', '#ffe0ea'] }); });
    }
    /** Havada süzülen kâğıt fenerler. */
    lanterns(r, n) {
      const g = new T.LatheGeometry(new T.CatmullRomCurve3([[0.0001, -0.42], [0.18, -0.4], [0.34, -0.22], [0.38, 0], [0.34, 0.22], [0.18, 0.4], [0.0001, 0.42]].map((p) => V3(p[0], p[1], 0))).getPoints(14).map((p) => new T.Vector2(Math.max(0.0001, p.x), p.y)), 26), im = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: '#ff6a4d', emissive: '#ff5a2a', emissiveIntensity: 1.25, roughness: 0.6 }), n * 2), cap = new T.InstancedMesh(merge([cyl(0.15, 0.17, 0.09, 18).translate(0, 0.42, 0), cyl(0.17, 0.15, 0.09, 18).translate(0, -0.42, 0)]), K.pbr('paint', '#2b2326'), n * 2); this.add(im); this.add(cap); im.frustumCulled = cap.frustumCulled = false;
      this.upd.push(() => { for (let i = 0; i < n * 2; i++) { const k = i % n; _m.makeTranslation((i < n ? -1 : 1) * (r + 0.6 + (k % 2) * 1.2), 1 + (k % 3) * 0.7 + Math.sin(this.t * 0.9 + i) * 0.16, -r * 0.8 + k * r * 0.24); im.setMatrixAt(i, _m); cap.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = true; });
    }

    build_kol() {
      const A = this.A, R = A.rings[0], steel = K.pbr('metal', '#8c93b8', { world: 0.5 });
      this.ringFloor({ thick: 0.6, stagger: true, dust: '#d9c6ff', hot: '#ff3d7f', mat: K.pbr('plastic', '#ffffff', { world: 0.3, bump: 0.12, vertexColors: true, clearcoat: 0.4, clearcoatRoughness: 0.35 }), style: (i) => ({ top: i % 2 ? '#a79af0' : '#efe9ff' }) });
      // Halka aralarında parlak dikiş
      const seam = new T.MeshBasicMaterial({ color: new T.Color('#5ff2ff').multiplyScalar(1.5) }); A.rings.forEach((r, i) => { const m = new T.Mesh(new T.TorusGeometry(r - 0.02, 0.04, 8, 120).rotateX(Math.PI / 2), seam); m.position.y = -0.2; this.add(m); this.upd.push(() => { m.visible = this.idle || this.sim.rt < A.times[i]; }); });
      // Orta kule
      this.add(K.mesh(new T.LatheGeometry([[1.3, -0.1], [1.3, 0.05], [1.02, 0.14], [0.9, 0.2], [0.88, 1.5], [0.95, 1.6], [0.95, 1.72], [0.78, 1.8], [0.74, 2.7], [0.86, 2.82], [0.7, 3.0], [0.34, 3.3], [0.24, 3.8], [0.0001, 3.9]].map((p) => new T.Vector2(p[0], p[1])), 44), K.pbr('paint', '#f4efff', { repeat: [3, 2], bump: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.25 })));
      this.add(K.mesh(new T.SphereGeometry(0.36, 28, 20), new T.MeshStandardMaterial({ color: '#fff', emissive: '#ffd27a', emissiveIntensity: 3 }), 0, 4.15, 0, false, false)); const halo = K.glow('#ffb75e', 3.4, 0.7); halo.position.y = 4.15; this.add(halo);
      const hub = (y, c) => this.add(K.mesh(plate(gear(0.98, 14, 0.14), 0.42, 0.04, 0.21), K.pbr('paint', c, { repeat: [1, 1], bump: 0.15, clearcoat: 0.6 }), 0, y, 0)), hubs = [hub(0.36, '#ff4f6d'), hub(2.32, '#35b8ff')];
      const arm = (c1, c2, em, rad) => { const g = new T.Group(), L = R - 0.7, k = 5, P = []; for (let i = 0; i < k; i++) P.push(tint(cyl(rad, rad, L / k - 0.02, 22).rotateZ(Math.PI / 2).translate(0.85 + (i + 0.5) * L / k, 0, 0), i % 2 ? c2 : c1)); P.push(tint(new T.SphereGeometry(rad * 1.45, 22, 16).translate(0.85 + L, 0, 0), c1)); g.add(K.mesh(merge(P), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.15 })), K.mesh(join([-1, 1].map((s) => K.rbox(L - 0.3, 0.05, 0.05, 0.02).translate(0.85 + L / 2, 0, s * rad))), new T.MeshStandardMaterial({ color: '#fff', emissive: em, emissiveIntensity: 2.6 }), 0, 0, 0, false, false)); const gl = K.glow(em, 1.5, 0.8); gl.position.x = 0.85 + L; g.add(gl); this.add(g); return g; };
      this.arms = [arm('#ff4f6d', '#fff2f4', '#ff3b5c', 0.18), arm('#ff4f6d', '#fff2f4', '#ff3b5c', 0.18), arm('#35b8ff', '#effaff', '#2ec4ff', 0.17)];
      this.upd.push(() => { const S = this.sim, s = this.app.session, rt = this.idle ? 0 : S.rt + (S.phase === 'play' && s && s.sim === S ? s.acc * 60 - 1 : 0), b = SON.beams(A, Math.max(0, rt)); b.forEach((q, i) => { const g = this.arms[i]; g.rotation.y = -q.a; g.position.y = i === 2 ? 2.32 : 0.34; g.scale.set(Math.max(0.001, q.ext), 1, 1); g.visible = q.ext > 0.01; }); hubs[0].rotation.y = -b[0].a; hubs[1].rotation.y = -b[2].a; });
      // Alttaki çark düzeni
      const gears = [[0, -1.35, 0, 5.4, 26, 0.35, '#8176c9'], [0, -2.7, 0, 3.6, 18, -0.6, '#c58bd8'], [6.9, -2, 3.4, 2.5, 14, -0.75, '#ffb37a'], [-6.8, -2.1, -3.6, 2.7, 15, -0.7, '#7fc8ff']].map(([x, y, z, r, n, w, c]) => ({ w, m: this.add(K.mesh(plate(gear(r, n, 0.42), 0.5, 0.06, 0), K.pbr('paint', c, { repeat: [0.25, 0.25], bump: 0.15, clearcoat: 0.5 }), x, y, z)) })); this.upd.push((dt) => gears.forEach((g) => { g.m.rotation.y += g.w * dt; }));
      this.add(K.mesh(join([cyl(0.8, 1.3, 7, 28).translate(0, -4.6, 0), cyl(1.7, 2.3, 0.6, 32).translate(0, -7.8, 0), cyl(2.6, 2.6, 0.35, 32).translate(0, -8.2, 0)]), steel)); const isl = K.island(7, { seed: 8, trees: 0, depth: 10, grass: '#9fb4e8', rock: '#a593cf', rock2: '#6f62a6' }); isl.position.y = -8.2; this.add(isl);
      // Çevrede asılı halkalar
      for (const [x, y, z, r, w] of [[-19, 1, -17, 4.2, 0.2], [20, 2, -19, 5, -0.16], [0, 4, -34, 9, 0.1]]) { const g = new T.Group(); g.position.set(x, y, z); g.add(K.mesh(new T.TorusGeometry(r, r * 0.06, 16, 90), steel, 0, 0, 0, false), new T.Mesh(new T.TorusGeometry(r * 0.93, 0.05, 8, 90), new T.MeshBasicMaterial({ color: new T.Color('#ff86d0').multiplyScalar(1.5) }))); this.add(g); this.upd.push((dt) => { g.rotation.y += w * dt; g.rotation.x = Math.sin(this.t * 0.2 + x) * 0.3; }); }
      this.islands([[-34, -8, -40, 7, 3], [36, -6, -44, 7, 5]], { grass: '#9fb4e8', leaf: '#ffa9cf', rock: '#a593cf', rock2: '#6f62a6' });
      this.sea(-17, 9, { lit: '#ffeaf2', shade: '#a996d8' }); this.sky([[-44, 4, -78, 12], [42, 8, -88, 14], [0, 16, -125, 19]], { lit: '#ffeaf2', shade: '#b5a0dc', opacity: 0.5 });
    }

    build_end() {
      const S = this.sim, solo = S.cfg.endless, top = solo ? S.players.filter((p) => !p.bot) : S.ranking().slice(0, 3); this.podium = new Map();
      this.add(K.island(10, { seed: 5, trees: 0, depth: 11, flat: true, grass: '#79b84c' }));
      this.add(K.mesh(cyl(4.6, 4.8, 0.3, 64).translate(0, 0.15, 0), K.pbr('plastic', '#f6f0e4', { world: 0.3, bump: 0.1 }))); this.add(K.mesh(new T.TorusGeometry(4.62, 0.05, 10, 90).rotateX(Math.PI / 2).translate(0, 0.3, 0), new T.MeshStandardMaterial({ color: '#e9b64f', metalness: 1, roughness: 0.25 })));
      top.forEach((p, i) => {
        const h = [1.7, 1.15, 0.75][i], x = [0, -2.05, 2.05][i], z = [0, 0.15, 0.25][i], g = new T.Group(); g.position.set(x, 0.3, z);
        g.add(K.mesh(K.rbox(1.95, h, 1.7, 0.09), K.pbr('paint', ['#ff5d5d', '#4aa3ff', '#41c98a'][i], { repeat: [1, 1], bump: 0.12, clearcoat: 0.6 }), 0, h / 2, 0), K.mesh(K.rbox(2.06, 0.13, 1.82, 0.05), new T.MeshStandardMaterial({ color: ['#ffc94a', '#d3dbe6', '#dd9660'][i], metalness: 1, roughness: 0.24 }), 0, h, 0));
        const f = new T.Mesh(new T.PlaneGeometry(0.62, 0.62), new T.MeshStandardMaterial({ transparent: true, roughness: 0.4, map: K.canvasTex(256, 256, (c) => { c.fillStyle = 'rgba(255,255,255,.96)'; if (solo) { symbolPath(c, 'star', 128, 128, 100); c.fill(); return; } c.font = '900 210px Geist, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(S.placeOf(p)), 128, 140); }) })); f.position.set(0, h * 0.5, 0.857); g.add(f); this.add(g); this.podium.set(p.id, { x, y: 0.365 + h, z, i });
      });
      if (!solo) S.players.filter((p) => !this.podium.has(p.id)).forEach((p, i) => { const a = Math.PI / 2 + (i % 2 ? 1 : -1) * (1.22 + Math.floor(i / 2) * 0.24); this.podium.set(p.id, { x: Math.cos(a) * 5.7, y: 0.06, z: Math.sin(a) * 4.6 - 0.6, i: 9 }); });
      // Balonlu kemer ve ağaçlar
      const cur = new T.CatmullRomCurve3([V3(-4.6, 0, -2.4), V3(-4.3, 3.4, -2.6), V3(-2.4, 5.4, -2.8), V3(0, 6.1, -2.9), V3(2.4, 5.4, -2.8), V3(4.3, 3.4, -2.6), V3(4.6, 0, -2.4)]), bl = [], cc = SON.COLORS.concat('#ffffff'); this.add(K.mesh(new T.TubeGeometry(cur, 90, 0.2, 14), K.pbr('paint', '#ffffff', { repeat: [20, 1], clearcoat: 0.7 })));
      for (let i = 0; i < 66; i++) { const p = cur.getPoint(i / 65); bl.push(tint(new T.SphereGeometry(0.26 + hash(i, 1) * 0.2, 16, 12).scale(1, 1.08, 1).translate(p.x + (hash(i, 2) - 0.5) * 0.35, p.y + (hash(i, 3) - 0.5) * 0.35, p.z + 0.12 + hash(i, 4) * 0.25), cc[i % 6])); } this.add(K.mesh(merge(bl), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 })));
      for (const [x, z, s] of [[-7.2, -4.4, 1.7], [7.4, -4, 1.6], [-5, -7, 1.9], [5.4, -6.8, 2], [0.4, -8, 2.1]]) { const t = toyTree(x > 5 || x < -6 ? '#8fcb62' : '#6fbb5a', s, x); t.position.set(x, 0, z); this.add(t); }
      this.islands([[-30, -6, -34, 7, 3], [32, -4, -38, 7, 5], [0, -4, -56, 10, 6]], {}); this.sea(-15, 9, { lit: '#ffffff', shade: '#b9d8ec' }); this.sky([[-40, 6, -70, 12], [38, 9, -80, 13], [0, 15, -110, 18]], { opacity: 0.5 });
      let next = 0; this.upd.push((dt) => { next -= dt; if (next < 0 && this.born < 14) { next = 0.32; for (const s of [-1, 1]) this.stage.burst(s * 3.6, 5.2, 0.6, { n: 14, speed: 3.4, up: 3, size: 0.17, life: 3.4, grav: 3.2, spread: 1.5, colors: cc }); } });
    }

    // ------------------------------------------------------------------ etkiler
    ring(x, y, z, s, color, life = 0.45) { const r = this.pool.reduce((a, b) => (b.t / b.life > a.t / a.life ? b : a)); r.t = 0; r.life = life; r.s = s; r.m.position.set(x, y, z); r.m.material.color.set(color).multiplyScalar(1.6); }
    event(e) {
      if (!this.scene || this.kind === 'end') return; const st = this.stage, S = this.sim, p = e.p && S.players.find((q) => q.pid === e.p), mine = this.mes.includes(e.p) || this.mes.includes(e.q);
      if (e.e === 'land' && p) st.puff(p.x, p.y + 0.06, p.z, { n: 6, size: 0.42, alpha: 0.3, speed: 2, up: 0.3, life: 0.5, color: '#fff3dd' });
      if (e.e === 'jump' && p) st.puff(p.x, p.y + 0.05, p.z, { n: 3, size: 0.34, alpha: 0.24, speed: 1.2, life: 0.4, color: '#fff3dd' });
      if (e.e === 'dash' && p) st.puff(p.x, p.y + 0.3, p.z, { n: 6, size: 0.5, alpha: 0.35, speed: 1.6, life: 0.45, color: '#ffffff' });
      if (e.e === 'hit') { this.ring(e.x, e.y + 0.9, e.z, 2.3, '#ffd166'); this.ring(e.x, e.y + 0.05, e.z, 1.7, '#ffffff', 0.35); st.burst(e.x, e.y + 1, e.z, { n: 16, speed: 7, up: 2, size: 0.13, life: 0.5, colors: ['#fff6cf', '#ffd166', '#ff9a4d'], glow: 1.6 }); if (mine) st.shake(0.45); }
      if (e.e === 'bump' && this.bump) { const d = (g) => Math.hypot(g.position.x - e.x, g.position.z - e.z); this.bump.reduce((a, b) => (d(b) < d(a) ? b : a)).hit = 1; this.ring(e.x, 0.6, e.z, 2.2, '#ff8a5c'); st.burst(e.x, 1, e.z, { n: 10, speed: 5, up: 2, size: 0.12, life: 0.5, colors: ['#fff', '#ff8a5c'], glow: 1.4 }); if (mine) st.shake(0.35); }
      if (e.e === 'beam') { this.ring(e.x, e.y + 0.8, e.z, 2.4, '#ff7a9c'); st.burst(e.x, e.y + 1, e.z, { n: 18, speed: 7, up: 3, size: 0.12, life: 0.55, colors: ['#ffffff', '#ff7a9c', '#ffd0dd'], glow: 1.8 }); if (mine) st.shake(0.5); }
      if (e.e === 'out') { st.puff(e.x, Math.max(e.y, this.A.killY) + 1, e.z, { n: 10, size: 1.2, alpha: 0.45, up: 2.4, speed: 2, life: 0.9, color: '#ffffff' }); if (mine) st.shake(0.6); }
      if (e.e === 'over') for (const w of e.w || []) { const q = S.players.find((x) => x.pid === w); if (q) st.burst(q.x, q.y + 2.4, q.z, { n: 60, speed: 5, up: 5, size: 0.16, life: 2, grav: 5, colors: SON.COLORS.concat('#ffffff') }); }
    }

    // ------------------------------------------------------------------ kare
    human(p) { let h = this.humans.get(p.id); if (!h || h.skin !== p.skin) { if (h) h.g.removeFromParent(); h = makeHuman(p.skin); h.skin = p.skin; h.g.rotation.order = 'YXZ'; this.humans.set(p.id, h); } if (h.g.parent !== this.scene) this.scene.add(h.g); return h; }
    people(dt) {
      const S = this.sim, end = this.kind === 'end', ids = new Set(), won = S.phase === 'over' || S.phase === 'table';
      for (const p of S.players) {
        ids.add(p.id); const h = this.human(p);
        if (end) { const q = this.podium.get(p.id); h.g.visible = Boolean(q); if (!q) continue; h.g.position.set(q.x, q.y, q.z); h.g.scale.setScalar(1); h.g.rotation.set(0, q.i === 9 ? Math.atan2(q.z, -q.x) : -Math.PI / 2, 0); h.animate(dt, { speed: 0, cheer: q.i < 3 || Math.sin(this.t * 1.3 + p.id * 2) > 0.2 }); this.garb(h, dt, 0); continue; }
        h.g.visible = !p.out; if (p.out) { h.fall = 0; continue; }
        const sp = Math.hypot(p.vx, p.vz), win = won && p.pl === 1, wave = (p.id * 37 + S.rn * 11) % 90 + 30; h.fall = !p.gr && (this.kind === 'petek' ? p.y < -LAYER * 2 - 0.6 : p.y < -0.5) ? (h.fall || 0) + dt : 0;
        h.g.position.set(p.rx, p.ry, p.rz); h.yaw = h.yaw === undefined ? p.f : K.lerpAng(h.yaw, win ? Math.PI / 2 : p.f, 1 - Math.exp(-(win ? 6 : 26) * dt)); h.g.rotation.set(0, -h.yaw, 0); if (h.fall) { h.g.rotation.x = Math.sin(h.fall * 5) * 0.5; h.g.rotation.z = -h.fall * 1.6; }
        // Zıplarken uzar, inerken basılır.
        h.sq = K.damp(h.sq || 0, p.gr ? 0 : K.clamp(p.vy * 0.018, -0.12, 0.14), p.gr ? 10 : 18, dt); if (p.gr && h.air) h.land = 1; h.air = !p.gr; h.land = Math.max(0, (h.land || 0) - dt * 6); const k = 1 + h.sq - Math.sin(h.land * Math.PI) * 0.13; h.g.scale.set(2 - k, k, 2 - k);
        h.animate(dt, { speed: p.gr && !p.st ? sp : 0, air: !p.gr && !p.da, push: p.da > 0, stun: p.st > 0, cheer: (win && p.gr) || (S.phase === 'intro' && S.pt < wave && S.pt > wave - 45), dive: p.st > 0 && !p.gr ? 0.35 : 0, lean: p.da > 0 ? -0.35 : 0 }); this.garb(h, dt, sp);
        if (p.da > 0 && dt > 0) this.stage.puff(p.rx, p.ry + 0.5, p.rz, { n: 1, size: 0.55, alpha: 0.3, speed: 0.3, life: 0.35, color: '#ffffff' });
      }
      for (const [id, h] of this.humans) if (!ids.has(id)) { h.g.removeFromParent(); this.humans.delete(id); this.stage.dropLabel('p' + id); }
    }
    garb(h, dt, sp) {
      if (h.spin) h.spin.rotation.y += dt * (3 + sp * 5); if (h.ears) h.ears.forEach((e, i) => { e.rotation.z = Math.sin(h.ph * 1.3 + i) * 0.1 + Math.min(0.5, sp * 0.05); });
      if (h.wings) h.wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.5 + Math.sin(this.t * 34) * 0.32); });
      if (h.cape) { const a = h.cape.geometry.attributes.position, o = h.cape0, k = h.cp = K.damp(h.cp || 0, Math.min(1, sp / 7), 6, dt); for (let i = 0; i < a.count; i++) { const v = -o[i * 3 + 1] / 0.74, z = o[i * 3 + 2]; a.setXYZ(i, -(0.03 + v * (0.12 + k * 0.55)) - Math.sin(v * 5 - this.t * (4 + k * 8) + z * 4) * 0.045 * v, o[i * 3 + 1] * (1 - k * 0.3 * v), z * (0.75 + v * 0.35)); } a.needsUpdate = true; h.cape.geometry.computeVertexNormals(); }
    }
    ground(p) { if (this.kind === 'petek') { for (let L = 0; L < 3; L++) if (p.y >= -LAYER * L - 0.05 && this.sim.solid(p.x, p.z, L)) return -LAYER * L; return null; } return p.y > -0.1 && this.sim.solid(p.x, p.z, 0) ? 0 : null; }
    camera(dt, W) {
      const S = this.sim, st = this.stage, cam = st.camera, C = this.C, me = this.locals()[0], calm = this.app.settings.reduced ? 0.25 : 1; if (cam.fov !== 42) { cam.fov = 42; cam.updateProjectionMatrix(); }
      if (me && (me.out || me.wait) && this.locals().length === 1) { const pr = me.b & ~this.pb, l = S.players.filter((q) => !q.out); if (pr & 3 && l.length) this.spec = l[(l.findIndex((q) => q.id === this.spec) + (pr & 2 ? l.length - 1 : 1) + l.length) % l.length].id; } this.pb = me ? me.b : 0;
      const narrow = K.clamp(1.62 / cam.aspect, 1, 1.95);
      if (this.kind === 'end') { const a = Math.PI / 2 + Math.sin(this.t * 0.22) * 0.42 * calm, d = (9.6 + 5 * Math.exp(-this.born * 0.9)) * narrow; cam.position.set(Math.cos(a) * d, 3.5 + 2 * Math.exp(-this.born * 0.8), Math.sin(a) * d); cam.lookAt(0, 2.15, 0); st.follow(0, 0, 0); return; }
      const Q = CAM[this.kind], f = _f.set(0, 0, 0), petek = this.kind === 'petek', fy0 = (y) => (petek ? Math.max(y, this.A.killY + 4) : Math.max(y, -3) * 0.5), group = me ? W : S.players.filter((q) => !q.out); let far = 0, low = 99;
      for (const q of group) { f.add(_p.set(q.rx, fy0(q.ry), q.rz)); low = Math.min(low, q.ry); } if (group.length) f.multiplyScalar(1 / group.length);
      if (me && group.length === 1) { const p = group[0]; let sx = 0, sz = 0, n = 0; for (const q of S.players) if (q !== p && !q.out && Math.abs(q.ry - p.ry) < 3) { const d = Math.hypot(q.rx - p.rx, q.rz - p.rz); if (d < NEAR) { const w = 1 - d / NEAR; sx += (q.rx - p.rx) * w; sz += (q.rz - p.rz) * w; n++; far = Math.max(far, d * w * 0.5); } } f.x = f.x * (1 - Q.c) + sx / (n + 1) * 0.55; f.z = f.z * (1 - Q.c) + sz / (n + 1) * 0.55; }
      else { for (const q of group) far = Math.max(far, Math.hypot(q.rx - f.x, (q.rz - f.z) * 1.25, (fy0(q.ry) - f.y) * 1.2) * 1.55 - 5); far = Math.max(0, far); }
      let d = Q.d + far, a = Q.a, yaw = 0; if (!me) { yaw = 0.45 + Math.sin(this.t * 0.08) * 0.35 * calm; d = Q.d * 1.16; a = 0.42; if (!petek) f.multiplyScalar(0.4); }
      const over = S.phase === 'over' || S.phase === 'table', w = over && S.players.find((q) => q.pl === 1 && !q.out); if (w) { f.set(w.rx, w.ry + 0.7, w.rz); low = w.ry; if (S.phase === 'table' && cam.aspect > 1) f.x += cam.aspect > 1.9 ? 2.4 : 1.5; d = 9.5; a = 0.42; yaw = Math.sin(this.t * 0.3) * 0.35 * calm; }
      if (!C.init) { C.init = true; C.f.copy(f); C.d = d; C.a = a; C.y = yaw; } const k = over ? 2.2 : 6;
      C.f.set(K.damp(C.f.x, f.x, k, dt), K.damp(C.f.y, f.y, over ? 2.2 : 4.5, dt), K.damp(C.f.z, f.z, k, dt)); C.d = K.damp(C.d, d, 2, dt); C.a = K.damp(C.a, a, 2.2, dt); C.y = me ? K.damp(C.y, yaw, 2.2, dt) : yaw;
      const tall = !me && cam.aspect < 1; let D = C.d * (tall ? 2.5 : narrow), An = C.a, Y = C.y, fx = C.f.x, fy = C.f.y, fz = C.f.z;
      if (S.phase === 'intro' && me) { const t = K.clamp(1 - (S.pt - 10) / (SON.INTRO - 10), 0, 1), e = 1 - Math.pow(1 - t, 3), q = 1 - e; D += 15 * q; An = K.lerp(An, 0.3, q); Y += q * 1.15 * calm; fx *= e; fz *= e; if (petek) fy -= 5 * q; }
      if (tall) fy -= D * 0.2; else if (!me) fy -= 0.6;
      cam.position.set(fx + Math.sin(Y) * Math.cos(An) * D, fy + Math.sin(An) * D, fz + Math.cos(Y) * Math.cos(An) * D); cam.lookAt(fx, fy + 0.4, fz);
      if (petek) for (let l = 0; l < 3; l++) { const top = -LAYER * l, on = me && group.some((q) => Math.abs(q.ry - top) < 2.2), o = me && S.phase !== 'intro' && top > low + 2.2 ? (on ? 0.5 : 0.08) : 1; this.lay[l] = K.damp(this.lay[l], o, 7, dt); if (this.lay[l] > 0.985) this.lay[l] = 1; }
      st.follow(C.f.x, C.f.y, C.f.z - 1);
    }
    render(dt) {
      this.sync(); if (!this.scene) return; this.t += dt; this.born += dt; const S = this.sim, st = this.stage, end = this.kind === 'end', W = this.watched(), L = this.locals();
      for (const f of this.upd) f(dt); this.people(dt);
      for (const r of this.pool) { r.t += dt; const k = r.t / r.life; r.m.visible = k < 1; if (k < 1) { r.m.scale.setScalar(0.3 + r.s * (1 - Math.pow(1 - k, 3))); r.m.material.opacity = (1 - k) * 0.85; } }
      this.camera(dt, W); st.camera.updateMatrixWorld();
      this.mark.forEach((g, i) => { const p = L[i], on = Boolean(p && !p.out && !p.wait && !end), y = on ? this.ground(p) : null; g.visible = y !== null; if (g.visible) { g.position.set(p.rx, y + 0.035, p.rz); g.scale.setScalar(1 - K.clamp((p.ry - y) * 0.16, 0, 0.45)); } g.tip.visible = on && this.idle; if (on) { g.tip.position.set(p.rx, p.ry + 2.55 + Math.sin(this.t * 5) * 0.09, p.rz); g.tip.rotation.y = this.t * 2; } });
      const low = W.length ? Math.min(...W.map((p) => p.ry)) : 0;
      for (const q of S.players) { const h = this.humans.get(q.id), i = L.indexOf(q), o = end && this.podium.get(q.id), show = this.mes.length > 0 && Boolean(h && h.g.visible) && (end ? o.i < 3 : S.phase !== 'intro' && !(this.kind === 'petek' && i < 0 && q.ry > low + 3)); if (o) st.label('p' + q.id, this.app.nameOf(q), o.x, o.y + 2.25, o.z, i >= 0 ? 'me l' + i : '', show); else st.label('p' + q.id, this.app.nameOf(q), q.rx, q.ry + 2.2, q.rz, i >= 0 && !q.wait ? 'me l' + i : '', show); }
      // Tur geçişinde kararma
      const last = S.phase === 'over' && (S.cfg.endless ? S.lives <= 0 : S.rn >= S.cfg.rounds), dim = S.phase === 'table' || last ? K.clamp(S.pt / 20, 0, 1) : 1; st.post.look.fade.value = Math.min(1, Math.max(0, this.born - 0.06) / 0.5) * dim;
      st.render(dt);
    }
  }
  Object.assign(SON, { View, symbolIcon, MARKS });
})(window);
