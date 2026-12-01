/* RuangKu - Aset tambahan: gorden & tirai (buka/tutup), shower & keran, jemuran, tempat sampah, rak sepatu,
   model tangga baru, dan rumput yang lebih natural. Dimuat setelah rk-assets.js. Semua buatan sendiri (gratis). */
(function () {
    'use strict';
    if (typeof RK === 'undefined' || typeof THREE === 'undefined') return;
    const T = THREE;
    const { M, wood, fabric, metal, glassM, shade, S, rand, def2, rboxGeo } = RK;
    const kit = g0 => { const k = RK.kit(g0); k.g = g0; return k; };
    // Gorden/tirai: tanpa penerima bayangan (lipatan tipis mudah bergaris-garis bila menerima bayangan sendiri)
    const defC = (type, spec, fn) => def2(type, spec, (g, w, d, h, c) => { fn(g, w, d, h, c); g.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); });
    const isOpen = () => RK.itemState === 'open';

    const tubeBetween = (g, p1, p2, r, mat, seg) => {
        const dir = new T.Vector3(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]), len = dir.length();
        const m = new T.Mesh(new T.CylinderGeometry(r, r, len, seg || 8), mat);
        m.position.set((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, (p1[2] + p2[2]) / 2);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()); m.castShadow = true; g.add(m); return m;
    };
    // Papan tipis berbentuk jajar genjang di bidang (z,y), tebal t sepanjang x
    const slabPoly = (g, pts, t, x, mat) => {
        const sh = new T.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
        const geo = new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); geo.translate(0, 0, -t / 2); geo.rotateY(-Math.PI / 2);
        const m = new T.Mesh(geo, mat); m.position.x = x; m.castShadow = m.receiveShadow = true; g.add(m); return m;
    };

    // =================== GORDEN & TIRAI (posisi: item.state = 'open' | 'closed') ===================
    const CURT_H = 2.4;
    const rodWithFinials = (k, w, h, col) => {
        const m = metal(col || '#c9a24a', 0.3);
        k.C(0.011, 0.011, w + 0.28, 0, h - 0.05, 0.02, m, 10, { rz: Math.PI / 2 });
        [-1, 1].forEach(s => { k.S(0.024, s * (w / 2 + 0.15), h - 0.05, 0.02, m); k.C(0.008, 0.008, 0.05, s * (w / 2 + 0.06), h - 0.05, 0.0, m, 8, { rx: Math.PI / 2 }); });
    };
    // Lipatan kain di rentang [x0,x1]; amp = kedalaman lipatan
    // Selembar kain bergelombang (satu mesh mulus): gelombang sinus sepanjang x, mengerucut di tinggi ikat bila `pinchY` diberikan
    const clothPanel = (g, wd, hh, cx, cy, cz, fx, amp, mat, pinchY, phase) => {
        const sx = Math.max(14, Math.round(wd * 46)), sy = 26, geo = new T.PlaneGeometry(wd, hh, sx, sy), pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i), v = (y + hh / 2) / hh;
            let xx = x; if (pinchY !== undefined) xx = x * (1 - 0.4 * Math.exp(-Math.pow((y - pinchY) / 0.17, 2)));
            pos.setXYZ(i, xx, y, amp * (0.7 + 0.3 * (1 - v)) * Math.sin(x * fx + (phase || 0)) + amp);
        }
        geo.computeVertexNormals();
        const m = new T.Mesh(geo, mat); m.position.set(cx, cy, cz); m.castShadow = true; m.receiveShadow = false; g.add(m); return m;
    };
    const clothMat = (c, sheer) => sheer ? M(c, { transparent: true, opacity: 0.42, roughness: 0.95, side: T.DoubleSide, depthWrite: false }) : M(c, { roughness: 0.95, side: T.DoubleSide });
    const drape = (k, w, h, d, c, o) => {
        o = o || {}; const open = o.open === undefined ? isOpen() : o.open, hh = h - 0.12, z0 = -d / 2 + 0.03 + (o.z || 0), amp = o.amp || 0.035, mat = clothMat(c, o.sheer), cy = 0.03 + hh / 2;
        if (!open) clothPanel(k.g, w, hh, 0, cy, z0, o.fx || 37, amp, mat);
        else {
            const bw = Math.min(0.34 * w, 0.5), pinchY = 0.95 - cy;
            [-1, 1].forEach(s => {
                const xc = s * (w / 2 - bw / 2);
                clothPanel(k.g, bw, hh, xc, cy, z0, (o.fx || 37) * 1.9, amp * 1.6, mat, pinchY, s);
                if (!o.sheer) k.Bx(bw * 0.62, 0.05, amp * 3.6 + 0.03, xc, 0.95, z0 + amp * 1.6, M(shade(c, -0.15), { roughness: 0.8 })); // ikat tirai
            });
        }
    };

    const CURT = (name, hint, color) => S(name, 2.0, 0.12, CURT_H, color, 'curtain', hint, 0);
    defC('rk_curtain_sheer', CURT('Gorden Voal (Tipis)', 'tembus cahaya • bisa buka/tutup', '#f8fafc'), (g, w, d, h, c) => { const k = kit(g); rodWithFinials(k, w, h, '#9ca3af'); drape(k, w, h, d, c, { sheer: true, amp: 0.03 }); });
    defC('rk_curtain_double', CURT('Gorden Dobel (Tebal + Voal)', 'dua lapis • bisa buka/tutup', '#7c3aed'), (g, w, d, h, c) => {
        const k = kit(g); rodWithFinials(k, w, h, '#c9a24a');
        drape(k, w, h, d, '#f8fafc', { sheer: true, open: false, amp: 0.03, z: -0.0 });  // voal tetap menutup
        drape(k, w, h, d, c, { z: 0.045 });                                               // kain tebal mengikuti buka/tutup
    });
    defC('rk_curtain_wave', CURT('Gorden Gelombang (S-Fold)', 'lipatan rapi modern • bisa buka/tutup', '#94a3b8'), (g, w, d, h, c) => {
        const k = kit(g); k.Bx(w + 0.1, 0.05, 0.06, 0, h - 0.04, 0.0, metal('#9ca3af', 0.3)); // rel
        drape(k, w, h, d, c, { fx: 54, amp: 0.03 }); // S-fold: gelombang rapat dan teratur
    });
    defC('rk_curtain_roman', S('Tirai Roman', 1.4, 0.1, 1.6, '#d6c7a8', 'curtain', 'lipatan horizontal • bisa naik/turun', 0.8), (g, w, d, h, c) => {
        const k = kit(g), mat = fabric(c), dark = M(shade(c, -0.2), { roughness: 0.9 }), z = -d / 2 + 0.04;
        k.B(w + 0.06, 0.05, 0.08, 0, h - 0.025, z, wood('#8b5a2b', 0.5), 0.01); // kotak atas
        if (!isOpen()) { const hp = h - 0.12, n = Math.max(4, Math.round(hp / 0.2)); for (let i = 0; i < n; i++) { const y = h - 0.06 - (i + 0.5) * (hp / n); k.B(w - 0.03, hp / n - 0.012, 0.03 + (i % 2) * 0.012, 0, y, z, mat, 0.012); k.Bx(w - 0.03, 0.006, 0.018, 0, y - hp / n / 2, z + 0.012, dark); } }
        else { for (let i = 0; i < 4; i++) k.B(w - 0.03, 0.085, 0.075, 0, h - 0.1 - i * 0.075, z + 0.015, mat, 0.035); }
        [-1, 1].forEach(s => k.Bx(0.006, isOpen() ? 0.3 : h - 0.12, 0.006, s * (w / 2 - 0.1), h - 0.05 - (isOpen() ? 0.15 : (h - 0.12) / 2), z + 0.03, dark));
    });
    defC('rk_curtain_roller', S('Tirai Roller', 1.4, 0.08, 1.6, '#e5e7eb', 'curtain', 'gulung • bisa naik/turun', 0.8), (g, w, d, h, c) => {
        const k = kit(g), mat = M(c, { roughness: 0.9, bumpMap: RK.M('#fff') && undefined }), z = -d / 2 + 0.035, open = isOpen();
        k.C(open ? 0.05 : 0.036, open ? 0.05 : 0.036, w, 0, h - 0.05, z, M(shade(c, -0.1), { roughness: 0.8 }), 20, { rz: Math.PI / 2 });
        const len = open ? 0.28 : h - 0.14; k.Bx(w - 0.02, len, 0.01, 0, h - 0.09 - len / 2, z + (open ? 0.05 : 0.03), mat);
        k.Bx(w - 0.02, 0.03, 0.025, 0, h - 0.09 - len, z + (open ? 0.05 : 0.03), M('#6b7280', { roughness: 0.4 }));
        k.C(0.012, 0.012, 0.05, w / 2 - 0.12, h - 0.09 - len - 0.03, z + 0.05, M('#9ca3af'), 8);
    });
    defC('rk_curtain_vertical', S('Tirai Vertikal (Vertical Blind)', 2.0, 0.1, 2.2, '#cbd5e1', 'curtain', 'bilah vertikal • bisa buka/tutup', 0), (g, w, d, h, c) => {
        const k = kit(g), mat = M(c, { roughness: 0.7 }), n = Math.max(8, Math.round(w / 0.1)), hh = h - 0.12, z = -d / 2 + 0.04, ang = isOpen() ? 1.25 : 0.02;
        k.Bx(w + 0.04, 0.045, 0.07, 0, h - 0.025, z, metal('#e5e7eb', 0.4));
        for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n, sl = k.Bx((w / n) * 0.96, hh, 0.006, x, 0.03 + hh / 2, z + 0.01, mat, { ry: ang }); void sl; }
        k.Bx(w - 0.1, 0.006, 0.006, 0, 0.05, z + 0.015, M('#9ca3af'));
    });
    defC('rk_curtain_bamboo', S('Tirai Bambu', 1.4, 0.1, 1.8, '#c9a066', 'curtain', 'gulung bambu • bisa naik/turun', 0.7), (g, w, d, h, c) => {
        const k = kit(g), bm = M(c, { roughness: 0.65 }), z = -d / 2 + 0.04, open = isOpen();
        k.B(w + 0.06, 0.05, 0.08, 0, h - 0.025, z, wood('#6b4423', 0.6), 0.01);
        if (!open) { const n = Math.round((h - 0.12) / 0.032); for (let i = 0; i < n; i++) k.C(0.013, 0.013, w - 0.02, 0, h - 0.07 - i * 0.032, z + 0.01, bm, 8, { rz: Math.PI / 2 }); [-1, 1].forEach(s => k.Bx(0.006, h - 0.12, 0.006, s * (w / 2 - 0.12), h / 2 - 0.02, z + 0.025, M('#3f2d1c'))); }
        else { k.C(0.07, 0.07, w - 0.02, 0, h - 0.13, z + 0.03, bm, 14, { rz: Math.PI / 2 }); for (let i = 0; i < 6; i++) k.Bx(0.007, 0.35, 0.006, (i - 2.5) * w * 0.15, h - 0.36, z + 0.04, M('#3f2d1c')); }
    });
    // Gorden bawaan (lipit kain tebal) kini ikut mendukung buka/tutup
    defC('rk_curtain', CURT('Gorden Kain Tebal', 'menempel di dinding • bisa buka/tutup', '#e5e7eb'), (g, w, d, h, c) => { const k = kit(g); rodWithFinials(k, w, h, '#c9a24a'); drape(k, w, h, d, c, {}); });
    ['rk_curtain', 'rk_curtain_sheer', 'rk_curtain_double', 'rk_curtain_wave', 'rk_curtain_roman', 'rk_curtain_roller', 'rk_curtain_vertical', 'rk_curtain_bamboo'].forEach(t => RK.SPECS[t].cat = 'curtain');
    RK.wallMount(['rk_curtain_sheer', 'rk_curtain_double', 'rk_curtain_wave', 'rk_curtain_roman', 'rk_curtain_roller', 'rk_curtain_vertical', 'rk_curtain_bamboo']);

    // =================== SHOWER & KERAN ===================
    const chrome = () => metal('#d9dee5', 0.18);
    def2('rk_shower_rain', S('Shower Hujan (Kepala Saja)', 0.3, 0.45, 0.35, '#d9dee5', 'bath', 'tempel di dinding, tinggi ± 2 m', 1.95), (g, w, d, h) => {
        const k = kit(g), cm = chrome();
        k.C(0.045, 0.045, 0.012, 0, h * 0.5, -d / 2 + 0.006, cm, 16, { rx: Math.PI / 2 });
        tubeBetween(g, [0, h * 0.5, -d / 2], [0, h * 0.5, d / 2 - 0.15], 0.011, cm);
        k.C(0.017, 0.017, 0.07, 0, h * 0.5 - 0.02, d / 2 - 0.15, cm, 10);
        k.C(0.14, 0.14, 0.028, 0, h * 0.5 - 0.07, d / 2 - 0.15, cm, 28);
        k.C(0.12, 0.12, 0.004, 0, h * 0.5 - 0.086, d / 2 - 0.15, M('#9ca3af', { roughness: 0.4 }), 28);
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28, r = 0.075; k.Bx(0.006, 0.01, 0.006, Math.cos(a) * r, h * 0.5 - 0.092, d / 2 - 0.15 + Math.sin(a) * r, M('#4b5563')); }
    });
    def2('rk_shower_hand', S('Shower Tangan + Rel', 0.12, 0.16, 1.0, '#d9dee5', 'bath', 'rel geser + selang, tempel di dinding', 0.9), (g, w, d, h) => {
        const k = kit(g), cm = chrome(), dk = M('#1f2937', { roughness: 0.6 });
        k.C(0.012, 0.012, h, 0, h / 2, -d / 2 + 0.03, cm, 10); [0.03, h - 0.03].forEach(y => k.C(0.02, 0.02, 0.05, 0, y, -d / 2 + 0.025, cm, 10, { rx: Math.PI / 2 }));
        k.B(0.035, 0.06, 0.04, 0, h * 0.62, -d / 2 + 0.06, cm, 0.01); k.C(0.014, 0.011, 0.2, 0, h * 0.62 + 0.1, -d / 2 + 0.085, cm, 10, { rx: 0.08 });
        k.C(0.04, 0.026, 0.035, 0, h * 0.62 + 0.21, -d / 2 + 0.09, cm, 14);
        for (let i = 0; i < 12; i++) { const t = i / 11; k.S(0.006, 0.01 + Math.sin(t * 3.0) * 0.045, h * 0.6 - t * h * 0.5 + Math.sin(t * 6) * 0.03, -d / 2 + 0.07 + t * 0.06, dk); }
    });
    def2('rk_shower_set', S('Shower Set Lengkap (Tiang)', 0.3, 0.4, 2.0, '#d9dee5', 'bath', 'kepala hujan + keran campur + shower tangan', 0.2), (g, w, d, h) => {
        const k = kit(g), cm = chrome();
        k.C(0.016, 0.016, h - 0.1, 0, (h - 0.1) / 2 + 0.05, -d / 2 + 0.05, cm, 12);
        tubeBetween(g, [0, h - 0.12, -d / 2 + 0.05], [0, h - 0.12, d / 2 - 0.12], 0.012, cm);
        k.C(0.13, 0.13, 0.026, 0, h - 0.15, d / 2 - 0.12, cm, 28); k.C(0.012, 0.012, 0.05, 0, h - 0.13, d / 2 - 0.12, cm, 8);
        k.B(0.1, 0.1, 0.05, 0, h * 0.5, -d / 2 + 0.05, cm, 0.02); [-1, 1].forEach(s => k.C(0.02, 0.02, 0.03, s * 0.025, h * 0.5, -d / 2 + 0.09, M('#4b5563', { metalness: 0.5 }), 10, { rx: Math.PI / 2 }));
        k.C(0.014, 0.014, 0.22, 0.0, h * 0.5 - 0.22, -d / 2 + 0.085, cm, 10); k.C(0.04, 0.026, 0.03, 0.0, h * 0.5 - 0.34, -d / 2 + 0.09, cm, 12);
        k.C(0.1, 0.1, 0.012, 0, 0.0, -d / 2 + 0.05, cm, 16);
    });
    def2('rk_tap_wall', S('Keran Dinding', 0.08, 0.18, 0.12, '#d9dee5', 'bath', 'keran tembok untuk bak/ember', 0.6), (g, w, d, h) => {
        const k = kit(g), cm = chrome();
        k.C(0.032, 0.032, 0.012, 0, h / 2, -d / 2 + 0.006, cm, 16, { rx: Math.PI / 2 }); k.C(0.016, 0.016, 0.06, 0, h / 2, -d / 2 + 0.04, cm, 12, { rx: Math.PI / 2 });
        tubeBetween(g, [0, h / 2, -d / 2 + 0.06], [0, h / 2, d / 2 - 0.03], 0.013, cm); k.C(0.017, 0.013, 0.03, 0, h / 2 - 0.01, d / 2 - 0.02, cm, 10);
        k.C(0.02, 0.02, 0.012, 0, h / 2 + 0.04, -d / 2 + 0.05, cm, 10); k.Bx(0.07, 0.012, 0.012, 0, h / 2 + 0.05, -d / 2 + 0.05, cm);
    });
    def2('rk_tap_mixer', S('Keran Campur (Mixer Panel)', 0.22, 0.14, 0.14, '#d9dee5', 'bath', 'dua tuas + pancuran, tempel di dinding', 1.0), (g, w, d, h) => {
        const k = kit(g), cm = chrome(), blue = M('#3b82f6'), red = M('#ef4444');
        k.B(w, 0.07, 0.035, 0, h / 2, -d / 2 + 0.02, cm, 0.015);
        [-1, 1].forEach(s => { k.C(0.02, 0.02, 0.04, s * 0.075, h / 2, -d / 2 + 0.05, cm, 14, { rx: Math.PI / 2 }); k.Bx(0.07, 0.014, 0.014, s * 0.075, h / 2, -d / 2 + 0.075, cm); k.S(0.007, s * 0.075, h / 2, -d / 2 + 0.082, s < 0 ? blue : red); });
        tubeBetween(g, [0, h / 2 - 0.02, -d / 2 + 0.04], [0, h / 2 - 0.02, d / 2 - 0.02], 0.012, cm); k.C(0.016, 0.012, 0.03, 0, h / 2 - 0.035, d / 2 - 0.02, cm, 10);
    });
    def2('rk_valve_angle', S('Katup Keran (Stop Kran Sudut)', 0.07, 0.1, 0.12, '#d9dee5', 'bath', 'stop kran + selang fleksibel', 0.25), (g, w, d, h) => {
        const k = kit(g), cm = chrome();
        k.C(0.026, 0.026, 0.01, 0, h / 2, -d / 2 + 0.005, cm, 14, { rx: Math.PI / 2 }); k.C(0.014, 0.014, 0.05, 0, h / 2, -d / 2 + 0.035, cm, 10, { rx: Math.PI / 2 });
        k.B(0.04, 0.05, 0.04, 0, h / 2, -d / 2 + 0.065, cm, 0.01); k.C(0.01, 0.01, 0.05, 0, h / 2 + 0.05, -d / 2 + 0.065, cm, 8);
        k.C(0.026, 0.026, 0.008, 0, h / 2 + 0.08, -d / 2 + 0.065, M('#ef4444'), 14); k.C(0.009, 0.009, 0.1, 0, h / 2 - 0.07, -d / 2 + 0.065, cm, 8);
        for (let i = 0; i < 8; i++) k.S(0.006, 0.01 + (i % 2) * 0.006, h / 2 - 0.12 - i * 0.012, -d / 2 + 0.065, M('#9ca3af', { metalness: 0.7, roughness: 0.3 }));
    });
    def2('rk_tap_basin', S('Keran Wastafel (Faucet)', 0.12, 0.18, 0.22, '#d9dee5', 'bath', 'taruh di atas wastafel', 0.85), (g, w, d, h) => {
        const k = kit(g), cm = chrome();
        k.C(0.04, 0.045, 0.02, 0, 0.01, 0, cm, 18); k.C(0.016, 0.018, h * 0.6, 0, h * 0.3, -0.02, cm, 14);
        tubeBetween(g, [0, h * 0.6, -0.02], [0, h * 0.75, 0.06], 0.014, cm); k.C(0.018, 0.012, 0.035, 0, h * 0.73, 0.075, cm, 10);
        k.Bx(0.06, 0.014, 0.014, 0.0, h * 0.5, -0.03, cm, { rz: 0.0 }); k.Bx(0.012, 0.045, 0.012, 0.045, h * 0.52, -0.02, cm, { rz: -0.3 });
    });
    def2('rk_bidet_spray', S('Semprotan Bidet (Jet Washer)', 0.08, 0.1, 0.3, '#d9dee5', 'bath', 'tempel di samping kloset', 0.6), (g, w, d, h) => {
        const k = kit(g), cm = chrome();
        k.B(0.05, h * 0.55, 0.035, 0, h * 0.5, -d / 2 + 0.02, cm, 0.01); k.C(0.014, 0.012, h * 0.4, 0, h * 0.55, -d / 2 + 0.06, M('#374151', { roughness: 0.5 }), 10, { rx: -0.1 });
        k.C(0.012, 0.012, 0.03, 0, h * 0.78, -d / 2 + 0.065, cm, 10);
        for (let i = 0; i < 9; i++) k.S(0.005, 0.015 + Math.sin(i * 0.7) * 0.01, h * 0.15 - i * 0.012, -d / 2 + 0.06, M('#9ca3af', { metalness: 0.6 }));
    });
    RK.wallMount(['rk_shower_rain', 'rk_shower_hand', 'rk_shower_set', 'rk_tap_wall', 'rk_tap_mixer', 'rk_valve_angle', 'rk_bidet_spray']);

    // =================== JEMURAN, TEMPAT SAMPAH, RAK SEPATU ===================
    const CLOTH = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#f8fafc', '#ec4899', '#0ea5e9'];
    const shirt = (g, x, yTop, z, col, ry) => {
        const gr = new T.Group(), mt = M(col, { roughness: 0.95 });
        const body = new T.Mesh(new T.BoxGeometry(0.36, 0.52, 0.012), mt); body.position.set(0, -0.28, 0); gr.add(body);
        [-1, 1].forEach(s => { const sl = new T.Mesh(new T.BoxGeometry(0.17, 0.1, 0.012), mt); sl.position.set(s * 0.255, -0.06, 0); sl.rotation.z = -s * 0.45; gr.add(sl); });
        const col2 = new T.Mesh(new T.BoxGeometry(0.1, 0.03, 0.014), M(shade(col, -0.2))); col2.position.set(0, -0.02, 0); gr.add(col2);
        gr.traverse(o => { o.castShadow = true; }); gr.position.set(x, yTop, z); gr.rotation.y = ry || 0; g.add(gr);
    };
    const pants = (g, x, yTop, z, col) => {
        const gr = new T.Group(), mt = M(col, { roughness: 0.95 });
        const top = new T.Mesh(new T.BoxGeometry(0.3, 0.2, 0.012), mt); top.position.y = -0.1; gr.add(top);
        [-1, 1].forEach(s => { const l = new T.Mesh(new T.BoxGeometry(0.135, 0.5, 0.012), mt); l.position.set(s * 0.08, -0.43, 0); gr.add(l); });
        gr.traverse(o => { o.castShadow = true; }); gr.position.set(x, yTop, z); g.add(gr);
    };
    def2('rk_drying_rack', S('Jemuran Lipat (Berdiri)', 1.6, 0.6, 1.1, '#9ca3af', 'laundry', 'rangka lipat + baju', 0), (g, w, d, h) => {
        const k = kit(g), mt = metal('#b8bec7', 0.35);
        [-1, 1].forEach(sx => [-1, 1].forEach(sz => tubeBetween(g, [sx * (w / 2 - 0.03), h, sz * 0.04], [sx * (w / 2 - 0.03), 0.02, sz * (d / 2 - 0.02)], 0.012, mt)));
        [-1, 1].forEach(sz => k.C(0.009, 0.009, w, 0, h, sz * 0.04, mt, 8, { rz: Math.PI / 2 }));
        [-1, 1].forEach(sz => k.C(0.009, 0.009, w, 0, h * 0.5, sz * (d * 0.26), mt, 8, { rz: Math.PI / 2 }));
        [-1, 1].forEach(sx => k.C(0.009, 0.009, d - 0.04, sx * (w / 2 - 0.03), 0.02, 0, mt, 8, { rx: Math.PI / 2 }));
        for (let i = 0; i < 5; i++) shirt(g, -w / 2 + 0.22 + i * 0.3, h, 0.04, CLOTH[i % 8], 0);
        for (let i = 0; i < 4; i++) shirt(g, -w / 2 + 0.3 + i * 0.36, h * 0.5, d * 0.26, CLOTH[(i + 3) % 8], 0);
        pants(g, w / 2 - 0.2, h * 0.5, -d * 0.26, '#1e3a8a');
    });
    def2('rk_clothes_line', S('Tiang Jemuran + Tali', 3.0, 0.3, 2.1, '#6b7280', 'laundry', 'dua tiang, tiga tali, baju', 0), (g, w, d, h) => {
        const k = kit(g), pm = metal('#7b8490', 0.45), rope = M('#e5e7eb', { roughness: 0.9 });
        [-1, 1].forEach(s => { k.C(0.035, 0.04, h, s * (w / 2 - 0.05), h / 2, 0, pm, 12); k.C(0.1, 0.12, 0.06, s * (w / 2 - 0.05), 0.03, 0, M('#9ca3af', { roughness: 0.9 }), 12); k.Bx(0.04, 0.04, d, s * (w / 2 - 0.05), h - 0.04, 0, pm); });
        [-1, 0, 1].forEach(z => k.C(0.004, 0.004, w - 0.1, 0, h - 0.04, z * d * 0.45, rope, 5, { rz: Math.PI / 2 }));
        for (let i = 0; i < 6; i++) shirt(g, -w / 2 + 0.35 + i * 0.42, h - 0.04, 0, CLOTH[i % 8], 0);
        for (let i = 0; i < 3; i++) pants(g, -w / 2 + 0.55 + i * 0.7, h - 0.04, d * 0.45, ['#1e3a8a', '#374151', '#0f766e'][i]);
        [0.4, 1.4].forEach((x, i) => { const t = new T.Mesh(new T.BoxGeometry(0.5, 0.75, 0.014), fabric(['#f8fafc', '#fda4af'][i])); t.position.set(-w / 2 + 0.5 + x * 1.2, h - 0.04 - 0.38, -d * 0.45); t.castShadow = true; g.add(t); });
    });
    def2('rk_rack_clothes', S('Gantungan Baju Berdiri', 1.0, 0.45, 1.65, '#1f2937', 'laundry', 'rel baju + pakaian', 0), (g, w, d, h) => {
        const k = kit(g), mt = metal('#2b2f36', 0.4);
        [-1, 1].forEach(s => { k.C(0.012, 0.012, h, s * (w / 2 - 0.04), h / 2, 0, mt, 8); k.C(0.01, 0.01, d, s * (w / 2 - 0.04), 0.03, 0, mt, 8, { rx: Math.PI / 2 }); });
        k.C(0.012, 0.012, w - 0.06, 0, h - 0.02, 0, mt, 8, { rz: Math.PI / 2 }); k.C(0.008, 0.008, w - 0.06, 0, h * 0.28, d * 0.3, mt, 8, { rz: Math.PI / 2 });
        for (let i = 0; i < 6; i++) { shirt(g, -w / 2 + 0.16 + i * 0.14, h - 0.04, 0, CLOTH[(i + 1) % 8], 1.35); k.Bx(0.005, 0.03, 0.2, -w / 2 + 0.16 + i * 0.14, h - 0.03, 0, mt); }
    });
    // Tempat sampah
    def2('rk_trash_pedal', S('Tempat Sampah Pedal', 0.3, 0.3, 0.55, '#d1d5db', 'trash', 'tutup + pedal injak', 0), (g, w, d, h, c) => {
        const k = kit(g), bd = metal(c, 0.3), lid = M(shade(c, -0.15), { roughness: 0.35, metalness: 0.4 });
        k.C(w * 0.46, w * 0.4, h * 0.86, 0, h * 0.43, 0, bd, 28); k.C(w * 0.49, w * 0.49, 0.025, 0, h * 0.86, 0, lid, 28);
        const cap = new T.Mesh(new T.SphereGeometry(w * 0.47, 24, 10, 0, 6.283, 0, 1.0), lid); cap.position.y = h * 0.865; cap.scale.y = 0.55; cap.castShadow = true; g.add(cap);
        k.S(0.02, 0, h * 0.99, 0, metal('#9ca3af')); k.B(0.12, 0.025, 0.07, 0, 0.03, d / 2 - 0.02, M('#1f2937', { roughness: 0.6 }), 0.01);
    });
    def2('rk_trash_set3', S('Tempat Sampah Pilah 3 (Organik/Anorganik/B3)', 1.1, 0.4, 0.75, '#6b7280', 'trash', 'hijau • kuning • merah', 0), (g, w, d, h) => {
        const k = kit(g), cols = [['#16a34a', 'ORGANIK'], ['#eab308', 'ANORGANIK'], ['#dc2626', 'B3']], bw = w / 3 - 0.03;
        cols.forEach(([col], i) => {
            const x = -w / 2 + (i + 0.5) * (w / 3);
            k.C(bw * 0.5, bw * 0.42, h * 0.78, x, h * 0.39, 0, M('#9ca3af', { roughness: 0.55, metalness: 0.3 }), 20);
            k.C(bw * 0.52, bw * 0.52, 0.06, x, h * 0.8, 0, M(col, { roughness: 0.5 }), 20); k.B(bw * 0.5, 0.18, 0.012, x, h * 0.42, bw * 0.46, M(col, { roughness: 0.6 }), 0.01);
            k.Bx(bw * 0.28, 0.05, 0.05, x, h * 0.82, bw * 0.4, M('#1f2937'));
        });
    });
    def2('rk_trash_big', S('Tong Sampah Besar Beroda', 0.6, 0.7, 1.0, '#166534', 'trash', 'tutup engsel + roda', 0), (g, w, d, h, c) => {
        const k = kit(g), bd = M(c, { roughness: 0.6 }), dk = M('#111827', { roughness: 0.8 });
        const body = new T.Mesh(rboxGeo(w, h * 0.78, d, 0.04), bd); body.position.y = h * 0.43; body.scale.set(1, 1, 1); g.add(body); body.castShadow = true;
        k.B(w + 0.03, 0.05, d + 0.03, 0, h * 0.83, 0, bd, 0.02, { rx: 0 });
        const lid = k.B(w + 0.04, 0.045, d + 0.04, 0, h * 0.86, -0.02, M(shade(c, -0.06), { roughness: 0.55 }), 0.02, { rx: -0.35 }); void lid;
        k.Bx(w * 0.5, 0.05, 0.05, 0, h * 0.77, d / 2 + 0.02, dk);
        [-1, 1].forEach(s => { k.C(0.07, 0.07, 0.05, s * (w / 2 - 0.02), 0.07, -d / 2 + 0.06, dk, 14, { rz: Math.PI / 2 }); k.Bx(0.03, 0.03, 0.05, s * (w / 2 - 0.02), 0.1, d / 2 - 0.1, dk); });
    });
    // Sepatu
    const shoeAt = (g, x, y, z, ry, col) => {
        const gr = new T.Group(), up = M(col, { roughness: 0.6 }), sole = M('#f1f5f9', { roughness: 0.7 });
        const mk = (geo, mt, px, py, pz) => { const m = new T.Mesh(geo, mt); m.position.set(px, py, pz); m.castShadow = true; gr.add(m); return m; };
        mk(rboxGeo(0.095, 0.028, 0.27, 0.012), sole, 0, 0.014, 0); mk(rboxGeo(0.09, 0.075, 0.15, 0.03), up, 0, 0.065, -0.05); mk(rboxGeo(0.088, 0.05, 0.11, 0.03), up, 0, 0.05, 0.07);
        mk(new T.BoxGeometry(0.05, 0.004, 0.06), M('#ffffff'), 0, 0.085, 0.0); gr.position.set(x, y, z); gr.rotation.y = ry; g.add(gr);
    };
    def2('rk_shoe_rack', S('Rak Sepatu Terbuka 3 Susun', 0.8, 0.3, 0.8, '#7c4a2d', 'shoe', 'dengan sepatu', 0), (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.5), n = 3, sh = (h - 0.04) / n;
        [-1, 1].forEach(s => k.B(0.025, h, d, s * (w / 2 - 0.0125), h / 2, 0, wd, 0.006));
        for (let i = 0; i <= n; i++) { const y = 0.04 + i * sh - (i === n ? 0.02 : 0); for (let j = 0; j < 5; j++) k.B(w - 0.05, 0.012, d / 5 - 0.012, 0, y, -d / 2 + (j + 0.5) * (d / 5), wd, 0.004); }
        const cols = ['#1f2937', '#a16207', '#f8fafc', '#b91c1c', '#0f766e', '#6b7280'];
        for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) shoeAt(g, -w / 2 + 0.13 + j * 0.18, 0.05 + i * sh + 0.006, 0, 0, cols[(i * 4 + j) % cols.length]);
    });
    def2('rk_shoe_bench', S('Bangku Sepatu + Lemari', 1.0, 0.35, 0.5, '#a16207', 'shoe', 'duduk + simpan sepatu', 0), (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.5), cs = fabric('#64748b');
        k.B(w, h - 0.07, d, 0, (h - 0.07) / 2, 0, wd, 0.012);
        k.B(w + 0.02, 0.07, d + 0.02, 0, h - 0.035, 0, cs, 0.025);
        const n = 3, cw = w / n;
        for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * cw; k.B(cw - 0.06, h - 0.2, 0.01, x, (h - 0.07) / 2 - 0.02, d / 2 - 0.0, M('#0b0f14', { roughness: 0.9 }), 0.004); shoeAt(g, x - 0.05, 0.03, 0.0, 0, ['#1f2937', '#b91c1c', '#0f766e'][i]); shoeAt(g, x + 0.06, 0.03, 0.0, 0.1, ['#6b7280', '#f8fafc', '#a16207'][i]); }
    });

    // =================== TANGGA BARU ===================
    const SB = RK.stairBuilders;
    const stepCount = h => Math.max(3, Math.round(h / 0.18));
    // Tangga lurus berpegangan kaca
    SB.stairs_glass = (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.45), steel = metal('#a1a8b3', 0.3), dk = M('#1f2937', { roughness: 0.5 }), gl = glassM(), n = stepCount(h), sh = h / n, tr = d / n;
        for (let i = 0; i < n; i++) k.B(w, 0.05, tr + 0.03, 0, sh * (i + 1) - 0.025, -d / 2 + tr * (i + 0.5), wd, 0.012);
        const z0 = -d / 2 + tr * 0.5, z1 = d / 2 - tr * 0.5, y0 = sh - 0.05, y1 = h - 0.05;
        [-1, 1].forEach(s => {
            slabPoly(g, [[z0, y0 - 0.2], [z1, y1 - 0.2], [z1, y1 - 0.06], [z0, y0 - 0.06]], 0.045, s * (w / 2 - 0.04), dk);
            slabPoly(g, [[z0, y0 + 0.02], [z1, y1 + 0.02], [z1, y1 + 0.88], [z0, y0 + 0.88]], 0.012, s * (w / 2 - 0.015), gl);
            tubeBetween(g, [s * (w / 2 - 0.015), y0 + 0.92, z0], [s * (w / 2 - 0.015), y1 + 0.92, z1], 0.022, steel, 12);
            for (let i = 0; i <= 3; i++) { const t = i / 3, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; k.C(0.016, 0.016, 0.06, s * (w / 2 - 0.015), y + 0.05, z, steel, 10); }
        });
        k.B(w, 0.03, 0.12, 0, h - 0.015, d / 2 - 0.06, dk, 0.01);
    };
    // Tangga beton + dinding samping + railing besi
    SB.stairs_concrete = (g, w, d, h, c) => {
        const k = kit(g), con = M(c, { roughness: 0.95 }), gran = M('#cfd3d8', { roughness: 0.35 }), steel = M('#1f2937', { roughness: 0.5, metalness: 0.4 }), n = stepCount(h), sh = h / n, tr = d / n;
        for (let i = 0; i < n; i++) { const top = sh * (i + 1); k.Bx(w, top, tr, 0, top / 2, -d / 2 + tr * (i + 0.5), con); k.B(w - 0.04, 0.025, tr + 0.03, 0, top + 0.0125, -d / 2 + tr * (i + 0.5), gran, 0.008); }
        [-1, 1].forEach(s => {
            slabPoly(g, [[-d / 2, 0], [d / 2, 0], [d / 2, h + 0.18], [-d / 2, sh + 0.18]], 0.1, s * (w / 2 - 0.05), M(shade(c, 0.05), { roughness: 0.95 }));
            tubeBetween(g, [s * (w / 2 - 0.05), sh + 0.18 + 0.7, -d / 2], [s * (w / 2 - 0.05), h + 0.18 + 0.7, d / 2], 0.02, steel);
            for (let i = 0; i <= Math.round(d / 0.14); i++) { const t = i / Math.round(d / 0.14), z = -d / 2 + t * d, y = sh + 0.18 + (h - sh) * t; tubeBetween(g, [s * (w / 2 - 0.05), y, z], [s * (w / 2 - 0.05), y + 0.7, z], 0.007, steel, 6); }
        });
    };
    // Tangga tulang ikan (satu balok tengah, anak tangga kayu melayang)
    SB.stairs_open = (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.45), steel = M('#9ca3af', { roughness: 0.3, metalness: 0.85 }), dk = M('#111827', { roughness: 0.5 }), n = stepCount(h), sh = h / n, tr = d / n;
        for (let i = 0; i < n; i++) k.B(w, 0.055, tr + 0.04, 0, sh * (i + 1) - 0.0275, -d / 2 + tr * (i + 0.5), wd, 0.014);
        const z0 = -d / 2 + tr * 0.5, z1 = d / 2 - tr * 0.5, y0 = sh - 0.055, y1 = h - 0.055;
        slabPoly(g, [[z0 - 0.05, y0 - 0.22], [z1 + 0.05, y1 - 0.22], [z1 + 0.05, y1 - 0.02], [z0 - 0.05, y0 - 0.02]], 0.12, 0, dk);
        const x = w / 2 - 0.02;
        tubeBetween(g, [x, y0 + 0.95, z0], [x, y1 + 0.95, z1], 0.02, steel, 10);
        for (let i = 0; i < n; i += 1) { const z = -d / 2 + tr * (i + 0.5), y = sh * (i + 1); tubeBetween(g, [x, y, z], [x, y + 0.95, z], 0.005, steel, 6); }
        for (let r = 1; r <= 4; r++) tubeBetween(g, [x, y0 + r * 0.19, z0], [x, y1 + r * 0.19, z1], 0.003, steel, 5);
    };
    // Tangga L dengan tiga anak tangga kipas (winder) di tikungan
    SB.stairs_winder = (g, w, d, h, c) => {
        const k = kit(g), con = M(c, { roughness: 0.65 }), steel = M('#1f2937', { roughness: 0.5, metalness: 0.4 }), n = stepCount(h), sh = h / n;
        const sw = Math.min(1.1, w * 0.45, d * 0.45), LA = d - sw, LB = w - sw, W = 3;
        const nA = Math.max(1, Math.min(n - W - 1, Math.round((n - W) * LA / (LA + LB)))), nB = Math.max(1, n - nA - W);
        const trA = LA / nA, ax = -w / 2 + sw / 2;
        for (let i = 0; i < nA; i++) { const top = sh * (i + 1); k.Bx(sw, top, trA, ax, top / 2, -d / 2 + trA * (i + 0.5), con); }
        const px = -w / 2 + sw, pz = d / 2 - sw; // sudut dalam tikungan
        const edge = a => { const dx = Math.cos(a), dz = Math.sin(a), t = Math.min(dx < -1e-6 ? sw / -dx : 1e9, dz > 1e-6 ? sw / dz : 1e9); return [px + dx * t, pz + dz * t]; };
        for (let q = 0; q < W; q++) { // kipas: arah (-1,0) -> (0,1), dibagi 3
            const a0 = Math.PI - (q * (Math.PI / 2)) / W, a1 = Math.PI - ((q + 1) * (Math.PI / 2)) / W, top = sh * (nA + q + 1);
            const pts = [[px, pz], edge(a0)]; if (q === 1) pts.push([px - sw, pz + sw]); pts.push(edge(a1));
            const sh2 = new T.Shape(); pts.forEach(([x, z], i) => (i ? sh2.lineTo(x, z) : sh2.moveTo(x, z)));
            const geo = new T.ExtrudeGeometry(sh2, { depth: top, bevelEnabled: false }); geo.rotateX(Math.PI / 2);
            const m = new T.Mesh(geo, con); m.position.y = top; m.castShadow = m.receiveShadow = true; g.add(m);
        }
        const trB = LB / nB;
        for (let i = 0; i < nB; i++) { const top = sh * (nA + W + i + 1); k.Bx(trB, top, sw, px + trB * (i + 0.5), top / 2, d / 2 - sw / 2, con); }
        tubeBetween(g, [-w / 2 + 0.03, sh + 0.9, -d / 2], [-w / 2 + 0.03, sh * (nA + 1) + 0.9, pz + 0.0], 0.02, steel);
        tubeBetween(g, [-w / 2 + 0.03, sh * (nA + 1) + 0.9, pz], [-w / 2 + 0.03, sh * (nA + W) + 0.9, d / 2 - 0.03], 0.02, steel);
        tubeBetween(g, [-w / 2 + 0.03, sh * (nA + W) + 0.9, d / 2 - 0.03], [w / 2, h + 0.9, d / 2 - 0.03], 0.02, steel);
    };
    // Tangga lengkung seperempat putaran (helix) dengan tiang tengah
    SB.stairs_curved = (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.45), steel = M('#9ca3af', { roughness: 0.3, metalness: 0.8 }), dk = M('#1f2937', { roughness: 0.5 }), n = stepCount(h), sh = h / n;
        const R = Math.min(w, d), r = R * 0.38, cx0 = -w / 2, cz0 = -d / 2;
        const P = (rr, a) => [cx0 + Math.cos(a) * rr, cz0 + Math.sin(a) * rr];
        k.C(0.07, 0.07, h + 0.05, cx0, (h + 0.05) / 2, cz0, dk, 14);
        for (let i = 0; i < n; i++) {
            const a0 = (i / n) * (Math.PI / 2), a1 = ((i + 1) / n) * (Math.PI / 2), top = sh * (i + 1), s2 = new T.Shape();
            const pts = [P(r, a0), P(R, a0), P((R) * 1.0, (a0 + a1) / 2), P(R, a1), P(r, a1)];
            pts.forEach(([x, z], j) => (j ? s2.lineTo(x, z) : s2.moveTo(x, z)));
            const geo = new T.ExtrudeGeometry(s2, { depth: 0.06, bevelEnabled: false }); geo.rotateX(Math.PI / 2);
            const m = new T.Mesh(geo, wd); m.position.y = top; m.castShadow = m.receiveShadow = true; g.add(m);
            const [ox, oz] = P(R - 0.03, (a0 + a1) / 2); tubeBetween(g, [ox, top, oz], [ox, top + 0.9, oz], 0.008, steel, 6);
        }
        for (let i = 0; i < n; i++) { const am = ((i + 0.5) / n) * (Math.PI / 2), an = ((i + 1.5) / n) * (Math.PI / 2); const [x1, z1] = P(R - 0.03, am), [x2, z2] = P(R - 0.03, an); if (i < n - 1) tubeBetween(g, [x1, sh * (i + 1) + 0.9, z1], [x2, sh * (i + 2) + 0.9, z2], 0.018, steel, 8); }
    };
    // Tangga loteng lipat
    SB.stairs_attic = (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.55), steel = metal('#6b7280', 0.4), n = Math.max(5, Math.round(h / 0.27));
        const z0 = -d / 2 + 0.06, z1 = d / 2 - 0.2, y1 = h - 0.05;
        [-1, 1].forEach(s => slabPoly(g, [[z0, 0], [z0 + 0.09, 0], [z1 + 0.05, y1], [z1 - 0.04, y1]], 0.045, s * (w / 2 - 0.03), wd));
        for (let i = 1; i <= n; i++) { const t = (i - 0.4) / (n + 0.2), z = z0 + (z1 - z0) * t, y = y1 * t; k.B(w - 0.08, 0.03, 0.09, 0, y, z + 0.03, wd, 0.008); }
        const fy = h, fz = d / 2 - 0.35;
        k.B(w + 0.14, 0.04, 0.07, 0, fy, fz - 0.45, wood('#e5e7eb', 0.6), 0.01); k.B(w + 0.14, 0.04, 0.07, 0, fy, fz + 0.45, wood('#e5e7eb', 0.6), 0.01);
        [-1, 1].forEach(s => k.B(0.07, 0.04, 0.9, s * (w / 2 + 0.05), fy, fz, wood('#e5e7eb', 0.6), 0.01));
        k.B(w, 0.03, 0.82, 0, fy + 0.02, fz, wood('#f1f5f9', 0.6), 0.008, { rx: -0.0 });
        [-1, 1].forEach(s => tubeBetween(g, [s * (w / 2 - 0.02), fy - 0.02, fz - 0.4], [s * (w / 2 - 0.02), y1 * 0.5, z0 + (z1 - z0) * 0.5], 0.008, steel, 6));
    };
    ['stairs_glass', 'stairs_concrete', 'stairs_open', 'stairs_winder', 'stairs_curved', 'stairs_attic'].forEach(t => { RK.SPECS[t] = RK.SPECS[t] || null; });
    const ST = (name, w, d, h, col, hint) => ({ name, width: w, depth: d, height: h, elevation: 0, color: col, cat: 'stairs', hint });
    [['stairs_glass', ST('Tangga Pegangan Kaca', 1.1, 4.4, 3.0, '#b08968', 'kayu + kaca bening • naik satu lantai')],
     ['stairs_concrete', ST('Tangga Beton + Railing Besi', 1.1, 4.4, 3.0, '#9ca3af', 'beton plester • naik satu lantai')],
     ['stairs_open', ST('Tangga Tulang Ikan', 0.95, 4.2, 3.0, '#a16207', 'satu balok tengah • melayang')],
     ['stairs_winder', ST('Tangga L Kipas (Winder)', 2.6, 3.4, 3.0, '#b08968', 'tikungan tanpa bordes datar')],
     ['stairs_curved', ST('Tangga Lengkung ¼ Putaran', 2.4, 2.4, 3.0, '#c08552', 'melengkung di sudut ruang')],
     ['stairs_attic', ST('Tangga Loteng Lipat', 0.7, 1.9, 2.8, '#b08968', 'untuk akses plafon/loteng')]].forEach(([t, s]) => {
        RK.SPECS[t] = s; CONSTRUCTION_ITEMS[t] = { name: s.name, width: s.width, depth: s.depth, height: s.height, elevation: 0, color: s.color }; FURNITURE_CATALOG[t] = CONSTRUCTION_ITEMS[t];
    });

    // =================== RUMPUT YANG LEBIH NATURAL ===================
    const grassCache = {};
    function grassTex(hex) {
        if (grassCache[hex]) return grassCache[hex];
        const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), col = new T.Color(hex);
        g.fillStyle = hex; g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 64) { g.fillStyle = (y / 64) % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)'; g.fillRect(0, y, 256, 64); } // garis bekas potong
        for (let i = 0; i < 3600; i++) {
            const x = rand() * 256, y = rand() * 256, l = 3 + rand() * 6, dk = rand() < 0.5, c2 = col.clone().offsetHSL((rand() - 0.5) * 0.03, 0.05, dk ? -0.08 - rand() * 0.08 : 0.04 + rand() * 0.1);
            g.strokeStyle = '#' + c2.getHexString(); g.globalAlpha = 0.55; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 2.4, y - l); g.stroke();
        }
        g.globalAlpha = 1; const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(0.6, 0.6); t.anisotropy = 4; grassCache[hex] = t; return t;
    }
    const bladeGeo = (() => { const gm = new T.ConeGeometry(0.009, 0.06, 3); gm.translate(0, 0.03, 0); return gm; })();
    function scatterBlades(g, color, count, h, inside) {
        if (count < 1) return;
        const im = new T.InstancedMesh(bladeGeo, new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), count), mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), pos = new T.Vector3(), sc = new T.Vector3(), base = new T.Color(color);
        let placed = 0, tries = 0;
        while (placed < count && tries < count * 6) {
            tries++; const p = inside(); if (!p) continue;
            const s = 0.7 + rand() * 0.9; e.set((rand() - 0.5) * 0.5, rand() * 6.28, (rand() - 0.5) * 0.5); q.setFromEuler(e);
            pos.set(p[0], h - 0.004, p[1]); sc.set(s, s * (0.8 + rand() * 0.8), s); mt.compose(pos, q, sc); im.setMatrixAt(placed, mt);
            im.setColorAt(placed, base.clone().offsetHSL((rand() - 0.5) * 0.025, 0.05, (rand() - 0.35) * 0.16)); placed++;
        }
        im.count = placed; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.receiveShadow = true; g.add(im);
    }
    const lawnMat = c => new T.MeshStandardMaterial({ color: '#ffffff', map: grassTex('#' + new T.Color(c).getHexString()), roughness: 1 });
    RK.defOverride('gdn_lawn', (g, w, d, h, c) => {
        const base = new T.Mesh(rboxGeo(w, d, h, Math.min(0.35, w / 4, d / 4)), lawnMat(c)); base.rotation.x = -Math.PI / 2; base.position.y = h / 2; base.receiveShadow = true; g.add(base);
        const cnt = Math.min(3600, Math.round(w * d * 230)), rr = Math.min(0.35, w / 4, d / 4);
        scatterBlades(g, c, cnt, h, () => { const x = (rand() - 0.5) * (w - 0.08), z = (rand() - 0.5) * (d - 0.08); const cx = Math.abs(x) - (w / 2 - rr), cz = Math.abs(z) - (d / 2 - rr); return (cx > 0 && cz > 0 && Math.hypot(cx, cz) > rr - 0.04) ? null : [x, z]; });
    });
    RK.defOverride('gdn_lawn_round', (g, w, d, h, c) => {
        const base = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, h, 48), [new T.MeshStandardMaterial({ color: shade(c, -0.1), roughness: 1 }), lawnMat(c), new T.MeshStandardMaterial({ color: shade(c, -0.1), roughness: 1 })]);
        base.scale.set(w, 1, d); base.position.y = h / 2; base.receiveShadow = true; g.add(base);
        // UV tutup silinder 0..1 -> atur ulang agar teks rumput tidak terlalu besar
        const cnt = Math.min(3600, Math.round(Math.PI * w * d / 4 * 230));
        scatterBlades(g, c, cnt, h, () => { const a = rand() * 6.28, r = Math.sqrt(rand()) * 0.47; return [Math.cos(a) * r * w, Math.sin(a) * r * d]; });
    });
    const LAWN_FREE = S('Rumput Bentuk Bebas', 4.0, 3.0, 0.06, '#5fae4b', 'garden', 'tepi melengkung natural', 0);
    def2('rk_lawn_free', LAWN_FREE, (g, w, d, h, c) => {
        const R = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(Math.round(w * 13 + d * 7) + 11);
        const ctrl = []; const N = 9; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, r = 0.36 + R() * 0.14; ctrl.push(new T.Vector2(Math.cos(a) * r * w, Math.sin(a) * r * d)); }
        const poly = new T.CatmullRomCurve3(ctrl.map(p => new T.Vector3(p.x, p.y, 0)), true, 'catmullrom', 0.5).getPoints(70).map(p => new T.Vector2(p.x, p.y));
        const shape = new T.Shape(poly), geo = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }); geo.rotateX(Math.PI / 2);
        const base = new T.Mesh(geo, lawnMat(c)); base.position.y = h; base.receiveShadow = true; g.add(base);
        const inPoly = (x, y) => { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { if (((poly[i].y > y) !== (poly[j].y > y)) && (x < ((poly[j].x - poly[i].x) * (y - poly[i].y)) / (poly[j].y - poly[i].y) + poly[i].x)) ins = !ins; } return ins; };
        scatterBlades(g, c, Math.min(3600, Math.round(w * d * 0.7 * 230)), h, () => { const x = (rand() - 0.5) * w, y = (rand() - 0.5) * d; return inPoly(x, y) ? [x, y] : null; });
    });
    if (typeof GROUND_COVER_TYPES !== 'undefined' && !GROUND_COVER_TYPES.includes('rk_lawn_free')) GROUND_COVER_TYPES.push('rk_lawn_free');
    const gc = CONSTRUCTION_CATS.find(cat => cat.id === 'ground'); if (gc && !gc.variants.some(v => v.item === 'rk_lawn_free')) gc.variants.push({ name: LAWN_FREE.name, item: 'rk_lawn_free', hint: LAWN_FREE.hint });

    // =================== KATALOG ===================
    const cat = (id, name, icon, list) => RK.addCat(id, name, icon, list);
    // Gorden bawaan lama (rk_curtain) dipindah ke kategori baru; hapus dari "Dekorasi" agar tidak ganda
    const deco = CONSTRUCTION_CATS.find(cx => cx.id === 'rk_decor'); if (deco) deco.variants = deco.variants.filter(v => v.item !== 'rk_curtain');
    cat('rk_curtains', 'Gorden & Tirai', '🪟', ['rk_curtain', 'rk_curtain_sheer', 'rk_curtain_double', 'rk_curtain_wave', 'rk_curtain_roman', 'rk_curtain_roller', 'rk_curtain_vertical', 'rk_curtain_bamboo']);
    cat('rk_bathfix', 'Shower & Keran', '🚿', ['rk_shower_rain', 'rk_shower_hand', 'rk_shower_set', 'rk_tap_wall', 'rk_tap_mixer', 'rk_tap_basin', 'rk_valve_angle', 'rk_bidet_spray']);
    cat('rk_laundry', 'Jemuran', '👕', ['rk_drying_rack', 'rk_clothes_line', 'rk_rack_clothes']);
    cat('rk_trash', 'Tempat Sampah', '🗑️', ['rk_trash_pedal', 'rk_trash_set3', 'rk_trash_big']);
    cat('rk_shoes', 'Rak Sepatu', '👟', ['rk_shoe_rack', 'rk_shoe_bench']);
    const stairsCat = CONSTRUCTION_CATS.find(cx => cx.id === 'stairs');
    if (stairsCat) ['stairs_glass', 'stairs_concrete', 'stairs_open', 'stairs_winder', 'stairs_curved', 'stairs_attic'].forEach(t => { if (!stairsCat.variants.some(v => v.item === t)) stairsCat.variants.push({ name: RK.SPECS[t].name, item: t, hint: RK.SPECS[t].hint }); });
    if (typeof renderConstructionPanel === 'function') renderConstructionPanel();
})();
