/* RuangKu - Template rumah (No.6), RAB & daftar bahan (No.7), Ekspor PDF denah berskala (No.1).
   Semua dihitung di browser, tanpa server dan tanpa biaya. Dimuat setelah app.js dan rk-ui.js. */
(function () {
    'use strict';
    const U = window.RKUI;
    const $ = id => document.getElementById(id);
    const dl = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };

    // =====================================================================================
    //  NO.6  TEMPLATE RUMAH
    // =====================================================================================
    function TB(name) {
        const lv = makeLevel(name), api = { lv };
        api.wall = (x1, y1, x2, y2) => { const w = { id: uid(), x1, y1, x2, y2 }; lv.walls.push(w); return w; };
        api.rect = (x0, y0, x1, y1) => [api.wall(x0, y0, x1, y0), api.wall(x1, y0, x1, y1), api.wall(x1, y1, x0, y1), api.wall(x0, y1, x0, y0)]; // U, T, S, B
        api.open = (w, type, px, py, width, extra) => {
            const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), at = Math.hypot(px - w.x1, py - w.y1);
            lv.openings.push(Object.assign({ id: uid(), wallId: w.id, type, t: Math.min(0.97, Math.max(0.03, at / L)), width, height: type === 'door' ? 2.15 : 1.2, sillHeight: type === 'door' ? 0 : 0.95, frameColor: type === 'door' ? '#475569' : '#e2e8f0', fillColor: type === 'door' ? '#92400e' : '#7dd3fc', flip: false, mirror: false, style: 'single', svgAssetId: null }, extra || {}));
        };
        api.door = (w, px, py, width = 0.9, extra) => api.open(w, 'door', px, py, width, extra);
        api.win = (w, px, py, width = 1.5, extra) => api.open(w, 'window', px, py, width, extra);
        api.item = (type, x, y, rot = 0, over) => {
            const sp = FURNITURE_CATALOG[type]; if (!sp) return;
            lv.furniture.push(Object.assign({ id: uid(), type, name: sp.name, x, y, width: sp.width, depth: sp.depth, height: sp.height, elevation: sp.elevation || 0, mirror: false, rotation: rot, color: sp.color, svgAssetId: null }, over || {}));
        };
        api.room = (cx, cy, type, floor) => lv.roomMeta.push({ cx, cy, type, floorType: floor || ROOM_DEFAULT_FLOOR[type] || null, floorTex: null, floorHeight: 0, hideCeiling: false, hideFloor: false });
        return api;
    }
    // Arah hadap furnitur (rotasi): 0 = ke selatan (bawah), 90 = barat, 180 = utara, 270 = timur

    function tplTipe36() {
        const L = TB('Lantai 1'), [N, E, S, W] = L.rect(-3, -3, 3, 3);
        const H = L.wall(-3, 0, 3, 0), V1 = L.wall(0, -3, 0, 0), V2 = L.wall(1, 0, 1, 3), H2 = L.wall(1, 1.7, 3, 1.7);
        L.door(S, 0.2, 3); L.door(H, -2.35, 0, 0.8); L.door(H, 0.5, 0, 0.8); L.door(V2, 1, 0.85, 0.7); L.door(V2, 1, 2.4, 0.8);
        L.win(N, -1.7, -3, 1.3); L.win(N, 1.8, -3, 1.3); L.win(W, -3, 1.5, 1.5); L.win(E, 3, 2.35, 1.0); L.win(E, 3, 0.85, 0.6, { sillHeight: 1.4 }); L.win(S, -1.8, 3, 1.4);
        L.room(-1.5, -1.5, 'bedroom'); L.room(1.5, -1.5, 'bedroom'); L.room(-1, 1.5, 'living'); L.room(2, 0.85, 'bathroom'); L.room(2, 2.35, 'kitchen');
        L.item('bed', -1.7, -1.85); L.item('wardrobe', -0.42, -1.5, 90);
        L.item('bed', 1.25, -1.85); L.item('wardrobe', 2.6, -1.5, 90);
        L.item('rk_sofa_2', -2.42, 1.4, 270); L.item('rug', -1.0, 1.4, 0, { width: 2.0, depth: 1.4 }); L.item('table', -1.0, 1.4, 0, { width: 1.0, depth: 0.55 }); L.item('rk_tv_console', -1.2, 2.72, 180, { width: 1.4 }); L.item('rk_plant_snake', -2.55, 2.55);
        L.item('san_toilet', 2.55, 0.35, 90); L.item('san_basin_pedestal', 2.5, 1.3, 90);
        L.item('kit_base', 2.5, 2.7, 0, { width: 1.0 }); L.item('kit_fridge', 1.4, 2.55, 0);
        L.lv.wallHeight = 2.8; return [L.lv];
    }
    function tplTipe45() {
        const L = TB('Lantai 1'), [N, E, S, W] = L.rect(-3.75, -3, 3.75, 3);
        const H = L.wall(-3.75, -0.3, 3.75, -0.3), V1 = L.wall(-0.6, -3, -0.6, -0.3), V2 = L.wall(1.6, -0.3, 1.6, 3), H2 = L.wall(1.6, 1.3, 3.75, 1.3), V3 = L.wall(2.6, -3, 2.6, -0.3);
        L.door(S, -0.8, 3, 1.0); L.door(H, -2.2, -0.3, 0.8); L.door(H, 0.6, -0.3, 0.8); L.door(H, 3.2, -0.3, 0.7); L.door(V2, 1.6, 0.5, 0.8); L.door(V2, 1.6, 2.2, 0.8);
        L.win(N, -2.1, -3, 1.4); L.win(N, 0.5, -3, 1.2); L.win(N, 3.2, -3, 0.6, { sillHeight: 1.4 }); L.win(W, -3.75, 1.4, 1.6); L.win(S, 2.7, 3, 1.0); L.win(E, 3.75, 0.5, 0.7, { sillHeight: 1.3 }); L.win(S, -2.4, 3, 1.4);
        L.room(-2.2, -1.65, 'bedroom'); L.room(0.5, -1.65, 'bedroom'); L.room(3.2, -1.65, 'bathroom'); L.room(-1.1, 1.35, 'living'); L.room(2.7, 0.5, 'dining'); L.room(2.7, 2.15, 'kitchen');
        L.item('bed', -2.3, -1.9); L.item('wardrobe', -1.05, -1.5, 90, { depth: 0.6 }); L.item('bed', 0.55, -1.9, 0, { width: 1.4, depth: 1.9 });
        L.item('rk_sofa_l', -2.0, 1.9, 270, { width: 2.4, depth: 1.6 }); L.item('rk_coffee_round', -0.9, 1.9, 0, { width: 0.8, depth: 0.8 }); L.item('rk_tv_console', -0.9, 2.78, 180, { width: 1.6 });
        L.item('rk_dining_6', 2.7, 0.55, 0, { width: 1.7, depth: 1.0 }); L.item('kit_base', 3.4, 2.7, 0, { width: 1.0 }); L.item('kit_fridge', 2.0, 2.6, 0); L.item('kit_sink', 2.7, 2.7, 0);
        L.item('san_toilet', 3.45, -0.8, 90); L.item('san_basin_pedestal', 3.0, -2.5, 180);
        // carport (di luar, sisi barat)
        L.item('rk_car', -5.3, 0.3, 0, { color: '#475569' }); L.item('gdn_lawn', -5.3, -1.6, 0, { width: 2.6, depth: 1.8 });
        return [L.lv];
    }
    function tpl2Lantai() {
        const A = TB('Lantai 1'), [N, E, S, W] = A.rect(-3.5, -4.5, 3.5, 4.5);
        const H1 = A.wall(-3.5, 0.5, 0.5, 0.5), V1 = A.wall(0.5, -4.5, 0.5, 2.0), H2 = A.wall(0.5, 2.0, 3.5, 2.0), V3 = A.wall(1.0, 2.0, 1.0, 4.5);
        A.door(S, -1.5, 4.5, 1.1); A.door(H1, -2.5, 0.5, 0.9); A.door(V3, 1.0, 3.3, 0.8); A.door(V1, 0.5, 1.2, 0.9);
        A.win(W, -3.5, -2.2, 1.6); A.win(N, -1.5, -4.5, 1.8); A.win(N, 2.0, -4.5, 1.2); A.win(E, 3.5, -1.0, 1.2); A.win(E, 3.5, 3.2, 0.7, { sillHeight: 1.3 }); A.win(W, -3.5, 2.8, 1.4);
        A.room(-1.5, -2.0, 'living'); A.room(2.0, -1.2, 'dining'); A.room(2.0, 1.0, 'kitchen'); A.room(2.3, 3.2, 'bathroom'); A.room(-1.5, 2.5, 'hallway');
        A.item('rk_sofa_l', -2.4, -3.0, 90 - 90, { width: 2.4, depth: 1.5 }); A.item('rk_coffee_round', -1.4, -2.0, 0, { width: 0.8, depth: 0.8 }); A.item('rk_tv_console', -1.4, 0.15, 180, { width: 1.6 });
        A.item('rk_dining_6', 2.1, -2.3, 0, { width: 1.8, depth: 1.0 }); A.item('kit_base', 2.5, 1.6, 0, { width: 1.8 }); A.item('kit_fridge', 3.1, 0.3, 90);
        A.item('san_toilet', 3.1, 3.7, 90); A.item('san_basin_pedestal', 2.0, 4.0, 180);
        A.item('stairs_straight', -2.0, 2.7, 0, { width: 1.0, depth: 3.3 });
        A.item('rk_motorbike', -4.6, 2.5, 90);
        const B = TB('Lantai 2'), [N2, E2, S2, W2] = B.rect(-3.5, -4.5, 3.5, 4.5);
        const Hh = B.wall(-3.5, 0, 3.5, 0), Vv = B.wall(0, -4.5, 0, 0), V4 = B.wall(1.2, 0, 1.2, 4.5);
        B.door(Hh, -2.2, 0, 0.8); B.door(Hh, 2.6, 0, 0.8); B.door(V4, 1.2, 1.2, 0.8); B.door(V4, 1.2, 3.4, 0.8); B.door(Vv, 0, -1.2, 0.8);
        B.win(N2, -1.8, -4.5, 1.4); B.win(N2, 1.8, -4.5, 1.4); B.win(W2, -3.5, 2.4, 1.4); B.win(E2, 3.5, 2.2, 1.2); B.win(S2, 0, 4.5, 1.2); B.win(W2, -3.5, -2.3, 1.4);
        B.room(-1.75, -2.25, 'bedroom'); B.room(1.75, -2.25, 'bedroom'); B.room(-1.75, 2.25, 'bedroom'); B.room(2.35, 2.25, 'bathroom'); B.room(0.3, 2.25, 'hallway');
        B.item('rk_bed_tufted', -1.75, -2.9, 0, { width: 1.6, depth: 2.0, height: 1.2 }); B.item('wardrobe', -0.4, -1.8, 90, { width: 1.5 });
        B.item('bed', 1.9, -2.9); B.item('wardrobe', 3.1, -1.8, 90, { width: 1.4 });
        B.item('bed', -2.0, 2.6, 0, { width: 1.4, depth: 1.9 }); B.item('rk_desk_pc', -2.7, 3.9, 180, { width: 1.2, depth: 0.6 });
        B.item('san_toilet', 3.1, 4.1, 90); B.item('san_shower_box', 3.0, 2.3, 90, { width: 0.9, depth: 0.9 });
        B.item('stairs_straight', 0.2, 1.7, 0, { width: 1.0, depth: 3.3 });
        return [A.lv, B.lv];
    }
    function tplKos() {
        const L = TB('Lantai 1'), [N, E, S, W] = L.rect(-5.4, -3.5, 5.4, 3.5);
        const Hn = L.wall(-5.4, -0.55, 5.4, -0.55), Hs = L.wall(-5.4, 0.55, 5.4, 0.55);
        [-1.8, 1.8].forEach(x => { L.wall(x, -3.5, x, -0.55); L.wall(x, 0.55, x, 3.5); });
        const cx = [-3.6, 0, 3.6];
        cx.forEach(x => {
            L.door(Hn, x - 0.5, -0.55, 0.8); L.door(Hs, x + 0.5, 0.55, 0.8);
            L.win(N, x, -3.5, 1.2); L.win(S, x, 3.5, 1.2);
            L.room(x, -2.0, 'bedroom'); L.room(x, 2.0, 'bedroom');
            L.item('bed', x - 0.5, -2.3, 0, { width: 1.2, depth: 1.9 }); L.item('wardrobe', x + 1.2, -2.8, 90, { width: 1.0, depth: 0.55 });
            L.item('bed', x - 0.5, 2.3 + 0.0, 180, { width: 1.2, depth: 1.9 }); L.item('wardrobe', x + 1.2, 2.8, 90, { width: 1.0, depth: 0.55 });
            L.item('san_toilet', x + 1.35, -1.1, 0); L.item('san_toilet', x + 1.35, 1.1, 180);
        });
        L.door(W, -5.4, 0, 1.0); L.door(E, 5.4, 0, 1.0); L.room(0, 0, 'hallway');
        return [L.lv];
    }
    function tplRuko() {
        const A = TB('Lantai 1'), [N, E, S, W] = A.rect(-2.5, -6, 2.5, 6);
        const Hw = A.wall(-2.5, 3.2, 0.5, 3.2), Vw = A.wall(0.5, 3.2, 0.5, 6);
        A.door(S, -1.2, 6, 2.0); A.door(Hw, -1.5, 3.2, 0.8); A.win(W, -2.5, -2.0, 1.6); A.win(E, 2.5, -2.0, 1.6); A.win(W, -2.5, 1.5, 1.2);
        A.room(0, -1.4, 'office', 'tile'); A.room(-1.0, 4.6, 'bathroom'); A.room(1.5, 4.6, 'hallway');
        A.item('rk_bar_counter', 0, -4.8, 180, { width: 2.0, depth: 0.6 }); A.item('rk_sideboard', 2.2, -1.0, 90, { width: 1.6, depth: 0.45 }); A.item('rk_sideboard', -2.2, -1.0, 270, { width: 1.6, depth: 0.45 });
        A.item('san_toilet', -1.9, 5.5, 0); A.item('san_basin_pedestal', -0.7, 5.6, 180); A.item('stairs_straight', 1.5, 4.8, 0, { width: 0.9, depth: 3.4 });
        const B = TB('Lantai 2'), [N2, E2, S2, W2] = B.rect(-2.5, -6, 2.5, 6);
        const Hx = B.wall(-2.5, 1.0, 2.5, 1.0);
        B.door(Hx, 0.5, 1.0, 0.8); B.win(N2, 0, -6, 1.6); B.win(W2, -2.5, -2.5, 1.4); B.win(E2, 2.5, -2.5, 1.4); B.win(W2, -2.5, 3.5, 1.4); B.win(E2, 2.5, 3.5, 1.4); B.win(S2, 0, 6, 1.6);
        B.room(0, -2.5, 'office'); B.room(0, 3.5, 'bedroom');
        B.item('rk_desk_pc', 0, -4.9, 180, { width: 1.4, depth: 0.7 }); B.item('rk_desk_L', 1.0, -2.0, 90, { width: 1.8, depth: 1.5 }); B.item('bed', 0, 4.8, 0);
        B.item('wardrobe', -1.9, 3.4, 270, { width: 1.4 }); B.item('stairs_straight', 1.5, 3.8, 0, { width: 0.9, depth: 3.4 });
        return [A.lv, B.lv];
    }
    const TEMPLATES = [
        { id: 'tipe36', name: 'Rumah Tipe 36', desc: '6 × 6 m • 2 kamar tidur, ruang tamu, dapur, kamar mandi', make: tplTipe36 },
        { id: 'tipe45', name: 'Rumah Tipe 45 + Carport', desc: '7,5 × 6 m • 2 kamar, ruang makan, 1 kamar mandi, carport', make: tplTipe45 },
        { id: '2lantai', name: 'Rumah 2 Lantai Minimalis', desc: '7 × 9 m • 3 kamar tidur, tangga, 2 lantai', make: tpl2Lantai },
        { id: 'kos', name: 'Kos-kosan 6 Kamar', desc: '10,8 × 7 m • 6 kamar + KM dalam, lorong tengah', make: tplKos },
        { id: 'ruko', name: 'Ruko 2 Lantai', desc: '5 × 12 m • usaha di bawah, hunian di atas', make: tplRuko }
    ];
    function previewSVG(levels) {
        const lv = levels[0]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        lv.walls.forEach(w => { x0 = Math.min(x0, w.x1, w.x2); x1 = Math.max(x1, w.x1, w.x2); y0 = Math.min(y0, w.y1, w.y2); y1 = Math.max(y1, w.y1, w.y2); });
        const pad = 0.6, vb = `${x0 - pad} ${y0 - pad} ${x1 - x0 + 2 * pad} ${y1 - y0 + 2 * pad}`;
        const walls = lv.walls.map(w => `<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="#e2e8f0" stroke-width="0.16" stroke-linecap="square"/>`).join('');
        const furn = lv.furniture.filter(f => !/^(roof|gdn_lawn)/.test(f.type)).map(f => `<rect x="${f.x - f.width / 2}" y="${f.y - f.depth / 2}" width="${f.width}" height="${f.depth}" fill="#22d3ee" fill-opacity=".4" transform="rotate(${f.rotation} ${f.x} ${f.y})"/>`).join('');
        return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet">${furn}${walls}</svg>`;
    }
    function applyTemplate(t) {
        if (state.levels.some(l => l.walls.length || l.furniture.length) && !confirm('Template akan mengganti seluruh proyek saat ini. Lanjutkan? (Ekspor JSON dulu bila perlu.)')) return;
        pushHistory(); deselectAll();
        state.drawingWallStart = null;
        const levels = t.make();
        state.levels = levels; state.activeLevel = 0;
        renderLevelMenu(); syncSettingsUI(); render2D(); sync3DScene();
        setTimeout(() => { resetView2D(); fitAll3D(); }, 60);
        showToast(`Template "${t.name}" dimuat. Semua bisa diubah.`);
    }
    function openTemplates() {
        const m = U.modal('Template Rumah', { wide: true });
        const g = document.createElement('div'); g.className = 'rk-grid';
        TEMPLATES.forEach(t => {
            const c = document.createElement('button'); c.type = 'button'; c.className = 'rk-card';
            c.innerHTML = previewSVG(t.make()) + `<h4>${U.esc(t.name)}</h4><p>${U.esc(t.desc)}</p>`;
            c.onclick = () => { m.close(); applyTemplate(t); };
            g.appendChild(c);
        });
        m.body.appendChild(g);
        const p = document.createElement('p'); p.className = 'rk-note'; p.textContent = 'Setelah dimuat, dinding, pintu, jendela, dan perabot bisa digeser atau diganti seperti biasa.'; m.body.appendChild(p);
        m.footer.appendChild(U.btn('Tutup', '', m.close));
    }

    // =====================================================================================
    //  DATA DENAH (dipakai RAB & PDF)
    // =====================================================================================
    function levelInfo(li) {
        let out;
        withLevel(li, () => {
            const rooms = getRooms().map(r => ({ r, type: roomType(r), area: r.area, name: ROOM_TYPES[roomType(r)] || 'Ruangan', ceil: !roomHideCeiling(r), floor: roomFloorType(r), hideFloor: roomHideFloor(r) }));
            let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
            const grow = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
            state.walls.forEach(w => { grow(w.x1, w.y1); grow(w.x2, w.y2); });
            state.furniture.forEach(f => { if (/^(roof_|skyl_|gdn_lawn|gdn_path|gdn_paving)/.test(f.type)) return; const r = Math.max(f.width, f.depth) / 2; grow(f.x - r, f.y - r); grow(f.x + r, f.y + r); });
            if (x0 > x1) { x0 = -1; x1 = 1; y0 = -1; y1 = 1; }
            out = {
                name: activeLevelObj().name, wallH: state.wallHeight, walls: state.walls.map(w => ({ ...w })), openings: state.openings.map(o => ({ ...o })),
                furniture: state.furniture.map(f => ({ ...f })), rooms, bbox: { x0, y0, x1, y1 }
            };
        });
        return out;
    }

    // =====================================================================================
    //  NO.7  RAB & DAFTAR BAHAN
    // =====================================================================================
    const PRICE_KEY = 'rk.prices.v1';
    let userPrices = {}; try { userPrices = JSON.parse(localStorage.getItem(PRICE_KEY) || '{}'); } catch (_e) { /* abaikan */ }
    const savePrices = () => { try { localStorage.setItem(PRICE_KEY, JSON.stringify(userPrices)); } catch (_e) { /* abaikan */ } };
    // Harga perkiraan kasar (Rupiah, material + upah) -- WAJIB disesuaikan dengan harga di daerah Anda
    const MAT = {
        pondasi: ['Pondasi batu kali', 'm³', 1400000], bata: ['Pasangan dinding bata ½ batu', 'm²', 160000], plester: ['Plesteran + acian (2 sisi)', 'm²', 85000],
        cat: ['Pengecatan dinding (2 sisi)', 'm²', 38000], keramik: ['Lantai keramik 40×40', 'm²', 230000], kayu: ['Lantai kayu / vinyl', 'm²', 330000], semen: ['Lantai plester semen', 'm²', 95000],
        parket: ['Lantai parket kayu', 'm²', 380000], walnut: ['Lantai kayu walnut', 'm²', 420000], marmer: ['Lantai marmer', 'm²', 850000], teraso: ['Lantai teraso', 'm²', 450000],
        plafon: ['Plafon gypsum + rangka', 'm²', 170000], atap: ['Penutup atap + rangka baja ringan', 'm²', 420000], dak: ['Dak beton', 'm²', 1100000],
        pintu: ['Pintu (kusen + daun)', 'm²', 1300000], jendela: ['Jendela (kusen + kaca)', 'm²', 1400000]
    };
    const ITEM_RULES = [ // [regex jenis, nama, satuan, harga]
        [/^rk_shower|^rk_tap|^rk_valve|^rk_bidet/, 'Shower / keran / katup', 'unit', 450000],
        [/^rk_curtain_roman|^rk_curtain_roller|^rk_curtain_bamboo/, 'Tirai', 'm²', 180000], [/^rk_curtain/, 'Gorden', 'm²', 220000],
        [/^rk_drying|^rk_clothes|^rk_rack_clothes/, 'Jemuran', 'unit', 450000], [/^rk_trash_set3/, 'Tempat sampah pilah 3', 'unit', 650000], [/^rk_trash/, 'Tempat sampah', 'unit', 250000], [/^rk_shoe/, 'Rak sepatu', 'unit', 600000],
        [/^rk_lawn_free/, 'Rumput taman', 'm²', 55000],
        [/^stairs_curved|^stairs_winder/, 'Tangga (model khusus)', 'unit', 14000000], [/^stairs_attic/, 'Tangga loteng lipat', 'unit', 1800000],
        [/^stairs_spiral/, 'Tangga spiral', 'unit', 12000000], [/^stairs_ladder/, 'Tangga besi', 'unit', 1500000], [/^stairs_/, 'Tangga', 'unit', 7000000],
        [/^fence_/, 'Pagar', 'm', 450000], [/^part_/, 'Partisi', 'm', 600000], [/^skyl_/, 'Kaca atap (skylight)', 'unit', 3000000],
        [/^san_toilet|^san_bidet/, 'Kloset', 'unit', 1800000], [/^san_urinal/, 'Urinoir', 'unit', 1500000], [/^san_basin/, 'Wastafel', 'unit', 1200000], [/^san_bath/, 'Bak mandi / bathtub', 'unit', 4500000],
        [/^san_shower/, 'Shower', 'unit', 1800000], [/^san_/, 'Aksesori kamar mandi', 'unit', 450000],
        [/^kit_fridge/, 'Kulkas', 'unit', 5500000], [/^kit_hob/, 'Kompor', 'unit', 1500000], [/^kit_hood/, 'Cooker hood', 'unit', 1800000], [/^kit_sink/, 'Kitchen sink + kabinet', 'unit', 2500000], [/^kit_/, 'Kabinet dapur', 'unit', 1800000],
        [/^elec_panel/, 'Panel listrik (MCB)', 'unit', 900000], [/^elec_/, 'Titik listrik', 'unit', 150000], [/^util_tank/, 'Toren air', 'unit', 2800000],
        [/^lamp_chandelier/, 'Lampu hias', 'unit', 1500000], [/^lamp_/, 'Lampu', 'unit', 150000],
        [/^app_ac_outdoor/, 'AC unit luar (sepaket dengan AC dalam)', 'unit', 0], [/^app_ac/, 'AC', 'unit', 4800000], [/^app_fan/, 'Kipas angin', 'unit', 450000], [/^app_tv|^fur_tvset/, 'TV', 'unit', 4500000],
        [/^gdn_lawn/, 'Rumput taman', 'm²', 55000], [/^gdn_path|^gdn_paving/, 'Jalan taman / paving', 'm²', 260000], [/^gdn_pond|^gdn_pool/, 'Kolam', 'unit', 4000000], [/^gdn_tree/, 'Pohon', 'unit', 350000], [/^gdn_/, 'Elemen taman', 'unit', 300000],
        [/^rk_car|^rk_motorbike/, 'Kendaraan (tidak dihitung)', 'unit', 0],
        [/^(sofa|rk_sofa|rk_armchair)/, 'Sofa / kursi santai', 'unit', 4500000], [/^(bed|rk_bed|fur_bed)/, 'Tempat tidur + kasur', 'unit', 5000000], [/^(wardrobe|fur_ward)/, 'Lemari pakaian', 'unit', 4000000],
        [/^(desk|rk_desk)/, 'Meja kerja', 'unit', 1800000], [/^(table|rk_coffee|rk_sidetable|rk_dining)/, 'Meja', 'unit', 1800000], [/^plant|^rk_plant|^rk_vase/, 'Tanaman / vas', 'unit', 200000], [/^rug/, 'Karpet', 'unit', 900000],
        [/^rk_washer/, 'Mesin cuci', 'unit', 3800000], [/^rk_dispenser/, 'Dispenser', 'unit', 900000],
        [/^(fur_|rk_)/, 'Furnitur', 'unit', 1600000]
    ];
    function ruleFor(type) { for (const r of ITEM_RULES) if (r[0].test(type)) return r; return [null, 'Perabot', 'unit', 1000000]; }
    const priceOf = (key, def) => (typeof userPrices[key] === 'number' ? userPrices[key] : def);

    function buildBOQ() {
        const secs = {}; // seksi -> baris
        const add = (sec, key, name, unit, qty, def) => {
            if (!(qty > 0.0001)) return;
            const rows = secs[sec] || (secs[sec] = []);
            const ex = rows.find(r => r.key === key); if (ex) { ex.qty += qty; return; }
            rows.push({ key, name, unit, qty, def });
        };
        let area = 0, perim = 0;
        state.levels.forEach((_lv, li) => {
            const info = levelInfo(li);
            const tag = state.levels.length > 1 ? ` (${info.name})` : '';
            let wallNet = 0, wallLen = 0;
            const opArea = { door: 0, window: 0 };
            info.walls.forEach(w => {
                if (w.hidden) return;
                const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), H = w.height > 0 ? w.height : info.wallH;
                let a = L * H; wallLen += L;
                info.openings.filter(o => o.wallId === w.id).forEach(o => { const oa = o.width * o.height; a -= oa; opArea[o.type] += oa; });
                wallNet += Math.max(0, a);
            });
            if (li === 0) add('Struktur', 'pondasi', MAT.pondasi[0], 'm³', wallLen * 0.6 * 0.7, MAT.pondasi[2]);
            add('Dinding & finishing', 'bata', MAT.bata[0], 'm²', wallNet, MAT.bata[2]);
            add('Dinding & finishing', 'plester', MAT.plester[0], 'm²', wallNet * 2, MAT.plester[2]);
            add('Dinding & finishing', 'cat', MAT.cat[0], 'm²', wallNet * 2, MAT.cat[2]);
            info.rooms.forEach(r => {
                area += r.area;
                if (!r.hideFloor) { const k = ({ wood: 'kayu', walnut: 'walnut', parquet: 'parket', concrete: 'semen', marble: 'marmer', marble_black: 'marmer', terrazzo: 'teraso' })[r.floor] || 'keramik'; add('Lantai & plafon', k, MAT[k][0], 'm²', r.area, MAT[k][2]); }
                if (r.ceil) add('Lantai & plafon', 'plafon', MAT.plafon[0], 'm²', r.area, MAT.plafon[2]);
            });
            add('Pintu & jendela', 'pintu', MAT.pintu[0], 'm²', opArea.door, MAT.pintu[2]);
            add('Pintu & jendela', 'jendela', MAT.jendela[0], 'm²', opArea.window, MAT.jendela[2]);
            info.furniture.forEach(f => {
                if (/^roof_/.test(f.type)) { const flat = f.type === 'roof_flat'; add('Atap', flat ? 'dak' : 'atap', flat ? MAT.dak[0] : MAT.atap[0], 'm²', f.width * f.depth * (flat ? 1 : 1.25), flat ? MAT.dak[2] : MAT.atap[2]); return; }
                const [, nm, unit, price] = ruleFor(f.type);
                const sec = /^(stairs_|fence_|part_|skyl_|san_|kit_|elec_|util_|lamp_|app_)/.test(f.type) ? 'Fixture & instalasi' : /^gdn_|^rk_car|^rk_motor/.test(f.type) ? 'Taman & luar ruang' : 'Furnitur & perabot';
                if (price === 0 && /rk_car|rk_motor|app_ac_outdoor/.test(f.type)) return;
                const q = unit === 'm²' ? (/^rk_curtain/.test(f.type) ? f.width * f.height : f.width * f.depth) : unit === 'm' ? f.width : 1;
                add(sec, f.type, nm + (/^(fur_|rk_|gdn_|san_|kit_|lamp_|app_)/.test(f.type) ? ' – ' + (FURNITURE_CATALOG[f.type] ? FURNITURE_CATALOG[f.type].name : f.type) : ''), unit, q, price);
            });
        });
        return { secs, area, order: ['Struktur', 'Dinding & finishing', 'Lantai & plafon', 'Pintu & jendela', 'Atap', 'Fixture & instalasi', 'Furnitur & perabot', 'Taman & luar ruang'] };
    }
    function openRAB() {
        const boq = buildBOQ();
        const m = U.modal('RAB & Daftar Bahan (Perkiraan)', { wide: true });
        const warn = document.createElement('div'); warn.className = 'rk-warn';
        warn.innerHTML = '<b>Perkiraan awal, bukan penawaran.</b> Harga satuan di bawah adalah angka kasar (material + upah) dan <b>harus Anda sesuaikan</b> dengan harga di daerah/pemasok Anda. Volume dihitung dari gambar: dinding dikurangi bukaan, luas ruangan, dan jumlah objek. Ketuk kotak harga untuk mengubah; perubahan tersimpan di perangkat ini.';
        m.body.appendChild(warn);
        const ov = document.createElement('div'); ov.className = 'rk-row'; ov.innerHTML = `<span>Biaya tak terduga + keuntungan kontraktor (%)</span><input type="number" id="rk-ovh" min="0" max="50" step="1" value="${priceOf('_ovh', 10)}" style="width:70px">`;
        m.body.appendChild(ov);
        const tbl = document.createElement('table'); tbl.className = 'rk-t'; m.body.appendChild(tbl);
        const rowsRef = [];
        const render = () => {
            tbl.innerHTML = '<thead><tr><th>Uraian</th><th>Sat.</th><th class="n">Volume</th><th class="n">Harga satuan (Rp)</th><th class="n">Jumlah (Rp)</th></tr></thead>';
            const tb = document.createElement('tbody'); tbl.appendChild(tb); rowsRef.length = 0;
            let grand = 0;
            boq.order.forEach(sec => {
                const rows = boq.secs[sec]; if (!rows || !rows.length) return;
                const hr = document.createElement('tr'); hr.className = 'grp'; hr.innerHTML = `<td colspan="5">${U.esc(sec)}</td>`; tb.appendChild(hr);
                let sub = 0;
                rows.forEach(r => {
                    const price = priceOf(r.key, r.def), tot = price * r.qty; sub += tot;
                    const tr = document.createElement('tr');
                    tr.innerHTML = `<td>${U.esc(r.name)}</td><td>${r.unit}</td><td class="n">${U.fmtN(r.qty, 2)}</td><td class="n"><input type="number" min="0" step="1000" value="${Math.round(price)}"></td><td class="n">${U.fmtRp(tot)}</td>`;
                    tr.querySelector('input').onchange = e => { userPrices[r.key] = Math.max(0, parseFloat(e.target.value) || 0); savePrices(); render(); };
                    tb.appendChild(tr); rowsRef.push({ sec, r, price, tot });
                });
                const st = document.createElement('tr'); st.className = 'tot'; st.innerHTML = `<td colspan="4">Subtotal ${U.esc(sec)}</td><td class="n">${U.fmtRp(sub)}</td>`; tb.appendChild(st);
                grand += sub;
            });
            const ovh = parseFloat($('rk-ovh').value) || 0, extra = grand * ovh / 100;
            const mk = (label, v, cls) => { const t = document.createElement('tr'); t.className = cls || 'tot'; t.innerHTML = `<td colspan="4">${label}</td><td class="n">${U.fmtRp(v)}</td>`; tb.appendChild(t); };
            mk('Jumlah', grand); mk(`Biaya tak terduga + keuntungan ${ovh}%`, extra); mk('TOTAL PERKIRAAN', grand + extra);
            if (boq.area > 0) { const t = document.createElement('tr'); t.innerHTML = `<td colspan="5" class="rk-note">Luas lantai total ± ${U.fmtN(boq.area, 1)} m² → perkiraan ± ${U.fmtRp((grand + extra) / boq.area)} per m².</td>`; tb.appendChild(t); }
            rowsRef.total = grand + extra;
        };
        $('rk-ovh').onchange = () => { userPrices._ovh = parseFloat($('rk-ovh').value) || 0; savePrices(); render(); };
        render();
        if (!rowsRef.length) { const p = document.createElement('p'); p.className = 'rk-note'; p.textContent = 'Denah masih kosong. Gambar dinding atau muat template dulu.'; m.body.appendChild(p); }
        const csv = () => {
            const q = v => '"' + String(v).replace(/"/g, '""') + '"';
            const lines = [['Seksi', 'Uraian', 'Satuan', 'Volume', 'Harga satuan', 'Jumlah'].map(q).join(';')];
            rowsRef.forEach(x => lines.push([x.sec, x.r.name, x.r.unit, U.fmtN(x.r.qty, 2), Math.round(x.price), Math.round(x.tot)].map(q).join(';')));
            lines.push(['', 'TOTAL PERKIRAAN (termasuk tak terduga/keuntungan)', '', '', '', Math.round(rowsRef.total)].map(q).join(';'));
            dl('ruangku-rab.csv', new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
            showToast('RAB diunduh (.csv, bisa dibuka di Excel)');
        };
        m.footer.appendChild(U.btn('Reset harga', 'warn', () => { userPrices = {}; savePrices(); render(); }));
        m.footer.appendChild(U.btn('Unduh CSV (Excel)', 'pri', csv));
        m.footer.appendChild(U.btn('Tutup', '', m.close));
    }

    // =====================================================================================
    //  NO.1  EKSPOR PDF DENAH BERSKALA (vektor)
    // =====================================================================================
    const HW = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
    const tw = (s, size, bold) => { let w = 0; for (const ch of String(s)) { const c = ch.charCodeAt(0); w += (c >= 32 && c <= 126 ? HW[c - 32] : 556); } return w * size / 1000 * (bold ? 1.07 : 1) * 0.3528; }; // mm

    class PdfG { // kanvas PDF: koordinat mm, titik asal kiri-atas
        constructor() { this.pages = []; this.cur = null; }
        addPage(w, h) { this.cur = { w, h, ops: [] }; this.pages.push(this.cur); }
        _y(y) { return this.cur.h - y; }
        _n(v) { return (Math.round(v * 2.83465 * 100) / 100).toString(); }
        color(c, stroke) { const m = /^#?([0-9a-f]{6})$/i.exec(c) || [0, '000000']; const v = [0, 2, 4].map(i => (parseInt(m[1].substr(i, 2), 16) / 255).toFixed(3)).join(' '); this.cur.ops.push(v + (stroke ? ' RG' : ' rg')); }
        lw(mm) { this.cur.ops.push(this._n(mm) + ' w'); }
        dash(on) { this.cur.ops.push(on ? '[' + this._n(1.2) + ' ' + this._n(1) + '] 0 d' : '[] 0 d'); }
        line(x1, y1, x2, y2) { this.cur.ops.push(`${this._n(x1)} ${this._n(this._y(y1))} m ${this._n(x2)} ${this._n(this._y(y2))} l S`); }
        poly(pts, fill, stroke) { const o = pts.map((p, i) => `${this._n(p[0])} ${this._n(this._y(p[1]))} ${i ? 'l' : 'm'}`).join(' '); this.cur.ops.push(o + ' h ' + (fill && stroke ? 'B' : fill ? 'f' : 'S')); }
        rect(x, y, w, h, fill, stroke) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, stroke); }
        arc(cx, cy, r, a0, a1) { // busur sebagai garis patah
            const n = 18, p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } this.poly(p, false, true);
        }
        text(s, x, y, size, o) { // y = garis dasar
            o = o || {}; const w = tw(s, size, o.bold); let px = x; if (o.align === 'center') px = x - w / 2; else if (o.align === 'right') px = x - w;
            const bytes = String(s).replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e\xa0-\xff]/g, c => ({ '²': '\xb2', '³': '\xb3', '×': '\xd7', '°': '\xb0', '–': '\x96', '—': '\x97', '’': '\x92', '•': '\x95', '½': '\xbd' }[c] || '?'));
            const rot = o.rot ? ` ${Math.cos(o.rot).toFixed(4)} ${(-Math.sin(o.rot)).toFixed(4)} ${Math.sin(o.rot).toFixed(4)} ${Math.cos(o.rot).toFixed(4)} ${this._n(px)} ${this._n(this._y(y))} Tm` : ` 1 0 0 1 ${this._n(px)} ${this._n(this._y(y))} Tm`;
            this.cur.ops.push(`BT /${o.bold ? 'F2' : 'F1'} ${size} Tf${rot} (${bytes}) Tj ET`);
        }
        finish() {
            const objs = []; const add = s => { objs.push(s); return objs.length; };
            add('<< /Type /Catalog /Pages 2 0 R >>'); add(''); // 2 = pages (diisi nanti)
            add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
            const kids = [];
            this.pages.forEach(p => {
                const content = p.ops.join('\n'); const cid = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
                const pid = add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this._n(p.w)} ${this._n(p.h)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cid} 0 R >>`); kids.push(pid + ' 0 R');
            });
            objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
            let out = '%PDF-1.4\n', offs = [];
            objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
            const xr = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
            const u = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) u[i] = out.charCodeAt(i) & 255; return new Blob([u], { type: 'application/pdf' });
        }
    }

    const PAPER = { A4: [297, 210], A3: [420, 297] };
    const SCALES = [20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500];

    // Gambar satu denah lantai ke G pada kotak area (ax, ay, aw, ah) dengan skala 1:den
    function drawPlan(G, info, den, ox, oy) { // (ox, oy) = posisi dunia (0,0) di kertas dalam mm; 1 m = 1000/den mm
        const k = 1000 / den, X = x => ox + x * k, Y = y => oy + y * k;
        const bb = info.bbox;
        // ruangan: area & nama
        info.rooms.forEach(rm => {
            const pts = rm.r.pts.map(p => [X(p.x), Y(p.y)]);
            G.color(rm.type === 'bathroom' || rm.type === 'kitchen' ? '#e8f1f8' : rm.type === 'bedroom' ? '#f7f1e7' : '#f4f6f8'); G.poly(pts, true, false);
        });
        // perabot
        G.lw(0.12); G.color('#8a94a3', true); G.color('#ffffff');
        info.furniture.forEach(f => {
            if (/^(roof_|skyl_|rk_painting|rk_mirror|rk_clock|rk_curtain|elec_|lamp_)/.test(f.type)) return;
            const ground = /^gdn_(lawn|path|paving)/.test(f.type);
            const a = f.rotation * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), hw = f.width / 2, hd = f.depth / 2;
            const pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([px, py]) => [X(f.x + px * c - py * s), Y(f.y + px * s + py * c)]);
            G.color(ground ? '#dcefd5' : '#fafafa'); G.poly(pts, true, true);
            if (/^stairs_/.test(f.type)) { G.color('#8a94a3', true); const n = Math.max(6, Math.round(f.depth / 0.28)); for (let i = 1; i < n; i++) { const t = -hd + (f.depth * i) / n; const p1 = [X(f.x + -hw * c - t * s), Y(f.y + -hw * s + t * c)], p2 = [X(f.x + hw * c - t * s), Y(f.y + hw * s + t * c)]; G.line(p1[0], p1[1], p2[0], p2[1]); } }
            if (f.type === 'bed' || /^rk_bed|^fur_bed/.test(f.type)) { G.color('#8a94a3', true); const q = [[-hw * 0.9, -hd + 0.12], [hw * 0.9, -hd + 0.12]].map(([px, py]) => [X(f.x + px * c - py * s), Y(f.y + px * s + py * c)]); G.line(q[0][0], q[0][1], q[1][0], q[1][1]); }
        });
        // dinding
        G.color('#1f2937');
        info.walls.forEach(w => {
            if (w.hidden) return;
            const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1, t = (w.thickness || 0.18) / 2, nx = -dy / L * t, ny = dx / L * t, ex = dx / L * t, ey = dy / L * t;
            G.poly([[X(w.x1 - ex + nx), Y(w.y1 - ey + ny)], [X(w.x2 + ex + nx), Y(w.y2 + ey + ny)], [X(w.x2 + ex - nx), Y(w.y2 + ey - ny)], [X(w.x1 - ex - nx), Y(w.y1 - ey - ny)]], true, false);
        });
        // bukaan: lubangi dinding lalu gambar simbol
        info.openings.forEach(o => {
            const w = info.walls.find(q => q.id === o.wallId); if (!w) return;
            const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, th = (w.thickness || 0.18) / 2 + 0.01;
            const cx = w.x1 + dx * o.t, cy = w.y1 + dy * o.t, hw = o.width / 2;
            const P = (a, b) => [X(cx + ux * a + nx * b), Y(cy + uy * a + ny * b)];
            G.color('#ffffff'); G.poly([P(-hw, -th), P(hw, -th), P(hw, th), P(-hw, th)], true, false);
            G.color('#1f2937', true); G.lw(0.18);
            if (o.type === 'window') { G.line(...P(-hw, -th), ...P(-hw, th)); G.line(...P(hw, -th), ...P(hw, th)); G.lw(0.12); G.line(...P(-hw, -th * 0.4), ...P(hw, -th * 0.4)); G.line(...P(-hw, th * 0.4), ...P(hw, th * 0.4)); G.line(...P(-hw, 0), ...P(hw, 0)); }
            else {
                const hinge = o.flip ? hw : -hw, sgn = o.mirror ? -1 : 1, W = o.width, a0 = Math.atan2(ny * sgn, nx * sgn);
                const hp = P(hinge, 0), tip = P(hinge, W * sgn);
                G.line(hp[0], hp[1], tip[0], tip[1]);
                const ang = (px, py) => Math.atan2(py, px);
                const vx = [X(cx + ux * (-hinge) + nx * 0) - hp[0], Y(cy + uy * (-hinge) + ny * 0) - hp[1]], tx = [tip[0] - hp[0], tip[1] - hp[1]];
                let s0 = ang(tx[0], tx[1]), s1 = ang(vx[0], vx[1]); let d = s1 - s0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
                G.lw(0.1); G.arc(hp[0], hp[1], W * k, s0, s0 + d);
            }
        });
        // label ruangan
        info.rooms.forEach(rm => {
            const cx = X(rm.r.cx), cy = Y(rm.r.cy), sz = Math.max(2.2, Math.min(4, Math.sqrt(rm.area) * k * 0.09));
            G.color('#111827'); G.text(rm.name, cx, cy - 0.3, sz, { align: 'center', bold: true });
            G.color('#475569'); G.text(`${U.fmtN(rm.area, 1)} m²`, cx, cy + sz * 1.05, sz * 0.85, { align: 'center' });
        });
        // garis dimensi keseluruhan
        const dim = (x1, y1, x2, y2, label, off, vertical) => {
            G.color('#374151', true); G.lw(0.15);
            if (!vertical) { const yy = Y(y1) + off; G.line(X(x1), yy, X(x2), yy); G.line(X(x1), yy - 1.4, X(x1), yy + 1.4); G.line(X(x2), yy - 1.4, X(x2), yy + 1.4); G.color('#111827'); G.text(label, (X(x1) + X(x2)) / 2, yy - 0.9, 3, { align: 'center' }); }
            else { const xx = X(x1) + off; G.line(xx, Y(y1), xx, Y(y2)); G.line(xx - 1.4, Y(y1), xx + 1.4, Y(y1)); G.line(xx - 1.4, Y(y2), xx + 1.4, Y(y2)); G.color('#111827'); G.text(label, xx - 0.9, (Y(y1) + Y(y2)) / 2, 3, { align: 'center', rot: Math.PI / 2 }); }
        };
        dim(bb.x0, bb.y1, bb.x1, bb.y1, `${U.fmtN(bb.x1 - bb.x0, 2)} m`, 7, false);
        dim(bb.x0, bb.y0, bb.x0, bb.y1, `${U.fmtN(bb.y1 - bb.y0, 2)} m`, -7, true);
    }

    function exportPDF(opt) {
        const [pw0, ph0] = PAPER[opt.paper];
        const infos = state.levels.map((_l, i) => levelInfo(i));
        const bb = infos.reduce((b, i) => ({ x0: Math.min(b.x0, i.bbox.x0), y0: Math.min(b.y0, i.bbox.y0), x1: Math.max(b.x1, i.bbox.x1), y1: Math.max(b.y1, i.bbox.y1) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
        const bw = bb.x1 - bb.x0, bh = bb.y1 - bb.y0;
        const land = opt.orient === 'auto' ? bh <= bw * 1.1 : opt.orient === 'land';
        const PW = land ? pw0 : ph0, PH = land ? ph0 : pw0, M = 10, TB_H = 24;
        const aw = PW - 2 * M, ah = PH - 2 * M - TB_H, pad = 18; // pad: ruang garis dimensi (mm)
        let den = opt.scale === 'auto' ? (SCALES.find(s => (bw * 1000 / s + pad * 2 <= aw) && (bh * 1000 / s + pad * 2 <= ah)) || 500) : parseInt(opt.scale, 10);
        const G = new PdfG(), date = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        const frame = (title, sub) => {
            G.addPage(PW, PH); G.color('#111827', true); G.lw(0.5); G.rect(M, M, PW - 2 * M, PH - 2 * M, false, true);
            G.lw(0.3); G.line(M, PH - M - TB_H, PW - M, PH - M - TB_H);
            G.color('#0f172a'); G.text(opt.title || 'Denah Rumah', M + 4, PH - M - TB_H + 9, 7, { bold: true });
            G.color('#334155'); G.text(title, M + 4, PH - M - TB_H + 16, 4.5);
            G.text(sub, M + 4, PH - M - TB_H + 21, 3.4);
            G.color('#64748b'); G.text('Dibuat dengan RuangKu • ' + date, PW - M - 4, PH - M - 3, 3, { align: 'right' });
            if (opt.author) { G.color('#334155'); G.text('Penyusun: ' + opt.author, PW - M - 4, PH - M - TB_H + 9, 3.6, { align: 'right' }); }
        };
        infos.forEach((info, li) => {
            frame(`${info.name} – Denah skala 1 : ${den}`, `Luas ruangan terhitung ± ${U.fmtN(info.rooms.reduce((s, r) => s + r.area, 0), 1)} m²  •  Tinggi dinding ${U.fmtN(info.wallH, 2)} m`);
            const k = 1000 / den, cx = PW / 2 - ((bb.x0 + bb.x1) / 2) * k, cy = M + ah / 2 - ((bb.y0 + bb.y1) / 2) * k;
            drawPlan(G, info, den, cx, cy);
            // panah utara & skala batang
            G.color('#111827', true); G.lw(0.4); G.line(PW - M - 14, M + 16, PW - M - 14, M + 6); G.color('#111827'); G.poly([[PW - M - 14, M + 4], [PW - M - 16, M + 9], [PW - M - 12, M + 9]], true, false); G.text('U', PW - M - 14, M + 21, 4, { align: 'center', bold: true });
            const sbm = den <= 100 ? 1 : 2, sbl = sbm * k; G.color('#111827', true); G.lw(0.3);
            for (let i = 0; i < 5; i++) { G.color(i % 2 ? '#ffffff' : '#111827'); G.rect(M + 6 + i * sbl, PH - M - TB_H - 8, sbl, 2, true, true); }
            G.color('#111827'); G.text('0', M + 6, PH - M - TB_H - 10, 2.8, { align: 'center' }); G.text(`${5 * sbm} m`, M + 6 + 5 * sbl, PH - M - TB_H - 10, 2.8, { align: 'center' });
            void li;
        });
        if (opt.table) { // tabel luas ruangan
            frame('Daftar ruangan & luas', `Skala gambar 1 : ${den}`);
            let y = M + 12; G.color('#0f172a'); G.text('Daftar Ruangan', M + 6, y, 6, { bold: true }); y += 8;
            infos.forEach(info => {
                G.color('#0f766e'); G.text(info.name, M + 6, y, 4.6, { bold: true }); y += 6;
                let tot = 0; info.rooms.forEach((rm, i) => { if (y > PH - M - TB_H - 8) return; G.color('#111827'); G.text(`${i + 1}. ${rm.name}`, M + 10, y, 3.8); G.text(`${U.fmtN(rm.area, 2)} m²`, M + 90, y, 3.8, { align: 'right' }); tot += rm.area; y += 5; });
                G.color('#111827'); G.text('Jumlah', M + 10, y, 3.8, { bold: true }); G.text(`${U.fmtN(tot, 2)} m²`, M + 90, y, 3.8, { align: 'right', bold: true }); y += 9;
            });
        }
        if (opt.rab) { // ringkasan RAB
            const boq = buildBOQ(); frame('Ringkasan RAB (perkiraan awal)', 'Perkiraan kasar; sesuaikan harga satuan dengan harga setempat');
            let y = M + 12; G.color('#0f172a'); G.text('Rencana Anggaran Biaya – Perkiraan', M + 6, y, 6, { bold: true }); y += 8; let grand = 0;
            boq.order.forEach(sec => {
                const rows = boq.secs[sec]; if (!rows) return; let sub = 0; rows.forEach(r => { sub += priceOf(r.key, r.def) * r.qty; });
                grand += sub; if (y > PH - M - TB_H - 8) return;
                G.color('#111827'); G.text(sec, M + 10, y, 4); G.text(U.fmtRp(sub), PW - M - 8, y, 4, { align: 'right' }); y += 6;
            });
            const ovh = priceOf('_ovh', 10); G.text(`Tak terduga + keuntungan ${ovh}%`, M + 10, y, 4); G.text(U.fmtRp(grand * ovh / 100), PW - M - 8, y, 4, { align: 'right' }); y += 7;
            G.color('#0f172a'); G.text('TOTAL PERKIRAAN', M + 10, y, 5, { bold: true }); G.text(U.fmtRp(grand * (1 + ovh / 100)), PW - M - 8, y, 5, { align: 'right', bold: true });
        }
        const blob = G.finish();
        if (opt.returnBlob) return blob;
        dl('ruangku-denah.pdf', blob);
        showToast(`PDF disimpan (skala 1:${den}, ${opt.paper})`);
    }
    function openPDF() {
        const m = U.modal('Ekspor PDF Denah Berskala');
        m.body.innerHTML = `<div class="rk-warn">PDF berisi gambar <b>vektor</b> (tajam di ukuran apa pun): dinding, pintu/jendela, perabot, nama & luas ruangan, garis ukuran, skala batang, dan kotak judul. Setiap lantai satu halaman.</div>
          <label class="rk-row"><span>Judul proyek</span><input type="text" id="rk-pdf-t" value="Denah Rumah" style="width:60%"></label>
          <label class="rk-row"><span>Penyusun (opsional)</span><input type="text" id="rk-pdf-a" style="width:60%" placeholder="nama Anda"></label>
          <label class="rk-row"><span>Ukuran kertas</span><select id="rk-pdf-p"><option value="A4">A4</option><option value="A3">A3</option></select></label>
          <label class="rk-row"><span>Arah kertas</span><select id="rk-pdf-o"><option value="auto">Otomatis</option><option value="land">Mendatar</option><option value="port">Tegak</option></select></label>
          <label class="rk-row"><span>Skala</span><select id="rk-pdf-s"><option value="auto">Otomatis (paling besar yang muat)</option>${SCALES.map(s => `<option value="${s}">1 : ${s}</option>`).join('')}</select></label>
          <label class="rk-row"><span>Sertakan daftar ruangan & luas</span><input type="checkbox" id="rk-pdf-tb" checked></label>
          <label class="rk-row"><span>Sertakan ringkasan RAB</span><input type="checkbox" id="rk-pdf-rab"></label>`;
        m.footer.appendChild(U.btn('Batal', '', m.close));
        m.footer.appendChild(U.btn('Buat PDF', 'pri', () => {
            const g = id => $(id);
            const o = { title: g('rk-pdf-t').value.trim() || 'Denah Rumah', author: g('rk-pdf-a').value.trim(), paper: g('rk-pdf-p').value, orient: g('rk-pdf-o').value, scale: g('rk-pdf-s').value, table: g('rk-pdf-tb').checked, rab: g('rk-pdf-rab').checked };
            m.close();
            try { exportPDF(o); } catch (e) { console.error(e); showToast('Gagal membuat PDF: ' + (e.message || e)); }
        }));
    }

    window.RKPlan = { drawPlan, exportPDF, openTemplates, openRAB, openPDF, TEMPLATES, levelInfo, buildBOQ };
})();
