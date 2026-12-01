/* RuangKu - Cahaya & realisme 3D (gratis, semua dihitung di browser):
   matahari sesuai jam, langit & kabut, pantulan lingkungan, tone mapping film, bayangan lembut, bayangan kontak. */
(function () {
    'use strict';
    const KEY = 'rk.light.v1';
    const S = { on: true, hour: 14, quality: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'std' : 'high', grid: false, contact: true };
    try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_e) { /* abaikan */ }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_e) { /* abaikan */ } };

    let ground = null, envDay = null, envNight = null, contactTex = null, skyTexCache = {}, applying = false;
    const lerp = (a, b, t) => a + (b - a) * t;
    const mix = (c1, c2, t) => '#' + new THREE.Color(c1).lerp(new THREE.Color(c2), t).getHexString();

    // Warna langit menurut jam (atas, cakrawala, tanah) dan warna matahari
    function skyFor(hour, night) {
        if (night) return { top: '#050a18', hor: '#0e1a33', gnd: '#0b1220', sun: '#8aa4ff', sunI: 0.08, amb: 0.1, hemi: 0.1, alt: 0.3 };
        const h = Math.min(18, Math.max(6, hour)), t = (h - 6) / 12, alt = Math.sin(t * Math.PI);          // 0..1
        const warm = Math.pow(1 - alt, 2.2);                                                              // dekat pagi/sore
        return {
            top: mix('#4a90d9', '#33507f', warm * 0.8), hor: mix('#cfe6f7', '#f3a76b', warm), gnd: mix('#7d8b6a', '#5d584d', warm),
            sun: mix('#fff6e6', '#ffb26b', warm), sunI: 0.5 + 0.8 * Math.pow(alt, 0.7), amb: 0.12 + 0.2 * alt, hemi: 0.22 + 0.25 * alt, alt
        };
    }
    function gradTex(top, hor) {
        const k = top + hor; if (skyTexCache[k]) return skyTexCache[k];
        const c = document.createElement('canvas'); c.width = 4; c.height = 256;
        const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, top); gr.addColorStop(0.55, mix(top, hor, 0.65)); gr.addColorStop(1, hor);
        g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
        const t = new THREE.CanvasTexture(c); skyTexCache[k] = t; return t;
    }
    function envTexture(sk) { // peta lingkungan dari gradien langit -> pantulan lembut di semua benda
        const c = document.createElement('canvas'); c.width = 256; c.height = 128;
        const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0, sk.top); gr.addColorStop(0.5, sk.hor); gr.addColorStop(0.52, sk.gnd); gr.addColorStop(1, sk.gnd);
        g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
        g.fillStyle = sk.sun; g.globalAlpha = 0.9; g.beginPath(); g.arc(150, 34, 9, 0, 6.28); g.fill();
        const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; return t;
    }
    function ensureEnv() {
        if (envDay) return;
        const pm = new THREE.PMREMGenerator(renderer);
        envDay = pm.fromEquirectangular(envTexture({ top: '#6d9fd6', hor: '#dfe9ef', gnd: '#9a9a8a', sun: '#fff3d6' })).texture;
        envNight = pm.fromEquirectangular(envTexture({ top: '#040814', hor: '#0b1428', gnd: '#080c16', sun: '#0b1428' })).texture;
        pm.dispose();
    }
    function ensureGround() {
        if (ground) return;
        const geo = new THREE.CircleGeometry(70, 64); geo.rotateX(-Math.PI / 2);
        ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#8c9a7c', roughness: 1 }));
        ground.position.y = -0.03; ground.receiveShadow = true; ground.name = 'rkGround'; ground.userData.rk = true;
        scene.add(ground);
    }

    // Kotak pembatas bangunan (untuk menyesuaikan area bayangan matahari)
    function bounds() {
        const b = new THREE.Box3();
        if (roomGroup && roomGroup.children.length) b.setFromObject(roomGroup);
        if (b.isEmpty()) b.set(new THREE.Vector3(-4, 0, -4), new THREE.Vector3(4, 3, 4));
        return b;
    }

    function apply() {
        if (!renderer || !scene || !sceneLights || applying) return;
        applying = true;
        try {
            const L = sceneLights, night = !!state.nightMode, q = S.quality;
            const grid = scene.children.find(o => o.isGridHelper || o.type === 'GridHelper');
            if (!S.on) { // mode lama: tanpa tone mapping/lingkungan
                renderer.toneMapping = THREE.NoToneMapping; scene.environment = null;
                if (ground) ground.visible = false; if (grid) grid.visible = true;
                L.dir.position.set(7, 12, 8); L.dir.shadow.mapSize.set(2048, 2048);
                return;
            }
            ensureEnv(); ensureGround();
            const sk = skyFor(S.hour, night);
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = night ? 1.2 : 0.75;
            renderer.setPixelRatio(q === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : 1.5));
            scene.environment = night ? envNight : envDay;
            scene.background = gradTex(sk.top, sk.hor);
            scene.fog = new THREE.Fog(sk.hor, 22, 80);
            ground.visible = true; ground.material.color.set(sk.gnd);
            if (grid) grid.visible = S.grid;

            // Matahari: timur (pagi) -> barat (sore), tinggi mengikuti jam
            const t = (Math.min(18, Math.max(6, S.hour)) - 6) / 12, az = Math.PI * (0.15 + 0.7 * t), alt = Math.max(0.18, sk.alt) * 1.15;
            const bb = bounds(), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
            const R = Math.max(10, Math.max(sz.x, sz.z) * 1.4), dist = R * 1.6;
            const dir = new THREE.Vector3(Math.cos(az) * Math.cos(alt), Math.sin(alt) * 1.25, Math.sin(az) * Math.cos(alt) * -1).normalize();
            L.dir.position.copy(c).addScaledVector(dir, dist);
            L.dir.target.position.copy(c); L.dir.target.updateMatrixWorld(); if (!L.dir.target.parent) scene.add(L.dir.target);
            L.dir.color.set(sk.sun);
            L.dir.intensity = night ? 0.0 : sk.sunI * 0.95;
            L.dir.castShadow = !night && q !== 'low';
            const ext = Math.max(sz.x, sz.z) * 0.75 + 4;
            const sc = L.dir.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = dist * 2.4; sc.updateProjectionMatrix();
            const ms = q === 'high' ? 4096 : q === 'std' ? 2048 : 1024;
            if (L.dir.shadow.mapSize.x !== ms) { L.dir.shadow.mapSize.set(ms, ms); if (L.dir.shadow.map) { L.dir.shadow.map.dispose(); L.dir.shadow.map = null; } }
            L.dir.shadow.bias = -0.0004; L.dir.shadow.normalBias = 0.03;
            L.hemi.color.set(sk.top); L.hemi.groundColor.set(sk.gnd); L.hemi.intensity = night ? 0.05 : sk.hemi * 0.4;
            L.ambient.intensity = night ? 0.04 : sk.amb * 0.1;
        } finally { applying = false; }
    }

    // Bayangan kontak lembut di bawah furnitur (kesan "menempel" ke lantai)
    function addContactShadows() {
        if (!S.on || !S.contact || S.quality === 'low' || !roomGroup) return;
        if (!contactTex) {
            const c = document.createElement('canvas'); c.width = c.height = 128;
            const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
            gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
            contactTex = new THREE.CanvasTexture(c);
        }
        const SKIP = /^(roof_|skyl_|stairs_|fence_|part_|gdn_lawn|gdn_path|gdn_paving|rug|rk_painting|rk_mirror|rk_clock|rk_curtain|elec_|lamp_)/;
        const box = new THREE.Box3();
        roomGroup.traverse(o => {
            const p = o.userData && o.userData.pick;
            if (!p || p.category !== 'furniture' || o.userData.rkContact || !o.isGroup) return;
            const it = (typeof state !== 'undefined') && null; // jenis tidak diketahui di sini -> pakai ukuran saja
            if (o.position.y - 0 > 6) return;
            const saveRot = o.rotation.y, saveSX = o.scale.x;
            o.rotation.y = 0; o.scale.x = 1; o.updateMatrixWorld(true);
            box.setFromObject(o);
            const sx = box.max.x - box.min.x, sz = box.max.z - box.min.z, cx = (box.max.x + box.min.x) / 2 - o.position.x, cz = (box.max.z + box.min.z) / 2 - o.position.z;
            o.rotation.y = saveRot; o.scale.x = saveSX; o.updateMatrixWorld(true);
            if (!(sx > 0.1 && sz > 0.1) || sx > 12 || sz > 12) return;
            const m = new THREE.Mesh(new THREE.PlaneGeometry(sx * 1.35 + 0.1, sz * 1.35 + 0.1), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
            m.raycast = () => {}; m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.006, cz); m.renderOrder = -1; m.userData.rkContact = true;
            o.userData.rkContact = true; o.add(m);
        });
    }

    // Pasang ke fungsi aplikasi: setiap adegan dibangun ulang / mode malam berubah -> terapkan cahaya
    function hook() {
        const origSync = window.sync3DScene, origNight = window.setNightMode;
        window.sync3DScene = function () { const r = origSync.apply(this, arguments); try { addContactShadows(); apply(); } catch (e) { console.warn('rk-light', e); } return r; };
        window.setNightMode = function () { const r = origNight.apply(this, arguments); try { apply(); } catch (e) { console.warn('rk-light', e); } return r; };
    }

    // ---------- Panel kontrol ----------
    function buildUI() {
        const anchor = document.getElementById('btn-night'); if (!anchor) return;
        const wrap = document.createElement('div'); wrap.className = 'rk-pop-wrap';
        wrap.innerHTML = `<button type="button" class="rk-chip" id="rk-light-btn" title="Cahaya, matahari & realisme"><span>☀ Cahaya</span></button>
            <div class="rk-pop hidden" id="rk-light-pop">
              <label class="rk-row"><span>Mode realistis</span><input type="checkbox" id="rk-l-on"></label>
              <div class="rk-sl"><div class="rk-row"><span>Jam matahari</span><b id="rk-l-hv">14:00</b></div><input type="range" id="rk-l-hour" min="6" max="18" step="0.25"></div>
              <label class="rk-row"><span>Kualitas</span>
                <select id="rk-l-q"><option value="high">Tinggi</option><option value="std">Standar</option><option value="low">Hemat baterai</option></select></label>
              <label class="rk-row"><span>Tampilkan grid</span><input type="checkbox" id="rk-l-grid"></label>
              <label class="rk-row"><span>Bayangan kontak</span><input type="checkbox" id="rk-l-contact"></label>
              <p class="rk-note">Mode malam (tombol Malam) mematikan matahari dan menyalakan lampu.</p>
            </div>`;
        anchor.parentNode.insertBefore(wrap, anchor);
        const bar = anchor.parentNode; bar.style.flexWrap = 'wrap'; bar.style.justifyContent = 'flex-end'; if (window.innerWidth < 768) bar.style.left = '12px';
        const $ = id => document.getElementById(id), fmt = h => { const m = Math.round((h % 1) * 60); return `${String(Math.floor(h)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
        const sync = () => { $('rk-l-on').checked = S.on; $('rk-l-hour').value = S.hour; $('rk-l-hv').textContent = fmt(S.hour); $('rk-l-q').value = S.quality; $('rk-l-grid').checked = S.grid; $('rk-l-contact').checked = S.contact; };
        sync();
        $('rk-light-btn').onclick = () => $('rk-light-pop').classList.toggle('hidden');
        document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) $('rk-light-pop').classList.add('hidden'); });
        const change = (fn, rebuild) => () => { fn(); save(); $('rk-l-hv').textContent = fmt(S.hour); if (rebuild) sync3DScene(); else apply(); };
        $('rk-l-on').onchange = change(() => { S.on = $('rk-l-on').checked; }, true);
        $('rk-l-hour').oninput = change(() => { S.hour = parseFloat($('rk-l-hour').value); });
        $('rk-l-q').onchange = change(() => { S.quality = $('rk-l-q').value; }, true);
        $('rk-l-grid').onchange = change(() => { S.grid = $('rk-l-grid').checked; });
        $('rk-l-contact').onchange = change(() => { S.contact = $('rk-l-contact').checked; }, true);
        if (window.RKUI && RKUI.chipCss) RKUI.chipCss();
    }

    let tries = 0;
    const wait = setInterval(() => {
        tries++;
        if (typeof renderer !== 'undefined' && renderer && typeof sceneLights !== 'undefined' && sceneLights && typeof roomGroup !== 'undefined' && roomGroup) {
            clearInterval(wait);
            hook(); buildUI(); sync3DScene();
        } else if (tries > 150) clearInterval(wait);
    }, 100);
    window.RKLight = { S, apply, save };
})();
