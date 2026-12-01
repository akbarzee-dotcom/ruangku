/* RuangKu - Aset premium: model 3D prosedural (tepi membulat, tekstur kayu/kain, detail).
   100% buatan sendiri, tanpa berkas model luar, jadi gratis dan tanpa masalah lisensi.
   Dimuat setelah app.js. Mengganti model furnitur dasar dan menambah aset baru berawalan "rk_". */
(function () {
    'use strict';
    if (typeof THREE === 'undefined' || typeof CONSTRUCTION_ITEMS === 'undefined') return;
    const T = THREE;

    // ---------- Tekstur buatan (canvas), disimpan agar tidak dibuat ulang ----------
    const texCache = {};
    function canvasTex(key, size, draw, repeat) {
        if (texCache[key]) return texCache[key];
        const c = document.createElement('canvas'); c.width = c.height = size;
        draw(c.getContext('2d'), size);
        const t = new T.CanvasTexture(c);
        t.wrapS = t.wrapT = T.RepeatWrapping;
        if (repeat) t.repeat.set(repeat, repeat);
        t.anisotropy = 4;
        texCache[key] = t;
        return t;
    }
    const rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    function woodTex(hex) {
        return canvasTex('wood' + hex, 256, (g, S) => {
            g.fillStyle = hex; g.fillRect(0, 0, S, S);
            for (let i = 0; i < 70; i++) {
                const y0 = rand() * S, amp = 1 + rand() * 4, k = 1 + Math.floor(rand() * 2), ph = rand() * 6.28;
                const dark = rand() < 0.6;
                g.strokeStyle = dark ? `rgba(40,20,5,${0.05 + rand() * 0.1})` : `rgba(255,235,200,${0.04 + rand() * 0.06})`;
                g.lineWidth = 0.6 + rand() * 2.2;
                [-S, 0, S].forEach(off => {
                    g.beginPath();
                    for (let x = 0; x <= S; x += 8) { const y = y0 + off + amp * Math.sin((x / S) * Math.PI * 2 * k + ph); x ? g.lineTo(x, y) : g.moveTo(x, y); }
                    g.stroke();
                });
            }
        }, 1);
    }
    function weaveBump() { // serat halus acak (bukan pola kotak) agar kain terlihat berbutir tanpa moire
        return canvasTex('weave', 128, (g, S) => {
            g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
            const img = g.getImageData(0, 0, S, S), d = img.data;
            for (let i = 0; i < d.length; i += 4) { const v = 128 + (rand() - 0.5) * 70; d[i] = d[i + 1] = d[i + 2] = v; }
            g.putImageData(img, 0, 0);
        }, 5);
    }
    function marbleTex() {
        return canvasTex('marble', 256, (g, S) => {
            g.fillStyle = '#f1f1ee'; g.fillRect(0, 0, S, S);
            for (let i = 0; i < 9; i++) {
                g.strokeStyle = `rgba(90,95,105,${0.15 + rand() * 0.25})`; g.lineWidth = 0.6 + rand() * 1.6;
                g.beginPath(); let x = rand() * S, y = 0; g.moveTo(x, y);
                while (y < S) { x += (rand() - 0.5) * 38; y += 12 + rand() * 16; g.lineTo(x, y); } g.stroke();
            }
        }, 1);
    }
    function artTex(seed) {
        return canvasTex('art' + seed, 256, (g, S) => {
            const pal = [['#0f766e', '#f59e0b', '#fde68a', '#1e3a8a'], ['#be123c', '#fb923c', '#fef3c7', '#334155'], ['#166534', '#a3e635', '#ecfccb', '#0f172a']][seed % 3];
            g.fillStyle = pal[2]; g.fillRect(0, 0, S, S);
            for (let i = 0; i < 7; i++) { g.fillStyle = pal[i % 4]; g.globalAlpha = 0.55 + rand() * 0.4; g.beginPath(); g.arc(rand() * S, rand() * S, 25 + rand() * 70, 0, 6.28); g.fill(); }
            g.globalAlpha = 1;
        });
    }
    function rugTex(hex) {
        return canvasTex('rug' + hex, 256, (g, S) => {
            const c = new T.Color(hex), light = '#' + c.clone().offsetHSL(0, -0.1, 0.2).getHexString(), dark = '#' + c.clone().offsetHSL(0, 0, -0.18).getHexString();
            g.fillStyle = hex; g.fillRect(0, 0, S, S);
            g.strokeStyle = light; g.lineWidth = 10; g.strokeRect(14, 14, S - 28, S - 28);
            g.strokeStyle = dark; g.lineWidth = 3; g.strokeRect(34, 34, S - 68, S - 68);
            g.fillStyle = light; g.globalAlpha = 0.6;
            g.beginPath(); g.moveTo(S / 2, 70); g.lineTo(S - 70, S / 2); g.lineTo(S / 2, S - 70); g.lineTo(70, S / 2); g.closePath(); g.fill();
            g.globalAlpha = 1; g.fillStyle = dark; g.beginPath(); g.arc(S / 2, S / 2, 26, 0, 6.28); g.fill();
        });
    }

    // ---------- Bahan ----------
    const M = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0 }, o || {}));
    const fabric = c => M(c, { roughness: 0.95, bumpMap: weaveBump(), bumpScale: 0.18 });
    const leather = c => M(c, { roughness: 0.5 });
    const wood = (c, r) => M('#ffffff', { map: woodTex(c), roughness: r == null ? 0.55 : r });
    const metal = (c, r) => M(c || '#c7ccd4', { roughness: r == null ? 0.25 : r, metalness: 0.9 });
    const glassM = () => M('#bfe6f5', { roughness: 0.05, transparent: true, opacity: 0.3, metalness: 0.1, side: T.DoubleSide, depthWrite: false });
    const shade = (c, l) => '#' + new T.Color(c).offsetHSL(0, 0, l).getHexString();

    // ---------- Bentuk dasar ----------
    function rboxGeo(w, h, d, r) {
        const b = Math.max(0.002, Math.min(r * 0.8, d / 2.4, 0.03));
        const iw = Math.max(0.002, w - 2 * b), ih = Math.max(0.002, h - 2 * b);
        const rr = Math.max(0.001, Math.min(r - b, iw / 2 - 0.0005, ih / 2 - 0.0005));
        const x = -iw / 2, y = -ih / 2, s = new T.Shape();
        s.moveTo(x + rr, y); s.lineTo(x + iw - rr, y); s.quadraticCurveTo(x + iw, y, x + iw, y + rr);
        s.lineTo(x + iw, y + ih - rr); s.quadraticCurveTo(x + iw, y + ih, x + iw - rr, y + ih);
        s.lineTo(x + rr, y + ih); s.quadraticCurveTo(x, y + ih, x, y + ih - rr);
        s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
        const depth = Math.max(0.002, d - 2 * b);
        const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 });
        g.translate(0, 0, -depth / 2);
        return g;
    }
    // Pembangun: g = group, semua posisi lokal (x lebar, y naik, z kedalaman; depan = +z)
    function kit(g) {
        const put = (geo, mat, x, y, z, o) => {
            const m = new T.Mesh(geo, mat); m.position.set(x, y, z);
            if (o) { if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.sx) m.scale.set(o.sx, o.sy || 1, o.sz || 1); }
            m.castShadow = !(o && o.noShadow); m.receiveShadow = true; g.add(m); return m;
        };
        return {
            put,
            B: (w, h, d, x, y, z, mat, r, o) => put(rboxGeo(w, h, d, r == null ? 0.02 : r), mat, x, y, z, o),
            Bx: (w, h, d, x, y, z, mat, o) => put(new T.BoxGeometry(w, h, d), mat, x, y, z, o),
            C: (rt, rb, h, x, y, z, mat, seg, o) => put(new T.CylinderGeometry(rt, rb, h, seg || 20), mat, x, y, z, o),
            S: (r, x, y, z, mat, o) => put(new T.SphereGeometry(r, 18, 12), mat, x, y, z, o),
            Tor: (R, r, x, y, z, mat, o) => put(new T.TorusGeometry(R, r, 8, 28), mat, x, y, z, o),
            Cone: (r, h, x, y, z, mat, seg, o) => put(new T.ConeGeometry(r, h, seg || 14), mat, x, y, z, o)
        };
    }

    const BUILD = {};
    const SPECS = {};
    const OVERRIDES = {};
    const def = (type, spec, fn, isOverride) => { (isOverride ? OVERRIDES : SPECS)[type] = spec; BUILD[type] = fn; };

    // =================== PENGGANTI MODEL DASAR (lebih detail) ===================
    def('sofa', null, (g, w, d, h, c) => {
        const k = kit(g), f = fabric(c), f2 = fabric(shade(c, 0.06)), lg = h > 0 ? 0.13 : 0.1, dark = wood('#5b3a21', 0.5);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.C(0.022, 0.014, lg, sx * (w / 2 - 0.11), lg / 2, sz * (d / 2 - 0.12), dark, 10));
        k.B(w, 0.2, d, 0, lg + 0.1, 0, f, 0.05);
        const armH = h * 0.56;
        [-1, 1].forEach(s => k.B(0.17, armH - lg, d, s * (w / 2 - 0.085), lg + (armH - lg) / 2, 0, f, 0.07));
        k.B(w - 0.34, h - lg - 0.1, 0.22, 0, lg + 0.1 + (h - lg - 0.1) / 2, -d / 2 + 0.11, f, 0.08);
        const n = w > 1.75 ? 3 : 2, cw = (w - 0.34) / n;
        for (let i = 0; i < n; i++) {
            const x = -((w - 0.34) / 2) + cw * (i + 0.5);
            k.B(cw - 0.02, 0.15, d - 0.28, x, lg + 0.27, 0.07, f2, 0.06);
            k.B(cw - 0.05, 0.4, 0.14, x, lg + 0.54, -d / 2 + 0.3, f2, 0.07, { rx: -0.17 });
        }
        const acc = fabric(shade(c, -0.12));
        k.B(0.4, 0.4, 0.11, -w / 2 + 0.4, lg + 0.5, -d / 2 + 0.38, acc, 0.06, { rx: -0.2, rz: 0.15 });
        k.B(0.36, 0.36, 0.11, w / 2 - 0.4, lg + 0.48, -d / 2 + 0.38, M('#e2b659', { roughness: 0.9, bumpMap: weaveBump(), bumpScale: 0.15 }), 0.06, { rx: -0.2, rz: -0.12 });
    }, true);

    def('table', null, (g, w, d, h, c) => {
        const k = kit(g), top = wood(c, 0.4), leg = wood(shade(c, -0.12), 0.5);
        k.B(w, 0.045, d, 0, h - 0.0225, 0, top, 0.025);
        k.B(w - 0.12, 0.07, d - 0.12, 0, h - 0.08, 0, leg, 0.02);
        const lx = w / 2 - 0.08, lz = d / 2 - 0.08;
        [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([x, z]) => k.C(0.028, 0.018, h - 0.05, x, (h - 0.05) / 2, z, leg, 12));
        k.B(w - 0.2, 0.025, d - 0.2, 0, 0.13, 0, leg, 0.01);
        k.B(0.2, 0.012, 0.14, -w * 0.18, h + 0.006, 0, M('#334155', { roughness: 0.6 }), 0.004);
        k.C(0.04, 0.03, 0.09, w * 0.24, h + 0.045, 0.05, M('#f8fafc', { roughness: 0.3 }), 16);
    }, true);

    def('bed', null, (g, w, d, h, c) => {
        const k = kit(g), fr = wood('#7a4a2a', 0.5), lin = fabric(c), lin2 = fabric(shade(c, -0.08)), accent = fabric('#0369a1');
        const baseH = h * 0.4;
        k.B(w, baseH, d, 0, baseH / 2 + 0.06, 0, fr, 0.03);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.B(0.07, 0.08, 0.07, sx * (w / 2 - 0.06), 0.04, sz * (d / 2 - 0.06), fr, 0.02));
        k.B(w + 0.06, h * 1.9, 0.09, 0, h * 0.95 + 0.04, -d / 2 + 0.045, fr, 0.03);
        k.B(w - 0.12, h * 1.25, 0.07, 0, h * 0.95 + 0.04, -d / 2 + 0.115, fabric('#a8a29e'), 0.05);
        const my = baseH + 0.06 + 0.11;
        k.B(w * 0.95, 0.22, d * 0.94, 0, my, 0.02, lin, 0.06);
        k.B(w * 0.97, 0.05, d * 0.58, 0, my + 0.14, d * 0.19, lin2, 0.03);
        k.B(w * 0.97, 0.1, 0.34, 0, my + 0.13, -d * 0.1 + 0.02, accent, 0.05);
        const pn = w > 1.3 ? 2 : 1, pw = (w * 0.86) / pn;
        for (let i = 0; i < pn; i++) k.B(pw - 0.06, 0.13, 0.4, -w * 0.43 + pw * (i + 0.5) + 0.03, my + 0.18, -d / 2 + 0.34, lin, 0.06, { rx: -0.25 });
    }, true);

    def('wardrobe', null, (g, w, d, h, c) => {
        const k = kit(g), body = wood(c, 0.5), door = wood(shade(c, 0.05), 0.45), hand = metal('#d4af37', 0.3);
        k.B(w, h - 0.1, d, 0, 0.1 + (h - 0.1) / 2, 0, body, 0.015);
        k.Bx(w - 0.04, 0.08, d - 0.06, 0, 0.04, -0.01, M('#27272a', { roughness: 0.6 }));
        const n = Math.max(2, Math.round(w / 0.5)), dw = w / n;
        for (let i = 0; i < n; i++) {
            const x = -w / 2 + dw * (i + 0.5);
            k.B(dw - 0.012, h - 0.16, 0.025, x, 0.1 + (h - 0.16) / 2 + 0.01, d / 2 + 0.005, door, 0.012);
            k.B(dw - 0.1, h * 0.28, 0.012, x, 0.1 + h * 0.62, d / 2 + 0.024, body, 0.01);
            k.B(dw - 0.1, h * 0.28, 0.012, x, 0.1 + h * 0.22, d / 2 + 0.024, body, 0.01);
            const side = i % 2 ? -1 : 1;
            k.C(0.008, 0.008, 0.16, x + side * (dw / 2 - 0.045), 0.1 + h * 0.46, d / 2 + 0.045, hand, 8);
        }
    }, true);

    def('desk', null, (g, w, d, h, c) => {
        const k = kit(g), top = wood(c, 0.4), leg = metal('#2b2f36', 0.4);
        k.B(w, 0.04, d, 0, h - 0.02, 0, top, 0.02);
        [-1, 1].forEach(s => k.Bx(0.04, h - 0.04, d - 0.1, s * (w / 2 - 0.05), (h - 0.04) / 2, 0, leg));
        k.B(0.42, 0.45, d - 0.14, w / 2 - 0.3, h - 0.28, 0, wood(shade(c, -0.05), 0.5), 0.015);
        [0.1, 0.28].forEach(y => k.B(0.38, 0.015, 0.012, w / 2 - 0.3, h - 0.5 + y + 0.1, (d - 0.14) / 2 + 0.008, metal('#d4af37'), 0.005));
        const cz = d / 2 + 0.32, seat = leather('#334155');
        k.B(0.42, 0.07, 0.42, -0.15, 0.46, cz, seat, 0.04);
        k.B(0.4, 0.4, 0.05, -0.15, 0.7, cz - 0.2, seat, 0.04, { rx: 0.08 });
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.C(0.014, 0.012, 0.43, -0.15 + sx * 0.17, 0.215, cz + sz * 0.17, leg, 8));
        k.B(0.34, 0.22, 0.015, -0.2, h + 0.15, -d * 0.2, M('#0b0f14', { roughness: 0.2 }), 0.01);
        k.C(0.02, 0.03, 0.12, -0.2, h + 0.06, -d * 0.2, leg, 10);
    }, true);

    def('plant', null, (g, w, d, h, c) => {
        const k = kit(g), pot = M('#e7e5e4', { roughness: 0.55 }), leaf = M(shade(c, -0.05), { roughness: 0.8 }), leaf2 = M(c, { roughness: 0.8 });
        const ph = Math.min(0.32, h * 0.28), pr = Math.max(0.12, w * 0.4);
        k.C(pr, pr * 0.72, ph, 0, ph / 2, 0, pot, 24);
        k.C(pr * 0.9, pr * 0.9, 0.02, 0, ph - 0.005, 0, M('#3b2a1a', { roughness: 1 }), 20);
        k.C(0.018, 0.026, h * 0.55, 0, ph + h * 0.275, 0, M('#6b4a2b', { roughness: 0.9 }), 8);
        const n = 22;
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 * 2.4, up = 0.25 + (i / n) * 0.7, r = (1 - up * 0.45) * w * 0.55;
            const geo = new T.SphereGeometry(1, 10, 8); geo.scale(0.1 + 0.05 * (1 - up), 0.012, 0.19);
            const m = new T.Mesh(geo, i % 2 ? leaf : leaf2);
            m.position.set(Math.cos(a) * r * 0.6, ph + h * (0.3 + up * 0.62), Math.sin(a) * r * 0.6);
            m.rotation.set(0.5 - up * 0.3, -a + Math.PI / 2, 0.2 * Math.sin(i)); m.castShadow = true; g.add(m);
        }
    }, true);

    def('rug', null, (g, w, d, h, c) => {
        const t = rugTex(c);
        const m = new T.Mesh(rboxGeo(w, d, 0.02, 0.05), M('#ffffff', { map: t, roughness: 1 }));
        m.rotation.x = -Math.PI / 2; m.position.y = 0.011; m.receiveShadow = true; g.add(m);
    }, true);

    // =================== ASET BARU (rk_) ===================
    const S = (name, width, depth, height, color, cat, hint, elevation) => ({ name, width, depth, height, elevation: elevation || 0, color, cat, hint });

    // ---- Ruang tamu
    def('rk_sofa_l', S('Sofa L (Sudut)', 2.7, 1.7, 0.85, '#64748b', 'living', 'sofa sudut 5 dudukan'), (g, w, d, h, c) => {
        const k = kit(g), f = fabric(c), f2 = fabric(shade(c, 0.06)), lg = 0.11, dk = wood('#4a2f1b', 0.5), sd = 0.92;
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.C(0.022, 0.014, lg, sx * (w / 2 - 0.1), lg / 2, sz * (d / 2 - 0.1), dk, 10));
        k.B(w, 0.2, sd, 0, lg + 0.1, -d / 2 + sd / 2, f, 0.05);
        k.B(0.92, 0.2, d, w / 2 - 0.46, lg + 0.1, 0, f, 0.05);
        k.B(w, h - lg - 0.1, 0.2, 0, lg + 0.1 + (h - lg - 0.1) / 2, -d / 2 + 0.1, f, 0.08);
        k.B(0.16, h * 0.55 - lg, sd, -w / 2 + 0.08, lg + (h * 0.55 - lg) / 2, -d / 2 + sd / 2, f, 0.07);
        k.B(0.16, h * 0.55 - lg, d - sd, w / 2 - 0.08, lg + (h * 0.55 - lg) / 2, d / 2 - (d - sd) / 2, f, 0.07);
        const nx = 3, cw = (w - 0.92 - 0.16) / nx;
        for (let i = 0; i < nx; i++) {
            const x = -w / 2 + 0.16 + cw * (i + 0.5);
            k.B(cw - 0.02, 0.15, sd - 0.26, x, lg + 0.27, -d / 2 + 0.2 + (sd - 0.26) / 2, f2, 0.06);
            k.B(cw - 0.05, 0.4, 0.14, x, lg + 0.54, -d / 2 + 0.31, f2, 0.07, { rx: -0.17 });
        }
        k.B(0.84, 0.15, d - 0.3, w / 2 - 0.46, lg + 0.27, 0.07, f2, 0.06);
        k.B(0.4, 0.4, 0.11, -w / 2 + 0.38, lg + 0.5, -d / 2 + 0.4, fabric(shade(c, -0.14)), 0.06, { rx: -0.2, rz: 0.15 });
    });
    def('rk_sofa_2', S('Sofa 2 Dudukan', 1.6, 0.85, 0.82, '#7c3aed', 'living', 'loveseat kain'), (g, w, d, h, c) => BUILD.sofa(g, w, d, h, c));
    def('rk_armchair', S('Kursi Santai (Armchair)', 0.85, 0.85, 0.85, '#b45309', 'living', 'kain tebal + kaki kayu'), (g, w, d, h, c) => {
        const k = kit(g), f = fabric(c), f2 = fabric(shade(c, 0.07)), dk = wood('#5b3a21', 0.5), lg = 0.15;
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.C(0.02, 0.014, lg, sx * (w / 2 - 0.12), lg / 2, sz * (d / 2 - 0.12), dk, 10, { rx: sz * 0.12, rz: -sx * 0.12 }));
        k.B(w, 0.2, d, 0, lg + 0.1, 0, f, 0.06);
        [-1, 1].forEach(s => k.B(0.15, 0.32, d - 0.06, s * (w / 2 - 0.075), lg + 0.27, 0, f, 0.07));
        k.B(w - 0.28, h - lg - 0.1, 0.2, 0, lg + 0.1 + (h - lg - 0.1) / 2, -d / 2 + 0.1, f, 0.09, { rx: -0.1 });
        k.B(w - 0.34, 0.14, d - 0.26, 0, lg + 0.27, 0.07, f2, 0.06);
    });
    def('rk_ottoman', S('Pouf / Ottoman', 0.6, 0.6, 0.4, '#0f766e', 'living', 'bisa jadi tempat duduk'), (g, w, d, h, c) => {
        const k = kit(g); k.C(w / 2, w / 2 - 0.02, h - 0.05, 0, 0.05 + (h - 0.05) / 2, 0, fabric(c), 28);
        k.C(w / 2 - 0.015, w / 2 - 0.015, 0.03, 0, h - 0.005, 0, fabric(shade(c, 0.06)), 28);
        [0, 1, 2].forEach(i => { const a = i * 2.09; k.C(0.018, 0.012, 0.05, Math.cos(a) * w * 0.28, 0.025, Math.sin(a) * w * 0.28, wood('#5b3a21'), 8); });
    });
    def('rk_coffee_round', S('Meja Tamu Bulat (Marmer)', 0.9, 0.9, 0.42, '#d4af37', 'living', 'top marmer + kaki emas'), (g, w, d, h, c) => {
        const k = kit(g), mr = M('#ffffff', { map: marbleTex(), roughness: 0.15 }), gold = metal(c, 0.25);
        k.C(w / 2, w / 2, 0.035, 0, h - 0.0175, 0, mr, 36);
        k.Tor(w * 0.34, 0.012, 0, h - 0.06, 0, gold, { rx: Math.PI / 2 });
        for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; k.C(0.012, 0.012, h - 0.05, Math.cos(a) * w * 0.34, (h - 0.05) / 2, Math.sin(a) * w * 0.34, gold, 10); }
        k.C(w * 0.34, w * 0.34, 0.015, 0, 0.12, 0, mr, 30);
    });
    def('rk_sidetable', S('Meja Samping', 0.45, 0.45, 0.55, '#92400e', 'living', 'meja kecil dengan laci'), (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.45), gold = metal('#d4af37', 0.3);
        k.B(w, 0.03, d, 0, h - 0.015, 0, wd, 0.02);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.C(0.016, 0.011, h - 0.03, sx * (w / 2 - 0.05), (h - 0.03) / 2, sz * (d / 2 - 0.05), wd, 8));
        k.B(w - 0.1, 0.12, d - 0.1, 0, h - 0.1, 0, wd, 0.015);
        k.C(0.01, 0.01, 0.02, 0, h - 0.1, d / 2 - 0.035, gold, 8, { rx: Math.PI / 2 });
    });
    def('rk_tv_console', S('Rak TV Minimalis', 1.8, 0.4, 0.5, '#5b3a21', 'living', 'dengan pintu & kaki'), (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.5), dk = wood(shade(c, -0.1), 0.5), gold = metal('#d4af37', 0.3), lg = 0.12;
        [-1, 1].forEach(s => [-1, 1].forEach(z => k.C(0.02, 0.013, lg, s * (w / 2 - 0.08), lg / 2, z * (d / 2 - 0.06), dk, 8)));
        k.B(w, h - lg, d, 0, lg + (h - lg) / 2, 0, wd, 0.02);
        const n = 4, cw = w / n;
        for (let i = 0; i < n; i++) {
            const x = -w / 2 + cw * (i + 0.5);
            k.B(cw - 0.02, h - lg - 0.05, 0.018, x, lg + (h - lg) / 2, d / 2 + 0.002, i % 2 ? dk : wd, 0.008);
            k.Bx(0.012, 0.1, 0.012, x + (i % 2 ? -1 : 1) * (cw / 2 - 0.04), lg + (h - lg) / 2, d / 2 + 0.02, gold);
        }
    });
    def('rk_sideboard', S('Buffet / Sideboard', 1.6, 0.45, 0.85, '#334155', 'living', 'lemari pajang'), (g, w, d, h, c) => {
        const k = kit(g), bd = M(c, { roughness: 0.45 }), wd = wood('#8b5a2b', 0.5), gold = metal('#d4af37', 0.3), lg = 0.15;
        [-1, 1].forEach(s => [-1, 1].forEach(z => k.C(0.022, 0.014, lg, s * (w / 2 - 0.1), lg / 2, z * (d / 2 - 0.07), wd, 8)));
        k.B(w, h - lg - 0.03, d, 0, lg + (h - lg - 0.03) / 2, 0, bd, 0.02);
        k.B(w + 0.03, 0.035, d + 0.03, 0, h - 0.0175, 0, wd, 0.015);
        const n = 4, cw = w / n;
        for (let i = 0; i < n; i++) {
            const x = -w / 2 + cw * (i + 0.5);
            k.B(cw - 0.03, h - lg - 0.1, 0.02, x, lg + (h - lg - 0.03) / 2, d / 2 + 0.004, bd, 0.008);
            k.B(cw - 0.1, h - lg - 0.2, 0.008, x, lg + (h - lg - 0.03) / 2, d / 2 + 0.016, wd, 0.004);
            k.C(0.008, 0.008, 0.02, x, lg + (h - lg - 0.03) / 2, d / 2 + 0.03, gold, 8, { rx: Math.PI / 2 });
        }
    });
    def('rk_bookcase_tall', S('Rak Buku Tinggi', 0.9, 0.35, 2.0, '#7c4a2d', 'living', 'berisi buku'), (g, w, d, h, c) => {
        const k = kit(g), wd = wood(c, 0.5), n = 5, sh = (h - 0.06) / n;
        [-1, 1].forEach(s => k.B(0.03, h, d, s * (w / 2 - 0.015), h / 2, 0, wd, 0.008));
        k.Bx(w - 0.04, h - 0.06, 0.012, 0, h / 2, -d / 2 + 0.006, wood(shade(c, -0.1)));
        for (let i = 0; i <= n; i++) k.B(w, 0.03, d, 0, 0.015 + i * sh, 0, wd, 0.006);
        const cols = ['#b91c1c', '#1d4ed8', '#15803d', '#ca8a04', '#7c3aed', '#0f766e', '#be185d', '#475569'];
        for (let i = 0; i < n; i++) {
            let x = -w / 2 + 0.06;
            for (let j = 0; x < w / 2 - 0.1 && j < 18; j++) {
                const bw = 0.025 + rand() * 0.03, bh = sh * (0.55 + rand() * 0.35);
                if (i === 2 && j > 5) break;
                k.Bx(bw, bh, d * 0.75, x + bw / 2, 0.03 + i * sh + bh / 2, 0.01, M(cols[Math.floor(rand() * cols.length)], { roughness: 0.8 }));
                x += bw + 0.004;
            }
        }
    });

    // ---- Makan
    function chairModel(k, x, z, ry, c, wd) {
        const grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; k.g.add(grp);
        const kk = kit(grp), seat = fabric(c);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => kk.C(0.016, 0.011, 0.44, sx * 0.19, 0.22, sz * 0.19, wd, 8));
        kk.B(0.46, 0.05, 0.46, 0, 0.46, 0, wd, 0.02); kk.B(0.42, 0.05, 0.42, 0, 0.5, 0, seat, 0.03);
        [-0.17, 0.17].forEach(s => kk.C(0.014, 0.014, 0.42, s, 0.7, -0.2, wd, 8));
        kk.B(0.42, 0.22, 0.03, 0, 0.78, -0.21, seat, 0.04, { rx: -0.08 });
    }
    function chairKit(g) { const k = kit(g); k.g = g; return k; }
    def('rk_chair', S('Kursi Makan', 0.46, 0.5, 0.9, '#a3a3a3', 'dining', 'kayu + bantalan'), (g, w, d, h, c) => { const k = chairKit(g); chairModel(k, 0, 0, 0, c, wood('#8b5a2b', 0.5)); });
    def('rk_dining_6', S('Meja Makan 6 Kursi', 2.4, 1.3, 0.78, '#8b5a2b', 'dining', 'meja kayu + 6 kursi'), (g, w, d, h, c) => {
        const k = chairKit(g), wd = wood(c, 0.4), tw = w - 0.6, td = 0.9;
        k.B(tw, 0.05, td, 0, h - 0.025, 0, wd, 0.02);
        [-1, 1].forEach(s => [-1, 1].forEach(z => k.B(0.07, h - 0.05, 0.07, s * (tw / 2 - 0.12), (h - 0.05) / 2, z * (td / 2 - 0.1), wd, 0.012)));
        k.B(tw - 0.3, 0.04, 0.05, 0, h - 0.08, 0, wd, 0.01);
        const cc = '#9ca3af';
        [-0.55, 0, 0.55].forEach(x => { chairModel(k, x * (tw / 1.3), td / 2 + 0.08, Math.PI, cc, wd); chairModel(k, x * (tw / 1.3), -td / 2 - 0.08, 0, cc, wd); });
        k.C(0.09, 0.07, 0.1, 0, h + 0.05, 0, glassM(), 16); k.C(0.01, 0.01, 0.12, 0, h + 0.11, 0, M('#15803d'), 6);
    });
    def('rk_dining_round', S('Meja Makan Bulat 4 Kursi', 1.9, 1.9, 0.76, '#a16207', 'dining', 'meja bulat + 4 kursi'), (g, w, d, h, c) => {
        const k = chairKit(g), wd = wood(c, 0.4), R = 0.6;
        k.C(R, R, 0.045, 0, h - 0.0225, 0, wd, 36);
        k.C(0.07, 0.1, h - 0.05, 0, (h - 0.05) / 2, 0, wd, 14); k.C(0.28, 0.3, 0.03, 0, 0.015, 0, wd, 24);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; chairModel(k, Math.sin(a) * (R + 0.18), Math.cos(a) * (R + 0.18), a + Math.PI, '#d6d3d1', wood('#6b4423', 0.5)); }
    });
    def('rk_barstool', S('Kursi Bar', 0.4, 0.4, 0.75, '#1f2937', 'dining', 'tinggi, kaki besi'), (g, w, d, h, c) => {
        const k = kit(g), mt = metal('#2b2f36', 0.35), seat = leather(c);
        k.C(0.19, 0.19, 0.012, 0, 0.04, 0, mt, 20); k.C(0.022, 0.022, h - 0.15, 0, h / 2 - 0.05, 0, mt, 10);
        k.Tor(0.15, 0.01, 0, 0.28, 0, mt, { rx: Math.PI / 2 });
        k.C(0.19, 0.19, 0.06, 0, h - 0.03, 0, seat, 24);
    });
    def('rk_bar_counter', S('Meja Bar / Counter', 1.6, 0.6, 1.05, '#334155', 'dining', 'dengan top batu'), (g, w, d, h, c) => {
        const k = kit(g), bd = M(c, { roughness: 0.5 }), top = M('#e7e5e4', { roughness: 0.2 }), wd = wood('#7c4a2d', 0.5);
        k.B(w, h - 0.04, d - 0.15, 0, (h - 0.04) / 2, -0.07, bd, 0.015);
        k.B(w + 0.06, 0.04, d, 0, h - 0.02, 0, top, 0.012);
        const n = 5, cw = w / n;
        for (let i = 0; i < n; i++) k.B(cw - 0.04, h - 0.2, 0.012, -w / 2 + cw * (i + 0.5), (h - 0.04) / 2, d / 2 - 0.15 + 0.02, wd, 0.006);
        k.Bx(w - 0.05, 0.02, 0.06, 0, 0.3, d / 2 - 0.04, metal('#d4af37', 0.3));
    });

    // ---- Kamar tidur
    def('rk_bed_tufted', S('Tempat Tidur Headboard Empuk', 1.8, 2.1, 1.25, '#e5e7eb', 'bedroom', 'headboard berkancing'), (g, w, d, h, c) => {
        const k = kit(g), fr = fabric('#6b7280'), lin = fabric(c), lin2 = fabric(shade(c, -0.1)), acc = fabric('#334155'), dk = wood('#3b2a1a', 0.5);
        k.B(w + 0.1, h, 0.16, 0, h / 2, -d / 2 + 0.08, fr, 0.06);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) k.S(0.018, -w / 2 + 0.1 + (i * (w - 0.2)) / 4, h * 0.45 + j * h * 0.22, -d / 2 + 0.17, metal('#d4af37', 0.3), { sz: 0.6 });
        k.B(w, 0.3, d - 0.05, 0, 0.27, 0.025, fr, 0.04);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.C(0.028, 0.02, 0.12, sx * (w / 2 - 0.08), 0.06, sz * (d / 2 - 0.1), dk, 10));
        k.B(w * 0.96, 0.22, d * 0.93, 0, 0.5, 0.05, lin, 0.06);
        k.B(w * 0.98, 0.05, d * 0.6, 0, 0.62, d * 0.18, lin2, 0.03);
        k.B(w * 0.98, 0.09, 0.4, 0, 0.62, -0.1, acc, 0.05);
        [-1, 1].forEach(s => k.B(0.7, 0.14, 0.42, s * w * 0.24, 0.66, -d / 2 + 0.4, lin, 0.06, { rx: -0.25 }));
        k.B(0.4, 0.4, 0.1, 0, 0.7, -d / 2 + 0.55, fabric('#0f766e'), 0.05, { rx: -0.3 });
    });
    def('rk_vanity', S('Meja Rias + Cermin', 1.0, 0.45, 1.5, '#f5f5f4', 'bedroom', 'dengan laci & cermin'), (g, w, d, h, c) => {
        const k = kit(g), bd = M(c, { roughness: 0.4 }), gold = metal('#d4af37', 0.3), th = 0.75;
        k.B(w, 0.04, d, 0, th - 0.02, 0, bd, 0.015);
        [-1, 1].forEach(s => k.B(0.05, th - 0.04, d - 0.04, s * (w / 2 - 0.03), (th - 0.04) / 2, 0, bd, 0.01));
        k.B(w - 0.1, 0.12, d - 0.06, 0, th - 0.1, 0, bd, 0.01);
        k.C(0.01, 0.01, 0.02, 0, th - 0.1, d / 2 - 0.02, gold, 8, { rx: Math.PI / 2 });
        k.B(0.5, 0.05, 0.4, 0, 0.45, 0.35, fabric('#fda4af'), 0.04, { noShadow: true });
        k.B(0.46, 0.4, 0.03, 0, h - 0.4, -d / 2 + 0.03, gold, 0.02);
        k.B(0.4, 0.34, 0.01, 0, h - 0.4, -d / 2 + 0.048, M('#cfe7f5', { roughness: 0.02, metalness: 0.95 }), 0.005);
        k.B(0.5, 0.05, 0.4, 0, 0.45, d / 2 + 0.3, fabric('#fda4af'), 0.04);
    });
    def('rk_bedbench', S('Bangku Ujung Kasur', 1.4, 0.42, 0.45, '#92400e', 'bedroom', 'bantalan kain'), (g, w, d, h, c) => {
        const k = kit(g), wd = wood('#5b3a21', 0.5);
        k.B(w, 0.12, d, 0, h - 0.06, 0, fabric(c), 0.05); k.B(w - 0.04, 0.06, d - 0.04, 0, h - 0.15, 0, wd, 0.02);
        [-1, 1].forEach(s => [-1, 1].forEach(z => k.C(0.025, 0.018, h - 0.2, s * (w / 2 - 0.06), (h - 0.2) / 2, z * (d / 2 - 0.06), wd, 10)));
    });

    // ---- Kantor
    def('rk_desk_pc', S('Meja Komputer + Monitor', 1.4, 0.7, 0.75, '#e7e5e4', 'office', 'monitor, keyboard, mouse'), (g, w, d, h, c) => {
        const k = kit(g), top = M(c, { roughness: 0.35 }), mt = metal('#2b2f36', 0.4), blk = M('#0b0f14', { roughness: 0.25 });
        k.B(w, 0.035, d, 0, h - 0.0175, 0, top, 0.015);
        [-1, 1].forEach(s => k.Bx(0.035, h - 0.035, d - 0.06, s * (w / 2 - 0.03), (h - 0.035) / 2, 0, mt));
        k.Bx(w - 0.1, 0.25, 0.015, 0, h - 0.2, -d / 2 + 0.05, mt);
        k.B(0.58, 0.34, 0.02, 0, h + 0.27, -d * 0.18, blk, 0.012);
        k.B(0.54, 0.3, 0.004, 0, h + 0.27, -d * 0.18 + 0.011, M('#1e3a8a', { roughness: 0.2, emissive: '#1e40af', emissiveIntensity: 0.35 }), 0.003);
        k.C(0.015, 0.022, 0.14, 0, h + 0.07, -d * 0.18, mt, 10); k.C(0.1, 0.1, 0.008, 0, h + 0.004, -d * 0.18, mt, 20);
        k.B(0.4, 0.015, 0.13, -0.05, h + 0.008, d * 0.12, blk, 0.006); k.B(0.055, 0.02, 0.09, 0.28, h + 0.01, d * 0.12, blk, 0.012);
        const cz = d / 2 + 0.28, seat = fabric('#475569');
        k.B(0.46, 0.08, 0.46, -0.1, 0.46, cz, seat, 0.05); k.B(0.44, 0.5, 0.07, -0.1, 0.77, cz - 0.22, seat, 0.05, { rx: 0.06 });
        k.C(0.025, 0.025, 0.34, -0.1, 0.25, cz, mt, 10); k.C(0.26, 0.26, 0.02, -0.1, 0.06, cz, mt, 5);
    });
    def('rk_office_chair', S('Kursi Kantor', 0.6, 0.6, 1.05, '#1f2937', 'office', 'roda & sandaran'), (g, w, d, h, c) => {
        const k = kit(g), seat = fabric(c), mt = metal('#9ca3af', 0.3);
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; k.Bx(0.26, 0.025, 0.035, Math.cos(a) * 0.13, 0.08, Math.sin(a) * 0.13, mt, { ry: -a }); k.C(0.02, 0.02, 0.035, Math.cos(a) * 0.26, 0.03, Math.sin(a) * 0.26, M('#111827'), 10); }
        k.C(0.025, 0.025, 0.36, 0, 0.27, 0, mt, 10);
        k.B(0.5, 0.09, 0.5, 0, 0.5, 0.02, seat, 0.05);
        k.B(0.46, 0.5, 0.07, 0, 0.82, -0.23, seat, 0.05, { rx: 0.07 });
        [-1, 1].forEach(s => { k.Bx(0.04, 0.03, 0.3, s * 0.27, 0.65, 0.02, M('#111827')); k.Bx(0.025, 0.15, 0.025, s * 0.27, 0.58, 0.1, mt); });
    });
    def('rk_desk_L', S('Meja Kerja Bentuk L', 1.8, 1.5, 0.75, '#92400e', 'office', 'meja sudut + laci'), (g, w, d, h, c) => {
        const k = kit(g), top = wood(c, 0.4), leg = metal('#2b2f36', 0.4);
        k.B(w, 0.04, 0.7, 0, h - 0.02, -d / 2 + 0.35, top, 0.02); k.B(0.7, 0.04, d - 0.7, w / 2 - 0.35, h - 0.02, 0.35 - 0.0, top, 0.02);
        [[-w / 2 + 0.05, -d / 2 + 0.05], [w / 2 - 0.05, -d / 2 + 0.05], [-w / 2 + 0.05, -d / 2 + 0.65], [w / 2 - 0.05, d / 2 - 0.05], [w / 2 - 0.65, d / 2 - 0.05]].forEach(([x, z]) => k.Bx(0.04, h - 0.04, 0.04, x, (h - 0.04) / 2, z, leg));
        k.B(0.4, 0.5, 0.6, -w / 2 + 0.3, h - 0.3, -d / 2 + 0.35, wood(shade(c, -0.06), 0.5), 0.015);
        k.B(0.5, 0.3, 0.02, w / 2 - 0.3, h + 0.2, d / 2 - 0.4, M('#0b0f14', { roughness: 0.2 }), 0.012);
    });

    // ---- Dekorasi (menempel di dinding: lihat WALL_MOUNTED)
    def('rk_painting', S('Lukisan Berbingkai', 0.9, 0.05, 0.6, '#2b2118', 'decor', 'menempel di dinding', 1.4), (g, w, d, h, c) => {
        const k = kit(g);
        k.B(w, h, d, 0, h / 2, 0, wood(c, 0.4), 0.01);
        const seed = Math.abs(Math.round(w * 10 + h * 7)) % 3;
        const m = new T.Mesh(new T.PlaneGeometry(w - 0.1, h - 0.1), M('#ffffff', { map: artTex(seed), roughness: 0.8 }));
        m.position.set(0, h / 2, d / 2 + 0.002); g.add(m);
    });
    def('rk_mirror_round', S('Cermin Bulat', 0.7, 0.04, 0.7, '#d4af37', 'decor', 'menempel di dinding', 1.1), (g, w, d, h, c) => {
        const k = kit(g);
        k.C(w / 2, w / 2, d, 0, h / 2, 0, metal(c, 0.3), 36, { rx: Math.PI / 2 });
        k.C(w / 2 - 0.035, w / 2 - 0.035, d + 0.006, 0, h / 2, 0, M('#cfe7f5', { roughness: 0.02, metalness: 0.95 }), 36, { rx: Math.PI / 2 });
    });
    def('rk_clock', S('Jam Dinding', 0.35, 0.04, 0.35, '#1f2937', 'decor', 'menempel di dinding', 2.0), (g, w, d, h, c) => {
        const k = kit(g);
        k.C(w / 2, w / 2, d, 0, h / 2, 0, M(c, { roughness: 0.4 }), 32, { rx: Math.PI / 2 });
        k.C(w / 2 - 0.02, w / 2 - 0.02, d + 0.004, 0, h / 2, 0, M('#f8fafc', { roughness: 0.4 }), 32, { rx: Math.PI / 2 });
        k.Bx(0.012, w * 0.3, 0.006, 0, h / 2 + w * 0.12, d / 2 + 0.006, M('#111827')); k.Bx(w * 0.22, 0.012, 0.006, w * 0.09, h / 2, d / 2 + 0.01, M('#111827'));
    });
    def('rk_curtain', S('Gorden (Tirai)', 2.0, 0.12, 2.4, '#e5e7eb', 'decor', 'menempel di dinding, pasang di jendela', 0), (g, w, d, h, c) => {
        const k = kit(g), cl = fabric(c);
        k.C(0.012, 0.012, w + 0.2, 0, h - 0.04, 0, metal('#c9a24a', 0.3), 10, { rz: Math.PI / 2 });
        const n = Math.max(8, Math.round(w / 0.1));
        for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; k.Bx(w / n * 0.92, h - 0.1, 0.02 + 0.04 * Math.abs(Math.sin(i * 1.3)), x, (h - 0.1) / 2, 0.02 * Math.sin(i * 1.3), cl); }
    });
    def('rk_vase', S('Vas Bunga', 0.25, 0.25, 0.55, '#e2e8f0', 'decor', 'dengan bunga'), (g, w, d, h, c) => {
        const k = kit(g), vs = M(c, { roughness: 0.15 });
        k.C(w * 0.3, w * 0.45, 0.2, 0, 0.1, 0, vs, 20); k.S(w * 0.42, 0, 0.21, 0, vs, { sy: 0.8 }); k.C(w * 0.2, w * 0.3, 0.1, 0, 0.32, 0, vs, 20);
        const cols = ['#ef4444', '#f59e0b', '#ec4899', '#fde047'];
        for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.05 + (i % 3) * 0.03; k.C(0.003, 0.003, 0.22, Math.cos(a) * r * 0.5, 0.45, Math.sin(a) * r * 0.5, M('#15803d'), 5, { rx: Math.sin(a) * 0.3, rz: Math.cos(a) * 0.3 }); k.S(0.035, Math.cos(a) * r, 0.53 + (i % 2) * 0.03, Math.sin(a) * r, M(cols[i % 4], { roughness: 0.8 })); }
    });
    def('rk_plant_big', S('Tanaman Besar (Monstera)', 0.7, 0.7, 1.5, '#166534', 'decor', 'pot besar'), (g, w, d, h, c) => {
        const k = kit(g), pot = M('#a8a29e', { roughness: 0.7 }), lf = M(c, { roughness: 0.55 }), lf2 = M(shade(c, 0.07), { roughness: 0.55 });
        k.C(0.22, 0.16, 0.38, 0, 0.19, 0, pot, 24); k.C(0.2, 0.2, 0.02, 0, 0.37, 0, M('#3b2a1a', { roughness: 1 }), 20);
        for (let i = 0; i < 14; i++) {
            const a = i * 2.4, up = 0.2 + (i / 14) * 0.8, len = 0.35 + up * h * 0.5;
            const stem = k.C(0.008, 0.012, len, Math.cos(a) * 0.05 * up, 0.38 + len / 2 * 0.9, Math.sin(a) * 0.05 * up, M('#4d7c0f'), 6, { rz: Math.cos(a) * 0.35 * up, rx: -Math.sin(a) * 0.35 * up });
            const geo = new T.SphereGeometry(1, 12, 8); geo.scale(0.17, 0.012, 0.13);
            const m = new T.Mesh(geo, i % 2 ? lf : lf2);
            m.position.set(Math.cos(a) * (0.1 + 0.25 * up), 0.38 + len * 0.92, Math.sin(a) * (0.1 + 0.25 * up));
            m.rotation.set(0.35 * Math.sin(a), -a, 0.5 * Math.cos(a)); m.castShadow = true; g.add(m);
        }
    });
    def('rk_plant_snake', S('Tanaman Lidah Mertua', 0.35, 0.35, 0.9, '#15803d', 'decor', 'pot keramik'), (g, w, d, h, c) => {
        const k = kit(g), pot = M('#f5f5f4', { roughness: 0.4 }), lf = M(c, { roughness: 0.6 }), edge = M('#facc15', { roughness: 0.6 });
        k.C(0.12, 0.09, 0.22, 0, 0.11, 0, pot, 20);
        for (let i = 0; i < 9; i++) {
            const a = i * 0.7, r = 0.03 + (i % 3) * 0.025, lh = h * (0.45 + ((i * 37) % 10) / 20);
            const geo = new T.BoxGeometry(0.05, lh, 0.012); geo.translate(0, lh / 2, 0);
            const m = new T.Mesh(geo, i % 3 ? lf : edge); m.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r); m.rotation.set(Math.sin(a) * 0.12, a, Math.cos(a) * 0.1); m.castShadow = true; g.add(m);
        }
    });

    // ---- Layanan rumah
    def('rk_washer', S('Mesin Cuci', 0.6, 0.62, 0.85, '#e5e7eb', 'service', 'bukaan depan'), (g, w, d, h, c) => {
        const k = kit(g), bd = M(c, { roughness: 0.3 });
        k.B(w, h, d, 0, h / 2, 0, bd, 0.03);
        k.C(0.2, 0.2, 0.03, 0, h * 0.5, d / 2 + 0.002, metal('#9ca3af', 0.2), 32, { rx: Math.PI / 2 });
        k.C(0.165, 0.165, 0.035, 0, h * 0.5, d / 2 + 0.008, glassM(), 32, { rx: Math.PI / 2 });
        k.B(w - 0.06, 0.1, 0.02, 0, h - 0.08, d / 2 + 0.004, M('#374151', { roughness: 0.3 }), 0.01);
        k.C(0.03, 0.03, 0.02, w * 0.18, h - 0.08, d / 2 + 0.016, metal('#d1d5db', 0.3), 14, { rx: Math.PI / 2 });
    });
    def('rk_dispenser', S('Dispenser Galon', 0.34, 0.36, 1.05, '#e2e8f0', 'service', 'galon di atas'), (g, w, d, h, c) => {
        const k = kit(g), bd = M(c, { roughness: 0.3 });
        k.B(w, h * 0.62, d, 0, h * 0.31, 0, bd, 0.03);
        k.B(w - 0.06, 0.1, 0.01, 0, h * 0.36, d / 2 + 0.002, M('#0b0f14', { roughness: 0.3 }), 0.01);
        k.Bx(0.04, 0.025, 0.03, -0.06, h * 0.33, d / 2 + 0.02, M('#3b82f6')); k.Bx(0.04, 0.025, 0.03, 0.06, h * 0.33, d / 2 + 0.02, M('#ef4444'));
        k.C(0.14, 0.14, 0.3, 0, h * 0.62 + 0.18, 0, M('#7dd3fc', { transparent: true, opacity: 0.55, roughness: 0.1 }), 24);
        k.C(0.07, 0.14, 0.07, 0, h * 0.62 + 0.36, 0, M('#7dd3fc', { transparent: true, opacity: 0.55, roughness: 0.1 }), 20);
    });

    // ---- Luar ruang & kendaraan
    def('rk_car', S('Mobil (Sedan)', 1.8, 4.3, 1.45, '#b91c1c', 'outdoor', 'untuk carport'), (g, w, d, h, c) => {
        const k = kit(g), L = d, sy = h / 1.45, W = w;
        const prof = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y * sy) : s.moveTo(x, y * sy))); return s; };
        const ext = (shape, width, bevel) => { const geo = new T.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 4 }); geo.translate(0, 0, -(width - 2 * bevel) / 2); geo.rotateY(-Math.PI / 2); return geo; };
        const body = prof([[-L / 2, 0.32], [-L / 2, 0.78], [-L / 2 + 0.55, 0.88], [-0.65, 0.9], [-0.2, 1.3], [0.7, 1.32], [1.15, 0.92], [L / 2 - 0.25, 0.84], [L / 2, 0.64], [L / 2, 0.32]]);
        const bm = M(c, { roughness: 0.22, metalness: 0.55 });
        k.put(ext(body, W - 0.05, 0.05), bm, 0, 0, 0);
        const glass = M('#0f1d2b', { roughness: 0.05, metalness: 0.8 });
        const win = prof([[-0.62, 0.93], [-0.24, 1.26], [0.68, 1.28], [1.05, 0.93]]);
        k.put(ext(win, W + 0.01, 0.003), glass, 0, 0, 0);
        k.B(W - 0.34, 0.015, 1.0, 0, 1.325 * sy, 0.25, bm, 0.01);
        const tire = M('#0f1115', { roughness: 0.9 }), rim = metal('#cbd5e1', 0.2);
        [[-1, 1.35], [1, 1.35], [-1, -1.3], [1, -1.3]].forEach(([sx, z]) => {
            k.C(0.34, 0.34, 0.24, sx * (W / 2 - 0.12), 0.34, z, tire, 24, { rz: Math.PI / 2 });
            k.C(0.21, 0.21, 0.25, sx * (W / 2 - 0.12), 0.34, z, rim, 12, { rz: Math.PI / 2 });
        });
        const lt = M('#fff7d6', { emissive: '#fef3c7', emissiveIntensity: 0.5 }), rt = M('#dc2626', { emissive: '#991b1b', emissiveIntensity: 0.4 });
        [-1, 1].forEach(s => { k.B(0.32, 0.1, 0.04, s * (W / 2 - 0.28), 0.74 * sy, L / 2 - 0.01, lt, 0.02); k.B(0.32, 0.1, 0.04, s * (W / 2 - 0.28), 0.8 * sy, -L / 2 + 0.01, rt, 0.02); });
        k.B(W - 0.4, 0.09, 0.05, 0, 0.45 * sy, L / 2 - 0.01, M('#1f2937', { roughness: 0.5 }), 0.02);
    });
    def('rk_motorbike', S('Sepeda Motor', 0.7, 1.9, 1.1, '#1d4ed8', 'outdoor', 'matic / bebek'), (g, w, d, h, c) => {
        const k = kit(g), tire = M('#0f1115', { roughness: 0.9 }), rim = metal('#9ca3af', 0.25), bd = M(c, { roughness: 0.3, metalness: 0.3 }), dk = M('#1f2937', { roughness: 0.5 });
        [d / 2 - 0.35, -d / 2 + 0.33].forEach(z => { k.Tor(0.3, 0.07, 0, 0.37, z, tire, { ry: Math.PI / 2 }); k.C(0.2, 0.2, 0.05, 0, 0.37, z, rim, 14, { rz: Math.PI / 2 }); });
        k.B(0.28, 0.34, 1.0, 0, 0.5, -0.1, bd, 0.06);
        k.B(0.3, 0.12, 0.7, 0, 0.78, -0.35, dk, 0.05);
        k.B(0.3, 0.12, 0.34, 0, 0.78, 0.18, bd, 0.06);
        k.B(0.22, 0.46, 0.18, 0, 0.62, 0.6, bd, 0.06, { rx: -0.25 });
        k.C(0.012, 0.012, 0.5, 0, 0.75, d / 2 - 0.32, rim, 8, { rx: 0.35 });
        k.C(0.012, 0.012, 0.62, 0, 0.98, d / 2 - 0.43, dk, 8, { rz: Math.PI / 2 });
        k.B(0.16, 0.14, 0.12, 0, 0.92, d / 2 - 0.38, bd, 0.05);
        k.S(0.06, 0, 0.9, d / 2 - 0.3, M('#fff7d6', { emissive: '#fef3c7', emissiveIntensity: 0.5 }));
        k.B(0.16, 0.05, 0.4, 0, 0.62, -d / 2 + 0.3, bd, 0.03);
        k.B(0.14, 0.05, 0.05, 0, 0.7, -d / 2 + 0.1, M('#dc2626', { emissive: '#991b1b', emissiveIntensity: 0.4 }), 0.02);
        k.C(0.04, 0.04, 0.5, 0.17, 0.3, -0.45, metal('#9ca3af', 0.3), 10, { rx: Math.PI / 2 });
    });
    def('rk_sunlounger', S('Kursi Berjemur', 0.7, 1.9, 0.4, '#f1f5f9', 'outdoor', 'sandaran bisa naik'), (g, w, d, h, c) => {
        const k = kit(g), fr = wood('#8b5a2b', 0.55), pad = fabric(c);
        [-1, 1].forEach(s => [-1, 1].forEach(z => k.C(0.025, 0.02, 0.28, s * (w / 2 - 0.05), 0.14, z * (d / 2 - 0.1), fr, 8)));
        k.B(w, 0.04, d * 0.62, 0, 0.3, d * 0.19, fr, 0.015); k.B(w, 0.04, d * 0.4, 0, 0.5, -d * 0.3, fr, 0.015, { rx: 0.5 });
        k.B(w - 0.08, 0.07, d * 0.6, 0, 0.35, d * 0.19, pad, 0.03); k.B(w - 0.08, 0.07, d * 0.38, 0, 0.55, -d * 0.31, pad, 0.03, { rx: 0.5 });
    });
    def('rk_bbq', S('Panggangan BBQ', 0.9, 0.5, 1.0, '#27272a', 'outdoor', 'dengan tutup'), (g, w, d, h, c) => {
        const k = kit(g), bd = M(c, { roughness: 0.4, metalness: 0.5 }), mt = metal('#9ca3af', 0.3);
        [-1, 1].forEach(s => [-1, 1].forEach(z => k.C(0.015, 0.015, 0.7, s * (w / 2 - 0.08), 0.35, z * (d / 2 - 0.08), mt, 8)));
        k.B(w, 0.3, d, 0, 0.78, 0, bd, 0.06);
        k.C(0.25, 0.25, d - 0.08, 0, 0.93, 0, bd, 20, { rx: Math.PI / 2, sx: 1.7, sy: 1, sz: 1 }).scale.set(1.7, 1, 0.6);
        k.B(w - 0.1, 0.02, d - 0.12, 0, 0.36, 0, mt, 0.01);
        k.C(0.012, 0.012, 0.28, w / 2 - 0.1, 0.99, d / 2 - 0.02, mt, 8, { rz: Math.PI / 2 });
    });

    def('rk_bicycle', S('Sepeda', 0.55, 1.95, 1.05, '#2563eb', 'outdoor', 'sepeda santai, roda 26 inci'), (g, w, d, h, c) => {
        const k = kit(g), fr = M(c, { roughness: 0.3, metalness: 0.5 }), dk = M('#1f2937', { roughness: 0.6 }), tire = M('#111318', { roughness: 0.9 }), rim = metal('#cbd5e1', 0.25), seat = M('#3b2a1a', { roughness: 0.7 });
        const tube = (x1, y1, z1, x2, y2, z2, r, m) => { const dir = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1), len = dir.length(); const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m); me.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); me.castShadow = true; g.add(me); return me; };
        const R = 0.33, wz = 0.6;
        [-wz, wz].forEach(z => {
            k.Tor(R, 0.026, 0, R + 0.01, z, tire, { ry: Math.PI / 2 }); k.Tor(R - 0.03, 0.006, 0, R + 0.01, z, rim, { ry: Math.PI / 2 });
            for (let i = 0; i < 6; i++) k.Bx(0.004, 0.004, (R - 0.03) * 2, 0, R + 0.01, z, rim, { rx: (i * Math.PI) / 6 });
            k.C(0.02, 0.02, 0.06, 0, R + 0.01, z, rim, 12, { rz: Math.PI / 2 });
        });
        const BB = [0, 0.3, -0.04], ST = [0, 0.86, -0.24], HTt = [0, 0.88, 0.4], HTb = [0, 0.76, 0.44], RH = [0, R + 0.01, -wz], FH = [0, R + 0.01, wz];
        tube(...BB, ...ST, 0.016, fr); tube(...ST, ...HTt, 0.016, fr); tube(...BB, ...HTb, 0.018, fr); tube(...HTt, ...HTb, 0.022, fr);
        tube(...BB, ...RH, 0.011, fr); tube(...ST, ...RH, 0.011, fr);
        tube(...HTb, ...FH, 0.013, dk); // garpu
        tube(0, 0.88, 0.4, 0, 1.0, 0.37, 0.014, dk); tube(-0.23, 1.0, 0.37, 0.23, 1.0, 0.37, 0.012, dk);
        [-1, 1].forEach(s => { k.C(0.018, 0.018, 0.1, s * 0.25, 1.0, 0.37, dk, 10, { rz: Math.PI / 2 }); });
        tube(...ST, 0, 0.95, -0.26, 0.013, rim); k.B(0.13, 0.04, 0.27, 0, 0.97, -0.24, seat, 0.02);
        k.C(0.03, 0.03, 0.05, 0, 0.3, -0.04, rim, 12, { rz: Math.PI / 2 }); // as engkol
        [-1, 1].forEach(s => { tube(s * 0.07, 0.3, -0.04, s * 0.07, 0.3 - s * 0.14, -0.04 + 0.01, 0.008, dk); k.Bx(0.1, 0.02, 0.06, s * 0.11, 0.3 - s * 0.14, -0.04, dk); });
        k.Tor(0.07, 0.007, 0.03, 0.3, -0.04, rim, { ry: Math.PI / 2 }); // gir depan
        k.B(0.04, 0.012, 0.5, 0.045, 0.31, -0.32, dk, 0.004); // rantai
        k.S(0.03, 0, 0.95, 0.46, M('#fff7d6', { emissive: '#fef3c7', emissiveIntensity: 0.4 })); // lampu depan
    });

    // ---------- Gambar denah 2D ----------
    function draw2D(type, item, pw, pd, sel, hh) {
        if (!BUILD[type] || !SPECS[type]) return false;
        const { rect, ring, line, plain } = hh;
        const base = (item.color && /^#[0-9a-fA-F]{6}$/.test(item.color)) ? item.color : '#94a3b8';
        const tint = (a) => base + Math.round(a * 255).toString(16).padStart(2, '0');
        plain();
        const chair = (x, y, s) => { ctx.fillStyle = '#e2e8f0cc'; rect(x - s / 2, y - s / 2, s, s, 3); };
        if (type === 'rk_dining_6') {
            ctx.fillStyle = tint(0.85); rect(-pw * 0.38, -pd * 0.3, pw * 0.76, pd * 0.6, 4);
            [-0.28, 0, 0.28].forEach(k => { chair(pw * k, -pd * 0.43, pd * 0.2); chair(pw * k, pd * 0.43, pd * 0.2); });
        } else if (type === 'rk_dining_round') {
            ctx.fillStyle = tint(0.85); ring(0, 0, pw * 0.32, pw * 0.32, true);
            [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([a, b]) => chair(a * pw * 0.43, b * pd * 0.43, pw * 0.2));
        } else if (type === 'rk_car') {
            ctx.fillStyle = tint(0.9); rect(-pw / 2, -pd / 2, pw, pd, pw * 0.18);
            ctx.fillStyle = '#0f1d2bcc'; rect(-pw * 0.38, -pd * 0.2, pw * 0.76, pd * 0.34, 4);
            ctx.fillStyle = '#fef3c7'; [-1, 1].forEach(s => rect(s * pw * 0.3 - pw * 0.08, pd / 2 - pd * 0.04, pw * 0.16, pd * 0.025, 2));
        } else if (type === 'rk_motorbike') {
            ctx.fillStyle = '#111827cc'; rect(-pw * 0.12, -pd / 2, pw * 0.24, pd * 0.28, 3); rect(-pw * 0.12, pd / 2 - pd * 0.28, pw * 0.24, pd * 0.28, 3);
            ctx.fillStyle = tint(0.9); rect(-pw * 0.25, -pd * 0.25, pw * 0.5, pd * 0.5, 5);
            ctx.strokeStyle = '#111827'; ctx.lineWidth = 2; line(-pw / 2, pd / 2 - pd * 0.25, pw / 2, pd / 2 - pd * 0.25);
        } else if (type === 'rk_bicycle') {
            ctx.fillStyle = '#111827cc'; rect(-pw * 0.07, -pd / 2, pw * 0.14, pd * 0.34, 3); rect(-pw * 0.07, pd / 2 - pd * 0.34, pw * 0.14, pd * 0.34, 3);
            ctx.strokeStyle = base; ctx.lineWidth = 3; line(0, -pd * 0.32, 0, pd * 0.32); ctx.strokeStyle = '#111827'; ctx.lineWidth = 2; line(-pw * 0.42, pd * 0.28, pw * 0.42, pd * 0.28);
        } else if (type === 'rk_lawn_free') {
            ctx.fillStyle = tint(0.5); ring(0, 0, pw * 0.46, pd * 0.44, true);
            ctx.save(); ctx.strokeStyle = '#3f8f3a66'; ctx.lineWidth = 1; for (let x = -pw * 0.4; x < pw * 0.4; x += 10) line(x, -pd * 0.3, x - 3, pd * 0.3); ctx.restore();
        } else if (/_round|mirror|clock|ottoman|barstool|vase/.test(type)) {
            ctx.fillStyle = tint(0.85); ring(0, 0, Math.min(pw, pd) / 2, Math.min(pw, pd) / 2, true);
        } else if (/plant/.test(type)) {
            ctx.fillStyle = '#16a34acc'; ring(0, 0, Math.min(pw, pd) / 2, Math.min(pw, pd) / 2, true);
            ctx.strokeStyle = '#14532d'; for (let i = 0; i < 6; i++) { const a = i * 1.05; line(0, 0, Math.cos(a) * pw * 0.4, Math.sin(a) * pd * 0.4); }
        } else if (type === 'rk_sofa_l') {
            ctx.fillStyle = tint(0.9); rect(-pw / 2, -pd / 2, pw, pd * 0.54, 6); rect(pw / 2 - pw * 0.34, -pd / 2, pw * 0.34, pd, 6);
        } else if (/sofa|armchair|bed|bench/.test(type)) {
            ctx.fillStyle = tint(0.9); rect(-pw / 2, -pd / 2, pw, pd, 6);
            ctx.strokeStyle = '#0f172a55'; line(-pw / 2 + 4, -pd / 2 + pd * 0.2, pw / 2 - 4, -pd / 2 + pd * 0.2);
        } else {
            ctx.fillStyle = tint(0.85); rect(-pw / 2, -pd / 2, pw, pd, 3);
            ctx.strokeStyle = '#0f172a44'; ctx.lineWidth = 1; if (pw > 18 && pd > 18) rect(-pw / 2 + 3, -pd / 2 + 3, pw - 6, pd - 6, 2);
        }
        return true;
    }

    // ---------- Pendaftaran ke katalog ----------
    const CATS = {
        living: ['rk_sofa_l', 'rk_sofa_2', 'rk_armchair', 'rk_ottoman', 'rk_coffee_round', 'rk_sidetable', 'rk_tv_console', 'rk_sideboard', 'rk_bookcase_tall'],
        dining: ['rk_dining_6', 'rk_dining_round', 'rk_chair', 'rk_barstool', 'rk_bar_counter'],
        bedroom: ['rk_bed_tufted', 'rk_vanity', 'rk_bedbench'],
        office: ['rk_desk_pc', 'rk_desk_L', 'rk_office_chair'],
        decor: ['rk_painting', 'rk_mirror_round', 'rk_clock', 'rk_curtain', 'rk_vase', 'rk_plant_big', 'rk_plant_snake'],
        service: ['rk_washer', 'rk_dispenser'],
        outdoor: ['rk_car', 'rk_motorbike', 'rk_bicycle', 'rk_sunlounger', 'rk_bbq']
    };
    const CAT_META = {
        living: ['Ruang Tamu Premium', '🛋️'], dining: ['Ruang Makan', '🍽️'], bedroom: ['Kamar Tidur Premium', '🛏️'],
        office: ['Ruang Kerja', '💻'], decor: ['Dekorasi & Tanaman', '🖼️'], service: ['Peralatan Rumah', '🧺'], outdoor: ['Kendaraan & Luar Ruang', '🚗']
    };
    Object.entries(SPECS).forEach(([type, s]) => {
        const spec = { name: s.name, width: s.width, depth: s.depth, height: s.height, elevation: s.elevation, color: s.color };
        CONSTRUCTION_ITEMS[type] = spec; FURNITURE_CATALOG[type] = spec;
    });
    if (!FIXTURE_PREFIXES.includes('rk_')) FIXTURE_PREFIXES.push('rk_');
    ['rk_painting', 'rk_mirror_round', 'rk_clock', 'rk_curtain'].forEach(t => { if (!WALL_MOUNTED_TYPES.includes(t)) WALL_MOUNTED_TYPES.push(t); });
    Object.entries(CATS).forEach(([id, list]) => {
        CONSTRUCTION_CATS.push({
            id: 'rk_' + id, name: CAT_META[id][0], icon: CAT_META[id][1],
            variants: list.map(k => ({ name: SPECS[k].name, item: k, hint: SPECS[k].hint || `${SPECS[k].width} × ${SPECS[k].depth} m` }))
        });
    });
    if (typeof renderConstructionPanel === 'function') renderConstructionPanel();

    window.RK = {
        has: t => !!(SPECS[t] && BUILD[t]),
        overrides: t => !!OVERRIDES.hasOwnProperty(t),
        build: (group, type, w, d, h, color) => BUILD[type] && BUILD[type](group, w, d, h, color),
        addBuilder: (type, fn) => { BUILD[type] = fn; },
        // API untuk rk-assets2.js
        def2: (type, spec, fn) => { SPECS[type] = spec; BUILD[type] = fn; const s = { name: spec.name, width: spec.width, depth: spec.depth, height: spec.height, elevation: spec.elevation || 0, color: spec.color }; CONSTRUCTION_ITEMS[type] = s; FURNITURE_CATALOG[type] = s; },
        defOverride: (type, fn) => { OVERRIDES[type] = null; BUILD[type] = fn; },
        stairBuilders: {},
        stairs: (g, type, w, d, h, c) => { const f = window.RK.stairBuilders[type]; if (!f) return false; f(g, w, d, h, c); return true; },
        addCat: (id, name, icon, list) => { CONSTRUCTION_CATS.push({ id, name, icon, variants: list.map(k => ({ name: SPECS[k] ? SPECS[k].name : CONSTRUCTION_ITEMS[k].name, item: k, hint: (SPECS[k] && SPECS[k].hint) || '' })) }); },
        wallMount: list => list.forEach(t => { if (!WALL_MOUNTED_TYPES.includes(t)) WALL_MOUNTED_TYPES.push(t); }),
        S, shade, rand, itemState: undefined,
        draw2D, SPECS, kit, rboxGeo, wood, fabric, metal, M, glassM, woodTex, marbleTex
    };
})();
