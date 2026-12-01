/* RuangKu - Denah acuan dari gambar untuk dijiplak (No.9) dan ukur ruang dengan kamera AR (No.15, eksperimental). */
(function () {
    'use strict';
    const U = window.RKUI;
    const $ = id => document.getElementById(id);

    // =====================================================================================
    //  NO.9  DENAH ACUAN (GAMBAR DI BAWAH DINDING)
    // =====================================================================================
    const UL = { img: null, src: null, x: 0, y: 0, wM: 10, rot: 0, op: 0.5, visible: true, mode: null, cal: [] };
    let bar = null, drag = null;

    window.rkDrawUnderlay = function (g) {
        if (!UL.img || !UL.visible) return;
        const c = worldToScreen(UL.x, UL.y), s = view2D.scale, w = UL.wM * s, h = w * UL.img.height / UL.img.width;
        g.save(); g.globalAlpha = UL.op; g.translate(c.x, c.y); g.rotate(UL.rot * Math.PI / 180);
        g.drawImage(UL.img, -w / 2, -h / 2, w, h);
        if (UL.mode) { g.globalAlpha = 1; g.strokeStyle = '#f59e0b'; g.setLineDash([6, 4]); g.lineWidth = 2; g.strokeRect(-w / 2, -h / 2, w, h); }
        g.restore();
        if (UL.mode === 'cal') {
            g.save(); g.fillStyle = '#f59e0b'; g.strokeStyle = '#f59e0b'; g.lineWidth = 2;
            UL.cal.forEach(p => { const q = worldToScreen(p.x, p.y); g.beginPath(); g.arc(q.x, q.y, 6, 0, 6.28); g.fill(); });
            if (UL.cal.length === 2) { const a = worldToScreen(UL.cal[0].x, UL.cal[0].y), b = worldToScreen(UL.cal[1].x, UL.cal[1].y); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
            g.restore();
        }
    };

    function toImage(file) { // perkecil agar ringan & muat di penyimpanan
        return new Promise((ok, no) => {
            const fr = new FileReader();
            fr.onload = () => {
                const im = new Image();
                im.onload = () => {
                    const k = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
                    cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
                    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
                    ok(cv.toDataURL('image/jpeg', 0.72));
                };
                im.onerror = () => no(new Error('Gambar tidak bisa dibaca')); im.src = fr.result;
            };
            fr.onerror = () => no(fr.error); fr.readAsDataURL(file);
        });
    }
    function setImage(src, keep) {
        return new Promise(ok => {
            const im = new Image(); im.onload = () => {
                UL.img = im; UL.src = src;
                if (!keep) { const c = screenToWorld($('canvas2d').width / 2, $('canvas2d').height / 2); UL.x = c.x; UL.y = c.y; UL.wM = 12; UL.rot = 0; UL.op = 0.5; UL.visible = true; }
                render2D(); ok();
            }; im.src = src;
        });
    }
    function pick() {
        let inp = $('rk-ul-input');
        if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp'; inp.id = 'rk-ul-input'; inp.style.display = 'none'; document.body.appendChild(inp); inp.onchange = async () => { const f = inp.files[0]; inp.value = ''; if (!f) return; try { await setImage(await toImage(f)); scheduleAutosave(); showBar(); showToast('Gambar acuan dipasang. Atur skala dengan "Atur skala (2 titik)" agar ukurannya benar.'); } catch (e) { showToast('Gagal membuka gambar: ' + e.message); } }; }
        inp.click();
    }
    function showBar() {
        if (!UL.img) { if (bar) bar.style.display = 'none'; return; }
        if (!bar) { bar = document.createElement('div'); bar.className = 'rk-bar'; bar.id = 'rk-ulbar'; $('pane-2d').appendChild(bar); }
        bar.style.display = 'flex'; bar.innerHTML = '';
        const mk = (label, fn, cls) => { const b = U.btn(label, cls, fn); b.style.padding = '5px 10px'; bar.appendChild(b); return b; };
        const t = document.createElement('b'); t.textContent = 'Gambar acuan'; bar.appendChild(t);
        const hint = document.createElement('span'); hint.className = 'rk-hint'; bar.appendChild(hint);
        const setHint = () => { hint.textContent = UL.mode === 'move' ? 'Seret untuk menggeser gambar' : UL.mode === 'cal' ? (UL.cal.length === 0 ? 'Klik titik pertama pada gambar' : UL.cal.length === 1 ? 'Klik titik kedua' : '') : ''; };
        mk(UL.mode === 'move' ? 'Selesai geser' : 'Geser gambar', () => { UL.mode = UL.mode === 'move' ? null : 'move'; UL.cal = []; showBar(); render2D(); });
        mk('Atur skala (2 titik)', () => { UL.mode = 'cal'; UL.cal = []; showBar(); render2D(); });
        const op = document.createElement('input'); op.type = 'range'; op.min = 10; op.max = 100; op.value = Math.round(UL.op * 100); op.style.width = '90px'; op.title = 'Transparansi'; op.oninput = () => { UL.op = op.value / 100; render2D(); }; op.onchange = () => scheduleAutosave(); bar.appendChild(op);
        const rot = document.createElement('input'); rot.type = 'range'; rot.min = -180; rot.max = 180; rot.value = UL.rot; rot.style.width = '90px'; rot.title = 'Putar'; rot.oninput = () => { UL.rot = parseFloat(rot.value); render2D(); }; rot.onchange = () => scheduleAutosave(); bar.appendChild(rot);
        mk(UL.visible ? 'Sembunyikan' : 'Tampilkan', () => { UL.visible = !UL.visible; showBar(); render2D(); scheduleAutosave(); });
        mk('Hapus', () => { UL.img = null; UL.src = null; UL.mode = null; showBar(); render2D(); scheduleAutosave(); }, 'warn');
        setHint();
    }
    function askDistance(a, b) {
        const meas = Math.hypot(a.x - b.x, a.y - b.y), m = U.modal('Jarak sebenarnya');
        m.body.innerHTML = `<p class="rk-note" style="margin:0 0 10px">Dua titik tadi saat ini terbaca <b>${meas.toFixed(2)} m</b>. Berapa jarak sebenarnya antara kedua titik itu?</p><label class="rk-row"><span>Jarak sebenarnya (m)</span><input type="number" id="rk-cal-d" step="0.01" min="0.1" value="${meas.toFixed(2)}" style="width:100px"></label>`;
        m.footer.appendChild(U.btn('Batal', '', () => { UL.cal = []; m.close(); render2D(); }));
        m.footer.appendChild(U.btn('Terapkan', 'pri', () => {
            const real = parseFloat($('rk-cal-d').value); if (!(real > 0.05)) return; const f = real / meas;
            UL.wM *= f; UL.x = a.x + (UL.x - a.x) * f; UL.y = a.y + (UL.y - a.y) * f; UL.cal = []; UL.mode = null;
            m.close(); showBar(); render2D(); scheduleAutosave(); showToast('Skala gambar diperbarui');
        }));
    }
    function wire() {
        const cv = $('canvas2d');
        window.addEventListener('mousedown', e => {
            if (e.target !== cv || !UL.img || !UL.mode || e.button !== 0) return;
            const p = getPointerPos(e), w = screenToWorld(p.x, p.y); e.stopImmediatePropagation(); e.preventDefault();
            if (UL.mode === 'move') drag = { sx: w.x, sy: w.y, ox: UL.x, oy: UL.y };
            else if (UL.mode === 'cal') { UL.cal.push({ x: w.x, y: w.y }); showBar(); render2D(); if (UL.cal.length === 2) askDistance(UL.cal[0], UL.cal[1]); }
        }, true);
        window.addEventListener('mousemove', e => { if (!drag) return; const p = getPointerPos(e), w = screenToWorld(p.x, p.y); UL.x = drag.ox + (w.x - drag.sx); UL.y = drag.oy + (w.y - drag.sy); render2D(); });
        window.addEventListener('mouseup', () => { if (drag) { drag = null; scheduleAutosave(); } });
        // sentuh
        cv.addEventListener('touchstart', e => { if (!UL.img || !UL.mode || e.touches.length !== 1) return; const p = getPointerPos(e), w = screenToWorld(p.x, p.y); e.stopImmediatePropagation(); e.preventDefault(); if (UL.mode === 'move') drag = { sx: w.x, sy: w.y, ox: UL.x, oy: UL.y }; else { UL.cal.push({ x: w.x, y: w.y }); showBar(); render2D(); if (UL.cal.length === 2) askDistance(UL.cal[0], UL.cal[1]); } }, true);
        cv.addEventListener('touchmove', e => { if (!drag) return; const p = getPointerPos(e), w = screenToWorld(p.x, p.y); UL.x = drag.ox + (w.x - drag.sx); UL.y = drag.oy + (w.y - drag.sy); render2D(); e.stopImmediatePropagation(); e.preventDefault(); }, true);
        cv.addEventListener('touchend', () => { if (drag) { drag = null; scheduleAutosave(); } }, true);
        // simpan / muat bersama proyek
        const bp = window.buildPayload;
        window.buildPayload = function () { const p = bp.apply(this, arguments); if (UL.img && UL.src) p.underlay = { src: UL.src, x: UL.x, y: UL.y, wM: UL.wM, rot: UL.rot, op: UL.op, visible: UL.visible }; return p; };
        const ap = window.applyPayload;
        window.applyPayload = function (data) {
            const r = ap.apply(this, arguments);
            const u = data && data.underlay;
            if (u && typeof u.src === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(u.src) && u.src.length < 6e6) {
                const n = v => (typeof v === 'number' && isFinite(v) ? v : 0);
                Object.assign(UL, { x: n(u.x), y: n(u.y), wM: Math.max(0.5, Math.min(300, n(u.wM) || 10)), rot: n(u.rot), op: Math.max(0.1, Math.min(1, n(u.op) || 0.5)), visible: u.visible !== false, mode: null, cal: [] });
                setImage(u.src, true).then(showBar);
            } else { UL.img = null; UL.src = null; showBar(); render2D(); }
            return r;
        };
    }
    // Pulihkan dari simpanan otomatis saat aplikasi terbuka (applyPayload dipanggil lebih awal oleh aplikasi)
    function restoreFromAutosave() {
        try { const raw = localStorage.getItem(AUTOSAVE_KEY); if (!raw) return; const d = JSON.parse(raw); if (d && d.underlay) { const u = d.underlay; if (typeof u.src === 'string' && /^data:image\//.test(u.src)) { Object.assign(UL, { x: +u.x || 0, y: +u.y || 0, wM: +u.wM || 10, rot: +u.rot || 0, op: +u.op || 0.5, visible: u.visible !== false }); setImage(u.src, true).then(showBar); } } } catch (_e) { /* abaikan */ }
    }
    function open() {
        if (UL.img) { showBar(); showToast('Gambar acuan sudah dipasang. Gunakan bar di bawah denah, atau pasang gambar baru.'); }
        const m = U.modal('Denah Acuan (jiplak dari gambar)');
        m.body.innerHTML = `<p style="margin:0 0 8px">Punya <b>foto denah, sketsa, atau gambar dari developer</b>? Pasang di bawah denah, atur skala, lalu gambar dinding menempel di atasnya.</p>
          <ol style="margin:0 0 6px 18px;padding:0;line-height:1.6;color:#cbd5e1"><li>Pilih gambar (PNG / JPG / WebP).</li><li>Tekan <b>Atur skala (2 titik)</b>, klik dua titik yang jaraknya Anda tahu (mis. lebar pintu atau panjang dinding), lalu isi jarak sebenarnya.</li><li>Gunakan <b>Gambar Dinding</b> dan telusuri garis pada gambar.</li><li>Selesai? Tekan <b>Hapus</b> pada bar gambar acuan.</li></ol>
          <p class="rk-note">Gambar hanya dipakai sebagai acuan, tidak muncul di 3D. Tersimpan bersama proyek (dikecilkan otomatis). Pengenalan denah otomatis oleh AI tidak tersedia di versi gratis.</p>`;
        m.footer.appendChild(U.btn('Batal', '', m.close));
        m.footer.appendChild(U.btn('Pilih gambar…', 'pri', () => { m.close(); pick(); }));
    }

    // =====================================================================================
    //  NO.15  UKUR RUANG (AR) + RUANG DARI UKURAN
    // =====================================================================================
    function makeRoomFromPoints(pts, tidy) {
        if (pts.length < 3) return false;
        let P = pts.map(p => ({ x: p.x, y: p.y }));
        if (tidy) { // putar agar sisi pertama sejajar sumbu x, lalu satukan koordinat yang nyaris sama
            const a = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x), c = Math.cos(-a), s = Math.sin(-a);
            P = P.map(p => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
            const snap = key => { const v = P.map(p => p[key]).sort((u, w) => u - w), groups = []; v.forEach(x => { const g = groups.find(q => Math.abs(q.m - x) < 0.14); if (g) { g.sum += x; g.n++; g.m = g.sum / g.n; } else groups.push({ sum: x, n: 1, m: x }); }); P.forEach(p => { const g = groups.find(q => Math.abs(q.m - p[key]) < 0.14); p[key] = g.m; }); };
            snap('x'); snap('y');
        }
        const cx = P.reduce((s, p) => s + p.x, 0) / P.length, cy = P.reduce((s, p) => s + p.y, 0) / P.length;
        const vc = screenToWorld($('canvas2d').width / 2, $('canvas2d').height / 2);
        P = P.map(p => ({ x: Math.round((p.x - cx + vc.x) * 20) / 20, y: Math.round((p.y - cy + vc.y) * 20) / 20 }));
        pushHistory();
        for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.hypot(a.x - b.x, a.y - b.y) < 0.2) continue; state.walls.push({ id: uid(), x1: a.x, y1: a.y, x2: b.x, y2: b.y }); }
        render2D(); sync3DScene(); return true;
    }
    function manualRoom() {
        const m = U.modal('Ruang dari ukuran');
        m.body.innerHTML = `<p class="rk-note" style="margin:0 0 10px">Ukur ruangan dengan meteran, lalu isi di sini. Dinding dibuat di tengah layar, dan bisa digeser setelahnya.</p>
          <label class="rk-row"><span>Panjang (m)</span><input type="number" id="rk-mr-w" value="4" min="1" max="40" step="0.05" style="width:90px"></label>
          <label class="rk-row"><span>Lebar (m)</span><input type="number" id="rk-mr-d" value="3" min="1" max="40" step="0.05" style="width:90px"></label>
          <label class="rk-row"><span>Bentuk</span><select id="rk-mr-s"><option value="r">Persegi panjang</option><option value="l">Bentuk L (sudut dipotong)</option></select></label>`;
        m.footer.appendChild(U.btn('Batal', '', m.close));
        m.footer.appendChild(U.btn('Buat ruangan', 'pri', () => {
            const W = parseFloat($('rk-mr-w').value) || 4, D = parseFloat($('rk-mr-d').value) || 3, shape = $('rk-mr-s').value; m.close();
            const pts = shape === 'l' ? [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: D / 2 }, { x: W / 2, y: D / 2 }, { x: W / 2, y: D }, { x: 0, y: D }] : [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: D }, { x: 0, y: D }];
            if (makeRoomFromPoints(pts, false)) showToast(`Ruangan ${W} × ${D} m dibuat`);
        }));
    }
    async function openAR() {
        let ok = false; try { ok = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')); } catch (_e) { ok = false; }
        const m = U.modal('Ukur ruang dengan kamera (AR)');
        m.body.innerHTML = ok
            ? `<div class="rk-warn"><b>Eksperimental.</b> Fitur ini memakai AR bawaan Chrome (ARCore) dan belum diuji di semua perangkat. Hasil ukur bisa meleset beberapa cm; selalu periksa ulang dengan meteran.</div>
               <p>Cara: arahkan kamera ke lantai sampai lingkaran muncul, lalu tekan <b>Tambah titik</b> di <b>tiap sudut ruangan</b> berurutan (searah jarum jam). Tekan <b>Selesai</b> untuk membuat dinding.</p>`
            : `<div class="rk-warn">Perangkat atau browser ini <b>belum mendukung AR</b>. Fitur ukur AR hanya jalan di <b>Chrome pada Android yang punya ARCore</b> (bukan di iPhone, komputer, atau aplikasi APK). Sebagai gantinya, gunakan <b>Ruang dari ukuran</b> di bawah: ukur dengan meteran, lalu isi panjang dan lebarnya.</div>`;
        m.footer.appendChild(U.btn('Ruang dari ukuran…', '', () => { m.close(); manualRoom(); }));
        if (ok) m.footer.appendChild(U.btn('Mulai AR', 'pri', () => { m.close(); startAR(); }));
        m.footer.appendChild(U.btn('Tutup', '', m.close));
    }
    async function startAR() {
        const pts = [];
        const ui = document.createElement('div'); ui.id = 'rk-ar-ui'; ui.style.cssText = 'position:fixed;inset:0;pointer-events:none;font:13px sans-serif;color:#fff';
        ui.innerHTML = `<div id="rk-ar-info" style="position:absolute;top:12px;left:12px;right:12px;padding:8px 12px;border-radius:12px;background:rgba(15,23,42,.8)">Arahkan kamera ke lantai…</div>
          <div style="position:absolute;bottom:18px;left:0;right:0;display:flex;gap:8px;justify-content:center;pointer-events:auto;flex-wrap:wrap;padding:0 10px">
            <button id="rk-ar-add" style="padding:12px 16px;border-radius:12px;background:#0891b2;color:#fff;border:0;font-weight:700">Tambah titik</button>
            <button id="rk-ar-undo" style="padding:12px 14px;border-radius:12px;background:#334155;color:#fff;border:0">Urungkan</button>
            <button id="rk-ar-done" style="padding:12px 14px;border-radius:12px;background:#16a34a;color:#fff;border:0;font-weight:700">Selesai</button>
            <button id="rk-ar-x" style="padding:12px 14px;border-radius:12px;background:#9f1239;color:#fff;border:0">Batal</button></div>`;
        document.body.appendChild(ui);
        let session = null, finishing = false;
        try {
            const arR = new THREE.WebGLRenderer({ antialias: true, alpha: true }); arR.xr.enabled = true; arR.setPixelRatio(window.devicePixelRatio || 1);
            const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); sc.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1));
            const ret = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x22d3ee })); ret.matrixAutoUpdate = false; ret.visible = false; sc.add(ret);
            const marks = new THREE.Group(); sc.add(marks); let line = null;
            session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: ui } });
            arR.xr.setReferenceSpaceType('local'); await arR.xr.setSession(session);
            const viewer = await session.requestReferenceSpace('viewer'), src = await session.requestHitTestSource({ space: viewer });
            const pos = new THREE.Vector3(), cur = new THREE.Vector3();
            const info = ui.querySelector('#rk-ar-info');
            const redraw = () => {
                marks.clear(); pts.forEach(p => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.03), new THREE.MeshBasicMaterial({ color: 0xf59e0b })); s.position.set(p.x, p.h, p.y); marks.add(s); });
                if (line) { sc.remove(line); line = null; }
                if (pts.length > 1) { const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p.x, p.h + 0.01, p.y)).concat([new THREE.Vector3(pts[0].x, pts[0].h + 0.01, pts[0].y)])); line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf59e0b })); sc.add(line); }
                const last = pts.length > 1 ? Math.hypot(pts[pts.length - 1].x - pts[pts.length - 2].x, pts[pts.length - 1].y - pts[pts.length - 2].y) : 0;
                info.textContent = `${pts.length} titik` + (last ? ` • sisi terakhir ${last.toFixed(2)} m` : ' • tambah titik di sudut ruangan');
            };
            const end = () => { if (finishing) return; finishing = true; try { arR.setAnimationLoop(null); session.end(); } catch (_e) { /* abaikan */ } ui.remove(); };
            ui.querySelector('#rk-ar-add').onclick = () => { if (ret.visible) { pos.setFromMatrixPosition(ret.matrix); pts.push({ x: pos.x, y: pos.z, h: pos.y }); redraw(); } else info.textContent = 'Lantai belum terdeteksi — gerakkan ponsel perlahan'; };
            ui.querySelector('#rk-ar-undo').onclick = () => { pts.pop(); redraw(); };
            ui.querySelector('#rk-ar-x').onclick = end;
            ui.querySelector('#rk-ar-done').onclick = () => { const P = pts.map(p => ({ x: p.x, y: p.y })); end(); setTimeout(() => { if (P.length >= 3 && makeRoomFromPoints(P, true)) showToast(`Ruangan dari ${P.length} titik dibuat. Periksa ukurannya dengan meteran.`); else showToast('Butuh minimal 3 titik sudut.'); }, 400); };
            session.addEventListener('end', () => { ui.remove(); });
            arR.setAnimationLoop((_t, frame) => {
                if (frame) { const rs = arR.xr.getReferenceSpace(), hits = frame.getHitTestResults(src); if (hits.length) { const p = hits[0].getPose(rs); ret.visible = true; ret.matrix.fromArray(p.transform.matrix); void cur; } else ret.visible = false; }
                arR.render(sc, cam);
            });
        } catch (e) { console.error(e); ui.remove(); try { session && session.end(); } catch (_e) { /* abaikan */ } showToast('AR gagal dimulai: ' + (e && e.message ? e.message : e)); }
    }

    window.RKTrace = { open, openAR, manualRoom, UL, makeRoomFromPoints };
    let tries = 0;
    const iv = setInterval(() => { tries++; if ($('canvas2d') && $('pane-2d') && typeof view2D !== 'undefined') { clearInterval(iv); wire(); restoreFromAutosave(); } else if (tries > 150) clearInterval(iv); }, 100);
})();
