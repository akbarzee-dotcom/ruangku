/* RuangKu - Menu "Alat", pilih banyak objek + kelompok + kunci + salin ke lantai (No.13),
   dan impor model 3D .glb milik sendiri (No.4). Dimuat setelah app.js, rk-ui.js, rk-assets.js, rk-plan.js. */
(function () {
    'use strict';
    const U = window.RKUI;
    const $ = id => document.getElementById(id);

    // =====================================================================================
    //  PILIH BANYAK, KELOMPOK, KUNCI
    // =====================================================================================
    const sel = new Set();       // id furnitur yang dipilih (lantai aktif)
    let multiMode = false, gd = null, bar = null;
    const furnById = id => state.furniture.find(f => f.id === id);
    const selItems = () => [...sel].map(furnById).filter(Boolean);

    function hitFurniture(world) {
        const rank = it => (it.type === 'rug' || isGroundCover(it)) ? 1 : isRoofItem(it) ? 2 : 0;
        for (const item of [...state.furniture].sort((a, b) => rank(a) - rank(b))) {
            const dx = world.x - item.x, dy = world.y - item.y, rad = (-item.rotation * Math.PI) / 180;
            const lx = dx * Math.cos(rad) - dy * Math.sin(rad), ly = dx * Math.sin(rad) + dy * Math.cos(rad);
            const minHit = isWallMounted(item) || item.width < 0.3 ? 0.14 : 0;
            if (Math.abs(lx) <= Math.max(item.width / 2, minHit) && Math.abs(ly) <= Math.max(item.depth / 2, minHit)) return item;
        }
        return null;
    }
    function addGroupMembers(it) { if (it.gid) state.furniture.forEach(f => { if (f.gid === it.gid) sel.add(f.id); }); else sel.add(it.id); }
    function clearSel() { if (sel.size) { sel.clear(); updateBar(); render2D(); } }

    function updateBar() {
        const n = sel.size;
        if (!n) { if (bar) bar.style.display = 'none'; return; }
        if (!bar) {
            bar = document.createElement('div'); bar.className = 'rk-bar'; bar.id = 'rk-selbar';
            document.getElementById('pane-2d').appendChild(bar);
        }
        const items = selItems(), allLocked = items.length && items.every(f => f.locked), grouped = items.some(f => f.gid);
        bar.style.display = 'flex'; bar.innerHTML = '';
        const t = document.createElement('b'); t.textContent = `${n} objek dipilih`; bar.appendChild(t);
        const mk = (label, fn, cls) => { const b = U.btn(label, cls, fn); b.style.padding = '5px 10px'; bar.appendChild(b); };
        if (n > 1) mk('Kelompokkan', groupSel);
        if (grouped) mk('Lepas kelompok', ungroupSel);
        mk(allLocked ? 'Buka kunci' : 'Kunci', () => lockSel(!allLocked));
        mk('Salin ke lantai…', copyToLevelDialog);
        mk('Hapus', delSel, 'warn');
        mk('Selesai', clearSel);
    }
    function groupSel() { pushHistory(); const g = 'g' + Math.random().toString(36).slice(2, 9); selItems().forEach(f => { f.gid = g; }); updateBar(); sync3DScene(); showToast('Objek dikelompokkan: kini bergerak bersama'); }
    function ungroupSel() { pushHistory(); selItems().forEach(f => { delete f.gid; }); updateBar(); sync3DScene(); showToast('Kelompok dilepas'); }
    function lockSel(on) { pushHistory(); selItems().forEach(f => { if (on) f.locked = true; else delete f.locked; }); updateBar(); render2D(); sync3DScene(); showToast(on ? 'Objek dikunci (tidak bisa digeser atau dihapus)' : 'Kunci dibuka'); }
    function delSel() {
        const items = selItems().filter(f => !f.locked), skipped = sel.size - items.length;
        if (!items.length) { showToast('Semua objek terkunci. Buka kunci dulu.'); return; }
        pushHistory(); const ids = new Set(items.map(f => f.id)); state.furniture = state.furniture.filter(f => !ids.has(f.id));
        sel.clear(); deselectAll(); updateBar(); showToast(`${items.length} objek dihapus` + (skipped ? ` (${skipped} terkunci dilewati)` : ''));
    }
    function cloneItems(items) { // salinan dengan id baru; kelompok tetap utuh (gid baru per kelompok)
        const gmap = {};
        return items.map(f => { const c = JSON.parse(JSON.stringify(f)); c.id = uid(); if (c.gid) { gmap[c.gid] = gmap[c.gid] || ('g' + Math.random().toString(36).slice(2, 9)); c.gid = gmap[c.gid]; } delete c.locked; return c; });
    }
    function copyToLevel(target, items) {
        const lv = state.levels[target]; if (!lv) return;
        pushHistory(); lv.furniture.push(...cloneItems(items));
        sync3DScene(); render2D(); showToast(`${items.length} objek disalin ke ${lv.name}`);
    }
    function copyToLevelDialog() {
        const items = selItems().length ? selItems() : (state.selectedItem && state.selectedItem.category === 'furniture' ? [furnById(state.selectedItem.id)].filter(Boolean) : []);
        if (!items.length) { showToast('Pilih objek dulu'); return; }
        const others = state.levels.map((l, i) => ({ l, i })).filter(x => x.i !== state.activeLevel);
        if (!others.length) { showToast('Hanya ada satu lantai. Tambah lantai dulu lewat menu Lantai.'); return; }
        const m = U.modal('Salin ke lantai lain');
        m.body.innerHTML = `<p class="rk-note" style="margin:0 0 10px">${items.length} objek akan disalin pada posisi yang sama. Objek asli tidak berubah.</p>`;
        others.forEach(({ l, i }) => m.body.appendChild(U.btn(`Salin ke ${l.name}`, 'pri', () => { m.close(); copyToLevel(i, items); })));
        m.body.querySelectorAll('button').forEach(b => { b.style.display = 'block'; b.style.margin = '6px 0'; });
        m.footer.appendChild(U.btn('Batal', '', m.close));
    }

    function duplicateLevel() {
        if (state.levels.length >= MAX_LEVELS) { showToast(`Maksimal ${MAX_LEVELS} lantai`); return; }
        pushHistory();
        const src = activeLevelObj(), lv = makeLevel(`${src.name} (salinan)`), idmap = {};
        lv.wallHeight = src.wallHeight; lv.wallThickness = src.wallThickness;
        lv.walls = src.walls.map(w => { const c = { ...w, id: uid() }; idmap[w.id] = c.id; return c; });
        lv.openings = src.openings.map(o => ({ ...o, id: uid(), wallId: idmap[o.wallId] || o.wallId })).filter(o => idmap[o.wallId] || true);
        lv.furniture = cloneItems(src.furniture.filter(f => !/^(roof_|stairs_|gdn_)/.test(f.type)));
        lv.roomMeta = JSON.parse(JSON.stringify(src.roomMeta));
        state.levels.splice(state.activeLevel + 1, 0, lv);
        state.activeLevel += 1;
        renderLevelMenu(); syncSettingsUI(); render2D(); sync3DScene();
        showToast(`Lantai diduplikasi. Atap, tangga, dan taman tidak ikut disalin.`);
    }

    // Hubungkan ke peristiwa mouse/sentuh di kanvas 2D
    function wire() {
        const cv = $('canvas2d'); if (!cv) return;
        const downHandler = e => {
            if (e.target !== cv || (e.button !== undefined && e.button !== 0) || state.activeTool !== 'select') return;
            const pos = getPointerPos(e), world = screenToWorld(pos.x, pos.y), it = hitFurniture(world);
            const multi = e.shiftKey || e.ctrlKey || e.metaKey || multiMode;
            const stop = () => { e.stopImmediatePropagation(); e.preventDefault(); };
            if (multi) {
                if (it) { if (sel.has(it.id)) { if (it.gid) state.furniture.forEach(f => { if (f.gid === it.gid) sel.delete(f.id); }); else sel.delete(it.id); } else addGroupMembers(it); deselectKeep(); updateBar(); render2D(); }
                stop(); return;
            }
            if (it && (sel.has(it.id) || it.gid)) { // seret kelompok / banyak objek
                if (!sel.has(it.id)) { sel.clear(); addGroupMembers(it); }
                if (sel.size > 1) { stop(); startGroupDrag(world); updateBar(); return; }
            }
            if (sel.size) { sel.clear(); updateBar(); render2D(); }
        };
        window.addEventListener('mousedown', downHandler, true);
        cv.addEventListener('touchstart', e => { if (e.touches.length === 1 && (multiMode || sel.size || furnitureAtTouch(e))) downHandler(Object.assign(e, { button: 0 })); }, true);
        const furnitureAtTouch = e => { const p = getPointerPos(e), it = hitFurniture(screenToWorld(p.x, p.y)); return !!(it && it.gid); };
        // Objek terkunci: pilih boleh, geser tidak
        cv.addEventListener('mousedown', () => { const s = state.selectedItem; if (s && s.category === 'furniture') { const f = furnById(s.id); if (f && f.locked && view2D.isDraggingObj) view2D.isDraggingObj = false; } });
        cv.addEventListener('touchstart', () => { const s = state.selectedItem; if (s && s.category === 'furniture') { const f = furnById(s.id); if (f && f.locked && view2D.isDraggingObj) view2D.isDraggingObj = false; } });
        const moveHandler = e => {
            if (!gd) return;
            const p = getPointerPos(e), w = screenToWorld(p.x, p.y), dx = w.x - gd.start.x, dy = w.y - gd.start.y;
            if (!gd.moved && Math.hypot(dx, dy) < 0.04) return;
            gd.moved = true;
            gd.items.forEach(({ f, x, y }) => { if (f.locked) return; f.x = Math.round((x + dx) * 20) / 20; f.y = Math.round((y + dy) * 20) / 20; });
            render2D(); e.preventDefault();
        };
        window.addEventListener('mousemove', moveHandler);
        cv.addEventListener('touchmove', e => { if (gd) { moveHandler(e); e.stopImmediatePropagation(); } }, true);
        const upHandler = () => { if (!gd) return; const moved = gd.moved; gd = null; if (moved) sync3DScene(); };
        window.addEventListener('mouseup', upHandler); cv.addEventListener('touchend', upHandler, true);
    }
    function deselectKeep() { state.selectedItem = null; const p = $('inspector-panel'); if (p) p.classList.add('hidden'); }
    function startGroupDrag(world) { pushHistory(); gd = { start: world, moved: false, items: selItems().map(f => ({ f, x: f.x, y: f.y })) }; }

    // Gambar bingkai pilihan di atas denah
    function hookRender() {
        const orig = window.render2D;
        window.render2D = function () {
            const r = orig.apply(this, arguments);
            try {
                if (sel.size || state.furniture.some(f => f.locked)) {
                    ctx.save();
                    state.furniture.forEach(f => {
                        const isSel = sel.has(f.id);
                        if (!isSel && !f.locked) return;
                        const c = worldToScreen(f.x, f.y), s = view2D.scale;
                        ctx.translate(c.x, c.y); ctx.rotate((f.rotation * Math.PI) / 180);
                        if (isSel) { ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(-f.width * s / 2 - 3, -f.depth * s / 2 - 3, f.width * s + 6, f.depth * s + 6); ctx.setLineDash([]); }
                        if (f.locked) { ctx.fillStyle = '#fbbf24'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔒', 0, -f.depth * s / 2 - 6); }
                        ctx.rotate(-(f.rotation * Math.PI) / 180); ctx.translate(-c.x, -c.y);
                    });
                    ctx.restore();
                }
            } catch (e) { console.warn('rk-tools render', e); }
            return r;
        };
        // Hapus objek terkunci diblokir; ganti lantai membersihkan pilihan
        const del = window.deleteSelected;
        window.deleteSelected = function () {
            const s = state.selectedItem;
            if (s && s.category === 'furniture') { const f = furnById(s.id); if (f && f.locked) { showToast('Objek terkunci. Buka kunci dulu untuk menghapus.'); return; } }
            return del.apply(this, arguments);
        };
        const rl = window.renderLevelMenu; window.renderLevelMenu = function () { sel.clear(); updateBar(); return rl.apply(this, arguments); };
        const si = window.selectItem;
        window.selectItem = function (cat, id) { // klik anggota kelompok -> seluruh kelompok terpilih
            const r = si.apply(this, arguments);
            if (cat === 'furniture') { const f = furnById(id); if (f && f.gid && !gd) { sel.clear(); addGroupMembers(f); updateBar(); } }
            refreshInsp();
            return r;
        };
        const ds = window.deselectAll; window.deselectAll = function () { const r = ds.apply(this, arguments); if (!multiMode) { sel.clear(); updateBar(); } refreshInsp(); return r; };
    }

    // Bagian "Kunci & salin" di panel properti furnitur
    function buildInsp() {
        const host = $('insp-furniture-group'); if (!host || $('rk-insp')) return;
        const box = document.createElement('div'); box.id = 'rk-insp'; box.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px';
        const b1 = U.btn('🔒 Kunci', '', () => { const s = state.selectedItem; if (!s) return; const f = furnById(s.id); if (!f) return; pushHistory(); if (f.locked) delete f.locked; else f.locked = true; refreshInsp(); render2D(); showToast(f.locked ? 'Objek dikunci' : 'Kunci dibuka'); }); b1.id = 'rk-lock';
        const b2 = U.btn('Salin ke lantai…', '', copyToLevelDialog);
        [b1, b2].forEach(b => { b.style.fontSize = '11px'; b.style.padding = '6px 4px'; });
        box.append(b1, b2); host.appendChild(box);
        // Posisi gorden/tirai: tutup / buka
        const cr = document.createElement('div'); cr.id = 'rk-curt-row'; cr.style.cssText = 'display:none;margin-top:8px'; cr.innerHTML = '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px">Posisi gorden / tirai</div>';
        const cg = document.createElement('div'); cg.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px';
        ['closed', 'open'].forEach(v => { const b = U.btn(v === 'closed' ? 'Tutup' : 'Buka', '', () => setItemState(v)); b.dataset.v = v; b.style.fontSize = '11px'; b.style.padding = '6px 4px'; cg.appendChild(b); });
        cr.appendChild(cg); host.appendChild(cr);
        // Posisi pintu / jendela: tutup / setengah / buka
        const oh = $('insp-opening-group');
        if (oh && !$('rk-open-row')) {
            const orow = document.createElement('div'); orow.id = 'rk-open-row'; orow.style.cssText = 'margin-top:8px';
            orow.innerHTML = '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px">Tampilan 3D: posisi pintu / jendela</div>';
            const og = document.createElement('div'); og.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px';
            [['closed', 'Tutup'], ['half', 'Setengah'], ['open', 'Buka']].forEach(([v, l]) => { const b = U.btn(l, '', () => setOpeningState(v)); b.dataset.v = v; b.style.fontSize = '11px'; b.style.padding = '6px 2px'; og.appendChild(b); });
            orow.appendChild(og); oh.appendChild(orow);
        }
    }
    function setItemState(v) { const s = state.selectedItem; if (!s || s.category !== 'furniture') return; const f = furnById(s.id); if (!f) return; pushHistory(); f.state = v; sync3DScene(); render2D(); refreshInsp(); }
    function setOpeningState(v) { const s = state.selectedItem; if (!s || s.category !== 'opening') return; const o = state.openings.find(x => x.id === s.id); if (!o) return; pushHistory(); o.state = v; sync3DScene(); render2D(); refreshInsp(); }
    function setAllOpenings(v) { pushHistory(); state.levels.forEach(l => l.openings.forEach(o => { o.state = v; })); sync3DScene(); render2D(); showToast(v === 'open' ? 'Semua pintu & jendela dibuka (tampilan 3D)' : 'Semua pintu & jendela ditutup (tampilan 3D)'); }
    function setAllCurtains(v) { pushHistory(); state.levels.forEach(l => l.furniture.forEach(f => { if (/^rk_curtain/.test(f.type)) f.state = v; })); sync3DScene(); showToast(v === 'open' ? 'Semua gorden dibuka' : 'Semua gorden ditutup'); }
    function refreshInsp() {
        const b = $('rk-lock'); if (!b) return; const s = state.selectedItem; const f = s && s.category === 'furniture' ? furnById(s.id) : null;
        b.textContent = f && f.locked ? '🔓 Buka kunci' : '🔒 Kunci';
        const cr = $('rk-curt-row'); if (cr) { const show = !!(f && /^rk_curtain/.test(f.type)); cr.style.display = show ? 'block' : 'none'; if (show) cr.querySelectorAll('button').forEach(x => { const on = (f.state || 'closed') === x.dataset.v; x.style.background = on ? '#0891b2' : ''; x.style.borderColor = on ? '#22d3ee' : ''; }); }
        const orow = $('rk-open-row'); if (orow) { const op = s && s.category === 'opening' ? state.openings.find(x => x.id === s.id) : null; if (op) { const dflt = op.type === 'door' ? ((op.style === 'single' || op.style === 'double' || op.style === 'folding' || !op.style) ? 'half' : 'closed') : ((op.style === 'folding' || op.style === 'louver') ? 'half' : 'closed'); const cur = op.state || dflt; orow.querySelectorAll('button').forEach(x => { const on = cur === x.dataset.v; x.style.background = on ? '#0891b2' : ''; x.style.borderColor = on ? '#22d3ee' : ''; }); } }
    }

    // =====================================================================================
    //  IMPOR MODEL 3D (.glb) -- model gratis berlisensi bebas (CC0) milik Anda sendiri
    // =====================================================================================
    if (!FIXTURE_PREFIXES.includes('glb_')) FIXTURE_PREFIXES.push('glb_'); // model .glb dibangun lewat jalur aset RK
    const GLB = { models: {}, db: null };
    const DB_NAME = 'rk-models', STORE = 'm';
    function openDB() {
        return new Promise((ok, no) => {
            if (GLB.db) return ok(GLB.db);
            const rq = indexedDB.open(DB_NAME, 1);
            rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: 'id' });
            rq.onsuccess = () => { GLB.db = rq.result; ok(GLB.db); }; rq.onerror = () => no(rq.error);
        });
    }
    const dbPut = rec => openDB().then(db => new Promise((ok, no) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(rec); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }));
    const dbAll = () => openDB().then(db => new Promise((ok, no) => { const rq = db.transaction(STORE).objectStore(STORE).getAll(); rq.onsuccess = () => ok(rq.result); rq.onerror = () => no(rq.error); }));
    const dbDel = id => openDB().then(db => new Promise((ok, no) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(id); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }));

    function loadScript(src) { return new Promise((ok, no) => { if (document.querySelector(`script[data-rk="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.dataset.rk = src; s.onload = ok; s.onerror = () => no(new Error('Gagal memuat ' + src)); document.head.appendChild(s); }); }
    async function parseGLB(buf) {
        await loadScript('./vendor/GLTFLoader.js');
        return new Promise((ok, no) => new THREE.GLTFLoader().parse(buf, '', g => { g.scene.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.attributes.normal) o.geometry.computeVertexNormals(); }); ok(g.scene); }, no));
    }
    function registerModel(rec, sceneObj) {
        const type = 'glb_' + rec.id;
        GLB.models[type] = { rec, scene: sceneObj };
        const spec = { name: rec.name, width: rec.w, depth: rec.d, height: rec.h, elevation: 0, color: '#94a3b8' };
        CONSTRUCTION_ITEMS[type] = spec; FURNITURE_CATALOG[type] = spec; RK.SPECS[type] = Object.assign({ cat: 'glb' }, spec);
        RK.addBuilder(type, (g, w, d, h) => {
            const m = GLB.models[type]; if (!m || !m.scene) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: '#64748b', wireframe: true })); b.position.y = h / 2; g.add(b); return; }
            const root = m.scene.clone(true), box = new THREE.Box3().setFromObject(root), sz = box.getSize(new THREE.Vector3());
            const holder = new THREE.Group(); holder.add(root);
            root.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
            holder.scale.set(w / (sz.x || 1), h / (sz.y || 1), d / (sz.z || 1));
            root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
            g.add(holder);
        });
    }
    function refreshGlbCat() {
        let cat = CONSTRUCTION_CATS.find(c => c.id === 'rk_glb');
        const list = Object.entries(GLB.models).map(([type, m]) => ({ name: m.rec.name, item: type, hint: `${m.rec.w.toFixed(2)} × ${m.rec.d.toFixed(2)} × ${m.rec.h.toFixed(2)} m (model Anda)` }));
        if (!list.length) { if (cat) CONSTRUCTION_CATS.splice(CONSTRUCTION_CATS.indexOf(cat), 1); }
        else if (cat) cat.variants = list; else CONSTRUCTION_CATS.push({ id: 'rk_glb', name: 'Model Saya (.glb)', icon: '📦', variants: list });
        renderConstructionPanel();
    }
    async function importGLBFile(file) {
        try {
            if (file.size > 25 * 1024 * 1024) { showToast('Berkas terlalu besar (maks. 25 MB). Pilih model yang lebih ringan.'); return; }
            const buf = await file.arrayBuffer(), sc = await parseGLB(buf.slice(0));
            const box = new THREE.Box3().setFromObject(sc), sz = box.getSize(new THREE.Vector3());
            if (!isFinite(sz.x) || sz.length() === 0) throw new Error('Model kosong');
            // Ukuran awal: tinggi 1 m untuk benda umum; skala diatur di dialog
            const m = U.modal('Atur model 3D');
            const nm = file.name.replace(/\.[^.]+$/, '').slice(0, 40), maxDim = Math.max(sz.x, sz.y, sz.z);
            const guessH = Math.max(5, Math.min(300, Math.round((sz.y / maxDim) * 100)));
            m.body.innerHTML = `<div class="rk-warn">Pakai hanya model yang <b>lisensinya bebas</b> (mis. CC0 dari Kenney.nl, Poly Pizza, Quaternius). Model disimpan di perangkat ini (tidak ikut berkas JSON).</div>
              <label class="rk-row"><span>Nama</span><input type="text" id="rk-g-n" value="${U.esc(nm)}" style="width:60%"></label>
              <label class="rk-row"><span>Tinggi (cm)</span><input type="number" id="rk-g-h" value="${guessH}" min="5" max="1500" style="width:90px"></label>
              <p class="rk-note">Lebar dan kedalaman mengikuti proporsi model. Ukuran bisa diubah lagi di panel properti.</p>`;
            m.footer.appendChild(U.btn('Batal', '', m.close));
            m.footer.appendChild(U.btn('Tambahkan', 'pri', async () => {
                const name = $('rk-g-n').value.trim() || nm, H = Math.max(0.05, (parseFloat($('rk-g-h').value) || guessH) / 100), k = H / (sz.y || 1);
                const rec = { id: Math.random().toString(36).slice(2, 10), name, w: sz.x * k, d: sz.z * k, h: H, buf };
                m.close();
                try { await dbPut(rec); } catch (_e) { showToast('Model tidak bisa disimpan permanen (penyimpanan penuh/diblokir), tetapi bisa dipakai sesi ini.'); }
                registerModel(rec, sc); refreshGlbCat(); addFurniture('glb_' + rec.id); showToast(`Model "${name}" ditambahkan`);
            }));
        } catch (e) { console.error(e); showToast('Gagal membaca model: ' + (e.message || e) + ' (gunakan berkas .glb)'); }
    }
    function pickGLB() {
        let inp = $('rk-glb-input');
        if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.glb,model/gltf-binary'; inp.id = 'rk-glb-input'; inp.className = 'hidden'; inp.style.display = 'none'; inp.onchange = () => { if (inp.files[0]) importGLBFile(inp.files[0]); inp.value = ''; }; document.body.appendChild(inp); }
        inp.click();
    }
    function manageGLB() {
        const m = U.modal('Model 3D Saya'); const list = Object.entries(GLB.models);
        if (!list.length) m.body.innerHTML = '<p class="rk-note">Belum ada model. Pilih "Impor model 3D (.glb)" dulu.</p>';
        list.forEach(([type, mm]) => {
            const r = document.createElement('div'); r.className = 'rk-row'; r.innerHTML = `<span>${U.esc(mm.rec.name)}</span>`;
            r.appendChild(U.btn('Hapus', 'warn', async () => { if (state.levels.some(l => l.furniture.some(f => f.type === type)) && !confirm('Model ini dipakai di denah. Tetap hapus dari pustaka?')) return; await dbDel(mm.rec.id); delete GLB.models[type]; delete CONSTRUCTION_ITEMS[type]; delete FURNITURE_CATALOG[type]; refreshGlbCat(); r.remove(); }));
            m.body.appendChild(r);
        });
        m.footer.appendChild(U.btn('Tutup', '', m.close));
    }
    async function loadSavedModels() {
        try {
            const recs = await dbAll(); if (!recs.length) return;
            for (const rec of recs) { try { registerModel(rec, await parseGLB(rec.buf.slice(0))); } catch (e) { console.warn('model gagal dimuat', rec.name, e); } }
            refreshGlbCat(); sync3DScene();
        } catch (_e) { /* IndexedDB tidak tersedia */ }
    }

    // =====================================================================================
    //  MENU "ALAT"
    // =====================================================================================
    function menuItems() {
        const T = window.RKTrace || {};
        return [
            ['Template rumah', 'Rumah tipe 36/45, 2 lantai, kos, ruko', () => RKPlan.openTemplates()],
            ['Ekspor PDF denah berskala', 'Gambar vektor + skala + luas ruangan', () => RKPlan.openPDF()],
            ['RAB & daftar bahan', 'Perkiraan volume & biaya (bisa diedit)', () => RKPlan.openRAB()],
            ['Denah acuan (gambar)', 'Tampilkan gambar denah lalu jiplak', () => T.open && T.open()],
            ['Ukur ruang dengan kamera (AR)', 'Eksperimental • Chrome Android', () => T.openAR && T.openAR()],
            ['Pilih banyak objek', multiMode ? 'AKTIF – ketuk untuk mematikan' : 'Ketuk objek satu per satu (atau tahan Shift)', () => { multiMode = !multiMode; showToast(multiMode ? 'Mode pilih banyak aktif: ketuk objek untuk menambah/menghapus pilihan' : 'Mode pilih banyak dimatikan'); }],
            ['Buka semua pintu & jendela', 'Tampilan 3D: semua terbuka', () => setAllOpenings('open')],
            ['Tutup semua pintu & jendela', 'Tampilan 3D: semua tertutup', () => setAllOpenings('closed')],
            ['Buka / tutup semua gorden', 'Balik posisi semua gorden & tirai', () => { const any = state.levels.some(l => l.furniture.some(f => /^rk_curtain/.test(f.type) && f.state === 'open')); setAllCurtains(any ? 'closed' : 'open'); }],
            ['Duplikat lantai aktif', 'Salin dinding, pintu & perabot ke lantai baru', duplicateLevel],
            ['Impor model 3D (.glb)', 'Bawa aset gratis (CC0) milik Anda', pickGLB],
            ['Kelola model 3D saya', 'Lihat / hapus model yang diimpor', manageGLB]
        ];
    }
    function buildMenu() {
        const anchor = document.getElementById('preset-select'); if (!anchor) return;
        const host = anchor.closest('div'); if (!host || $('rk-tools-btn')) return;
        const wrap = document.createElement('div'); wrap.className = 'rk-pop-wrap'; wrap.id = 'rk-tools-wrap'; wrap.style.cssText = 'position:relative';
        wrap.innerHTML = '<button type="button" id="rk-tools-btn" class="rk-chip" style="padding:7px 12px">🧰 Alat</button><div class="rk-menu hidden" id="rk-tools-menu"></div>';
        host.parentNode.insertBefore(wrap, host.nextSibling);
        const menu = wrap.querySelector('#rk-tools-menu');
        const fill = (el, closeFn) => { el.innerHTML = ''; menuItems().forEach(([t, s, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${U.esc(t)}<small>${U.esc(s)}</small>`; b.onclick = () => { closeFn(); fn(); }; el.appendChild(b); }); };
        $('rk-tools-btn').onclick = () => { fill(menu, () => menu.classList.add('hidden')); menu.classList.toggle('hidden'); };
        document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) menu.classList.add('hidden'); });
        // Menu layar kecil: tambahkan ke menu "lainnya"
        const more = $('menu-more');
        if (more && !$('rk-more-sep')) {
            const sep = document.createElement('div'); sep.id = 'rk-more-sep'; sep.style.cssText = 'border-top:1px solid #334155;margin:4px 0'; more.appendChild(sep);
            menuItems().forEach(([t, , fn], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-xs font-medium text-slate-100'; b.textContent = t; b.onclick = () => { toggleMoreMenu(false); menuItems()[i][2](); }; more.appendChild(b); });
        }
    }

    let tries = 0;
    const iv = setInterval(() => {
        tries++;
        if ($('canvas2d') && typeof renderer !== 'undefined' && renderer) {
            clearInterval(iv);
            wire(); hookRender(); buildInsp(); buildMenu(); loadSavedModels();
        } else if (tries > 150) clearInterval(iv);
    }, 100);
    window.RKTools = { sel, duplicateLevel, copyToLevel, GLB };
})();
