        /**
         * ============================================================================
         * DENAH3D STUDIO - ENGINE 2D CAD & 3D REAL-TIME VISUALIZER
         * ============================================================================
         */

        const state = {
            nightMode: false, // mode malam: lampu menyala
            viewMode: 'split', // '2d', '3d', 'split'
            activeTool: 'select', // 'select', 'wall', 'door', 'window'
            wallColor: '#f8fafc',
            floorType: 'wood', // 'wood', 'tile', 'concrete'
            // Data per lantai disimpan di state.levels[]; state.walls / openings / furniture / roomMeta /
            // wallHeight / wallThickness adalah akses ke lantai AKTIF (lihat Object.defineProperties di bawah)
            levels: [],
            activeLevel: 0,
            pendingOpeningAsset: null, // id aset SVG pintu/jendela yang dipakai saat memasang bukaan baru
            pendingOpeningStyle: null, // model pintu/jendela dari katalog Konstruksi (single, double, sliding, ...)
            selectedItem: null, // { category: 'wall'|'opening'|'furniture'|'room', id }
            drawingWallStart: null,
            wallShape: 'straight', // bentuk dinding yang digambar: straight | arc | circle | round
            cornerRadius: 1.0,     // jari-jari sudut untuk "persegi membulat" (m)
            shapePts: null,        // titik klik untuk bentuk lengkung yang sedang digambar
            mouseWorldPos: { x: 0, y: 0 },
            snapPoint: null
        };

        // Aset konstruksi (atap & pagar) memakai mekanisme furnitur: bisa digeser, diputar, dicermin, diubah ukuran
        const CONSTRUCTION_ITEMS = {
            roof_gable:   { name: 'Atap Pelana',        width: 6, depth: 5, height: 1.8, elevation: 0, color: '#9a3412' },
            roof_hip:     { name: 'Atap Perisai',       width: 6, depth: 5, height: 1.6, elevation: 0, color: '#7c2d12' },
            roof_shed:    { name: 'Atap Miring (Shed)', width: 6, depth: 4, height: 1.2, elevation: 0, color: '#475569' },
            roof_pyramid: { name: 'Atap Limas',         width: 5, depth: 5, height: 2.0, elevation: 0, color: '#b45309' },
            roof_asym:    { name: 'Atap Pelana Asimetris', width: 6, depth: 5, height: 1.9, elevation: 0, color: '#334155' },
            roof_L:       { name: 'Atap Pelana L',      width: 7, depth: 6, height: 2.0, elevation: 0, color: '#9a3412' },
            roof_gambrel: { name: 'Atap Mansard',       width: 6, depth: 5, height: 2.3, elevation: 0, color: '#475569' },
            roof_barrel:  { name: 'Atap Lengkung',      width: 6, depth: 5, height: 1.6, elevation: 0, color: '#6b7280' },
            roof_flat:    { name: 'Atap Datar + Parapet', width: 6, depth: 5, height: 0.4, elevation: 0, color: '#9ca3af' },
            roof_gableend:{ name: 'Dinding Pelana (segitiga)', width: 5, depth: 0.2, height: 1.8, elevation: 0, color: '#c9b79c' },
            roof_truss:   { name: 'Rangka Atap (Kuda-kuda)', width: 6, depth: 5, height: 1.8, elevation: 0, color: '#7c4a2d' },
            skyl_pyramid: { name: 'Kaca Atap Piramida', width: 1.4, depth: 1.4, height: 0.9, elevation: 0, color: '#111827' },
            skyl_lean:    { name: 'Kaca Atap Miring',   width: 1.6, depth: 1.2, height: 0.5, elevation: 0, color: '#111827' },
            skyl_barrel:  { name: 'Kaca Atap Lengkung', width: 1.8, depth: 1.2, height: 0.5, elevation: 0, color: '#111827' },
            skyl_flat:    { name: 'Kaca Atap Datar',    width: 1.6, depth: 1.2, height: 0.2, elevation: 0, color: '#111827' },
            stairs_straight: { name: 'Tangga Lurus',       width: 1.0, depth: 4.6, height: 3.0, elevation: 0, color: '#b08968' },
            stairs_floating: { name: 'Tangga Melayang',    width: 1.0, depth: 4.2, height: 3.0, elevation: 0, color: '#d4a373' },
            stairs_L:        { name: 'Tangga L (Bordes)',  width: 2.6, depth: 3.4, height: 3.0, elevation: 0, color: '#b08968' },
            stairs_U:        { name: 'Tangga U (Setengah Putar)', width: 2.3, depth: 3.3, height: 3.0, elevation: 0, color: '#b08968' },
            stairs_spiral:   { name: 'Tangga Spiral',      width: 1.8, depth: 1.8, height: 3.0, elevation: 0, color: '#c08552' },
            stairs_ladder:   { name: 'Tangga Besi (Ladder)', width: 0.6, depth: 1.0, height: 3.0, elevation: 0, color: '#1f2937' },
            part_glass:   { name: 'Partisi Kaca Berbingkai', width: 2.0, depth: 0.06, height: 2.2, elevation: 0, color: '#1f2937' },
            part_shoji:   { name: 'Partisi Shoji (Kisi Kayu)', width: 2.0, depth: 0.05, height: 2.0, elevation: 0, color: '#8b5a2b' },
            part_slat_h:  { name: 'Partisi Bilah Horizontal', width: 2.0, depth: 0.08, height: 2.0, elevation: 0, color: '#7c4a2d' },
            part_slat_v:  { name: 'Partisi Bilah Vertikal', width: 1.6, depth: 0.08, height: 1.9, elevation: 0, color: '#5b3a29' },
            part_louver:  { name: 'Partisi Louver',     width: 1.2, depth: 0.06, height: 2.0, elevation: 0, color: '#e0b86a' },
            part_fold:    { name: 'Partisi Lipat (Folding Screen)', width: 2.4, depth: 0.5, height: 1.8, elevation: 0, color: '#8b5a2b' },
            part_panel:   { name: 'Partisi Panel Polos', width: 1.2, depth: 0.04, height: 2.0, elevation: 0, color: '#d1d5db' },
            // --- Kamar mandi (san_) ---
            san_toilet:        { name: 'Toilet Duduk',            width: 0.40, depth: 0.70, height: 0.80, elevation: 0, color: '#f8fafc' },
            san_toilet_wall:   { name: 'Toilet Gantung',          width: 0.38, depth: 0.55, height: 0.36, elevation: 0.2, color: '#f8fafc' },
            san_bidet:         { name: 'Bidet',                   width: 0.38, depth: 0.58, height: 0.40, elevation: 0, color: '#f8fafc' },
            san_urinal:        { name: 'Urinoir',                 width: 0.36, depth: 0.36, height: 0.70, elevation: 0.55, color: '#f1f5f9' },
            san_basin_pedestal:{ name: 'Wastafel Pedestal',       width: 0.55, depth: 0.45, height: 0.85, elevation: 0, color: '#f8fafc' },
            san_basin_vanity:  { name: 'Wastafel + Kabinet',      width: 0.90, depth: 0.50, height: 0.85, elevation: 0, color: '#3f5f4f' },
            san_basin_wall:    { name: 'Wastafel Gantung',        width: 0.60, depth: 0.45, height: 0.18, elevation: 0.80, color: '#f8fafc' },
            san_bath_oval:     { name: 'Bak Mandi Oval',          width: 1.70, depth: 0.80, height: 0.60, elevation: 0, color: '#f8fafc' },
            san_bath_rect:     { name: 'Bak Mandi Persegi',       width: 1.70, depth: 0.75, height: 0.55, elevation: 0, color: '#f8fafc' },
            san_shower_box:    { name: 'Shower Kabin Kaca',       width: 0.90, depth: 0.90, height: 2.10, elevation: 0, color: '#1f2937' },
            san_shower_open:   { name: 'Shower Walk-in',          width: 1.20, depth: 0.90, height: 2.00, elevation: 0, color: '#9ca3af' },
            san_cabinet:       { name: 'Kabinet Kamar Mandi',     width: 0.50, depth: 0.30, height: 1.60, elevation: 0, color: '#d6c7ae' },
            san_shelf:         { name: 'Rak Tangga Kayu',         width: 0.70, depth: 0.30, height: 1.60, elevation: 0, color: '#c8a46a' },
            san_mirror:        { name: 'Cermin Dinding',          width: 0.60, depth: 0.03, height: 0.80, elevation: 1.00, color: '#475569' },
            // --- Dapur (kit_) ---
            kit_base:          { name: 'Kabinet Dapur Bawah',     width: 0.80, depth: 0.60, height: 0.90, elevation: 0, color: '#d8c3a5' },
            kit_sink:          { name: 'Kitchen Sink',            width: 1.20, depth: 0.60, height: 0.90, elevation: 0, color: '#d8c3a5' },
            kit_hob:           { name: 'Kompor + Oven',           width: 0.60, depth: 0.60, height: 0.90, elevation: 0, color: '#d8c3a5' },
            kit_hang:          { name: 'Kabinet Dapur Gantung',   width: 0.80, depth: 0.35, height: 0.70, elevation: 1.40, color: '#f1f5f9' },
            kit_tall:          { name: 'Lemari Dapur Tinggi',     width: 0.60, depth: 0.60, height: 2.10, elevation: 0, color: '#d8c3a5' },
            kit_fridge:        { name: 'Kulkas',                  width: 0.70, depth: 0.70, height: 1.80, elevation: 0, color: '#cbd5e1' },
            kit_island:        { name: 'Pulau Dapur (Island)',    width: 2.00, depth: 0.90, height: 0.90, elevation: 0, color: '#c9a77c' },
            kit_hood:          { name: 'Penyedot Asap (Hood)',    width: 0.60, depth: 0.50, height: 0.80, elevation: 1.50, color: '#94a3b8' },
            // --- Listrik (elec_) & utilitas (util_) ---
            elec_outlet:       { name: 'Stop Kontak',             width: 0.09, depth: 0.02, height: 0.09, elevation: 0.30, color: '#f8fafc' },
            elec_outlet2:      { name: 'Stop Kontak Ganda',       width: 0.16, depth: 0.02, height: 0.09, elevation: 0.30, color: '#f8fafc' },
            elec_outlet3:      { name: 'Stop Kontak 3 Lubang',    width: 0.30, depth: 0.04, height: 0.09, elevation: 0.30, color: '#27272a' },
            elec_switch:       { name: 'Saklar',                  width: 0.09, depth: 0.02, height: 0.09, elevation: 1.20, color: '#f8fafc' },
            elec_panel:        { name: 'Panel Listrik (MCB)',     width: 0.30, depth: 0.12, height: 0.40, elevation: 1.40, color: '#9ca3af' },
            util_tank:         { name: 'Toren Air (Menara)',      width: 1.60, depth: 1.60, height: 4.00, elevation: 0, color: '#3b82f6' },
            util_tank_roof:    { name: 'Tangki Air (Tandon)',     width: 1.10, depth: 1.10, height: 1.30, elevation: 0, color: '#2563eb' },
            // --- Lampu (lamp_) ---
            lamp_downlight:    { name: 'Downlight (Lampu Tanam)', width: 0.12, depth: 0.12, height: 0.04, elevation: 0, color: '#f8fafc' },
            lamp_panel:        { name: 'Panel LED 60×60',         width: 0.60, depth: 0.60, height: 0.04, elevation: 0, color: '#f1f5f9' },
            lamp_tube:         { name: 'Lampu Tube / Batten LED', width: 1.20, depth: 0.08, height: 0.06, elevation: 0, color: '#f1f5f9' },
            lamp_round:        { name: 'Lampu Plafon Bulat',      width: 0.40, depth: 0.40, height: 0.12, elevation: 0, color: '#f8fafc' },
            lamp_pendant:      { name: 'Lampu Gantung',           width: 0.35, depth: 0.35, height: 0.80, elevation: 0, color: '#d6a35c' },
            lamp_chandelier:   { name: 'Lampu Hias (Chandelier)', width: 0.80, depth: 0.80, height: 0.70, elevation: 0, color: '#c9a24a' },
            lamp_wall:         { name: 'Lampu Dinding',           width: 0.16, depth: 0.12, height: 0.26, elevation: 1.70, color: '#e8d9b5' },
            lamp_floor:        { name: 'Lampu Berdiri',           width: 0.40, depth: 0.40, height: 1.60, elevation: 0, color: '#f3e3bd' },
            lamp_table:        { name: 'Lampu Meja',              width: 0.26, depth: 0.26, height: 0.45, elevation: 0, color: '#f3e3bd' },
            lamp_garden:       { name: 'Lampu Taman',             width: 0.22, depth: 0.22, height: 0.90, elevation: 0, color: '#334155' },
            // --- AC, kipas angin, TV (app_) — bisa dinyalakan / dimatikan ---
            app_ac_split:      { name: 'AC Split (Dinding)',      width: 0.90, depth: 0.22, height: 0.30, elevation: 2.10, color: '#f8fafc' },
            app_ac_cassette:   { name: 'AC Kaset (Plafon)',       width: 0.84, depth: 0.84, height: 0.18, elevation: 0, color: '#f8fafc' },
            app_ac_standing:   { name: 'AC Berdiri (Floor Standing)', width: 0.50, depth: 0.35, height: 1.80, elevation: 0, color: '#f1f5f9' },
            app_ac_outdoor:    { name: 'AC Unit Luar (Outdoor)',  width: 0.80, depth: 0.32, height: 0.60, elevation: 0, color: '#e2e8f0' },
            app_fan_stand:     { name: 'Kipas Angin Berdiri',     width: 0.46, depth: 0.46, height: 1.30, elevation: 0, color: '#e2e8f0' },
            app_fan_desk:      { name: 'Kipas Angin Meja',        width: 0.34, depth: 0.28, height: 0.42, elevation: 0, color: '#e2e8f0' },
            app_fan_wall:      { name: 'Kipas Angin Dinding',     width: 0.42, depth: 0.28, height: 0.46, elevation: 2.00, color: '#e2e8f0' },
            app_fan_ceiling:   { name: 'Kipas Angin Plafon',      width: 1.20, depth: 1.20, height: 0.40, elevation: 0, color: '#f8fafc' },
            app_tv_wall:       { name: 'TV Dinding (55")',        width: 1.25, depth: 0.06, height: 0.72, elevation: 0.90, color: '#111827' },
            app_tv_stand:      { name: 'TV dengan Kaki',          width: 1.10, depth: 0.22, height: 0.72, elevation: 0, color: '#111827' },
            // --- Kasur, lemari, rak (fur_) ---
            fur_bed_single:    { name: 'Kasur Single',            width: 1.00, depth: 2.00, height: 0.55, elevation: 0, color: '#7dd3fc' },
            fur_bed_queen:     { name: 'Kasur Queen',             width: 1.60, depth: 2.00, height: 0.55, elevation: 0, color: '#f9a8d4' },
            fur_bed_divan:     { name: 'Kasur Divan (tanpa kepala)', width: 1.60, depth: 2.00, height: 0.45, elevation: 0, color: '#a7f3d0' },
            fur_bed_bunk:      { name: 'Kasur Tingkat',           width: 1.00, depth: 2.00, height: 1.75, elevation: 0, color: '#fde68a' },
            fur_bed_baby:      { name: 'Box Bayi',                width: 0.70, depth: 1.30, height: 0.90, elevation: 0, color: '#fbcfe8' },
            fur_nightstand:    { name: 'Nakas (Meja Samping)',    width: 0.45, depth: 0.40, height: 0.50, elevation: 0, color: '#a16207' },
            fur_ward_2door:    { name: 'Lemari 2 Pintu',          width: 1.00, depth: 0.55, height: 2.10, elevation: 0, color: '#a16207' },
            fur_ward_sliding:  { name: 'Lemari Pintu Geser',      width: 2.00, depth: 0.62, height: 2.20, elevation: 0, color: '#e7e5e4' },
            fur_ward_open:     { name: 'Lemari Terbuka (Gantung)', width: 1.60, depth: 0.55, height: 2.10, elevation: 0, color: '#92400e' },
            fur_dresser:       { name: 'Lemari Laci',             width: 0.90, depth: 0.45, height: 0.95, elevation: 0, color: '#b45309' },
            fur_shelf_book:    { name: 'Rak Buku',                width: 0.90, depth: 0.30, height: 2.00, elevation: 0, color: '#92400e' },
            fur_shoe:          { name: 'Rak Sepatu',              width: 0.80, depth: 0.30, height: 1.00, elevation: 0, color: '#a16207' },
            fur_tvcab:         { name: 'Rak / Meja TV',           width: 1.60, depth: 0.40, height: 0.50, elevation: 0, color: '#78350f' },
            fur_tvset:         { name: 'Meja TV + TV',            width: 1.60, depth: 0.40, height: 1.25, elevation: 0, color: '#78350f' },
            // --- Taman (gdn_) ---
                    gdn_tree_round:    { name: 'Pohon Rindang',           width: 2.60, depth: 2.60, height: 4.20, elevation: 0, color: '#4a9e3f' },
            gdn_tree_flower:   { name: 'Pohon Berbunga (Kamboja)', width: 2.20, depth: 2.20, height: 3.20, elevation: 0, color: '#55a84a' },
            gdn_tree_palm:     { name: 'Pohon Palem / Kelapa',    width: 2.20, depth: 2.20, height: 4.80, elevation: 0, color: '#4aa02c' },
            gdn_tree_pine:     { name: 'Pohon Cemara',            width: 1.80, depth: 1.80, height: 4.50, elevation: 0, color: '#2f7d4f' },
            gdn_banana:        { name: 'Pohon Pisang',            width: 1.60, depth: 1.60, height: 2.80, elevation: 0, color: '#5bb04b' },
            gdn_bamboo:        { name: 'Rumpun Bambu',            width: 1.20, depth: 1.20, height: 4.00, elevation: 0, color: '#84a93b' },
            gdn_bush:          { name: 'Semak Bulat',             width: 0.90, depth: 0.90, height: 0.80, elevation: 0, color: '#3f9142' },
            gdn_hedge:         { name: 'Pagar Tanaman (Hedge)',   width: 2.00, depth: 0.55, height: 1.00, elevation: 0, color: '#2f855a' },
            gdn_flowerbed:     { name: 'Bedengan Bunga',          width: 1.50, depth: 0.70, height: 0.45, elevation: 0, color: '#e879f9' },
            gdn_pot:           { name: 'Pot Tanaman Besar',       width: 0.60, depth: 0.60, height: 1.10, elevation: 0, color: '#3f9142' },
            gdn_planter:       { name: 'Bak Tanaman Kayu',        width: 1.60, depth: 0.50, height: 0.70, elevation: 0, color: '#8b5a2b' },
            gdn_lawn:          { name: 'Hamparan Rumput',         width: 4.00, depth: 3.00, height: 0.06, elevation: 0, color: '#5fae4b' },
            gdn_lawn_round:    { name: 'Rumput Bulat',            width: 3.00, depth: 3.00, height: 0.06, elevation: 0, color: '#5fae4b' },
            gdn_path:          { name: 'Jalan Setapak Batu Pijak', width: 0.70, depth: 4.00, height: 0.05, elevation: 0, color: '#9ca3af' },
            gdn_paving:        { name: 'Paving / Teras Taman',    width: 3.00, depth: 3.00, height: 0.06, elevation: 0, color: '#b8b0a2' },
            gdn_pond:          { name: 'Kolam Ikan',              width: 2.40, depth: 1.60, height: 0.35, elevation: 0, color: '#38bdf8' },
            gdn_fountain:      { name: 'Air Mancur',              width: 1.50, depth: 1.50, height: 1.40, elevation: 0, color: '#cbd5e1' },
            gdn_pool:          { name: 'Kolam Renang',            width: 6.00, depth: 3.00, height: 0.40, elevation: 0, color: '#22b8d9' },
            gdn_rock:          { name: 'Batu Taman',              width: 0.90, depth: 0.70, height: 0.55, elevation: 0, color: '#8b8f98' },
            gdn_bench:         { name: 'Bangku Taman',            width: 1.50, depth: 0.55, height: 0.85, elevation: 0, color: '#a16207' },
            gdn_gazebo:        { name: 'Gazebo',                  width: 3.00, depth: 3.00, height: 2.90, elevation: 0, color: '#b45309' },
            gdn_pergola:       { name: 'Pergola',                 width: 3.00, depth: 2.40, height: 2.50, elevation: 0, color: '#8b5a2b' },
            gdn_umbrella:      { name: 'Payung + Meja Taman',     width: 2.20, depth: 2.20, height: 2.30, elevation: 0, color: '#ef4444' },
            gdn_swing:         { name: 'Ayunan Taman',            width: 2.00, depth: 1.40, height: 2.00, elevation: 0, color: '#8b5a2b' },
            // --- Atap tambahan ---
            roof_dome:         { name: 'Atap Kubah (Dome)',       width: 5, depth: 5, height: 2.2, elevation: 0, color: '#94a3b8' },
            roof_cone:         { name: 'Atap Kerucut',            width: 5, depth: 5, height: 2.4, elevation: 0, color: '#b45309' },
            roof_joglo:        { name: 'Atap Joglo (Tumpang Sari)', width: 6, depth: 6, height: 2.8, elevation: 0, color: '#7c2d12' },
            roof_pagoda:       { name: 'Atap Pagoda (Bertingkat)', width: 6, depth: 6, height: 3.0, elevation: 0, color: '#9a3412' },
            roof_dutch:        { name: 'Atap Dutch Gable',        width: 6, depth: 5, height: 2.2, elevation: 0, color: '#7c2d12' },
            roof_cross:        { name: 'Atap Pelana Silang (Plus)', width: 7, depth: 7, height: 2.2, elevation: 0, color: '#9a3412' },
            roof_butterfly:    { name: 'Atap Kupu-kupu (V)',      width: 6, depth: 5, height: 1.8, elevation: 0, color: '#475569' },
            roof_sawtooth:     { name: 'Atap Gerigi (Sawtooth)',  width: 6, depth: 6, height: 1.4, elevation: 0, color: '#6b7280' },
            roof_canopy:       { name: 'Kanopi Teras (Carport)',  width: 4, depth: 3, height: 2.6, elevation: 0, color: '#64748b' },
            fence_picket: { name: 'Pagar Kayu Pancang', width: 3, depth: 0.1,  height: 1.1, elevation: 0, color: '#f8fafc' },
            fence_board:  { name: 'Pagar Papan',        width: 3, depth: 0.12, height: 1.6, elevation: 0, color: '#a16207' },
            fence_bars:   { name: 'Pagar Besi',         width: 3, depth: 0.06, height: 1.3, elevation: 0, color: '#1f2937' },
            fence_gate:   { name: 'Gerbang Besi',       width: 2.4, depth: 0.12, height: 1.5, elevation: 0, color: '#1f2937' }
        };

        const FLOOR_TYPES = ['wood', 'walnut', 'parquet', 'tile', 'concrete', 'marble', 'marble_black', 'terrazzo'];
        const FLOOR_ROUGH = { tile: 0.35, marble: 0.16, marble_black: 0.14, terrazzo: 0.3, parquet: 0.5, walnut: 0.5 };
        const FURNITURE_CATALOG = {
            ...CONSTRUCTION_ITEMS,
            sofa:     { name: 'Sofa Minimalis',   width: 2.0, depth: 0.9, height: 0.85, elevation: 0, color: '#475569' },
            table:    { name: 'Meja Tamu',        width: 1.2, depth: 0.6, height: 0.45, elevation: 0, color: '#b45309' },
            bed:      { name: 'Tempat Tidur',     width: 1.8, depth: 2.0, height: 0.55, elevation: 0, color: '#e2e8f0' },
            wardrobe: { name: 'Lemari Pakaian',   width: 1.5, depth: 0.6, height: 2.1,  elevation: 0, color: '#78350f' },
            desk:     { name: 'Meja & Kursi',     width: 1.4, depth: 0.8, height: 0.75, elevation: 0, color: '#92400e' },
            plant:    { name: 'Tanaman Hias',     width: 0.5, depth: 0.5, height: 1.1,  elevation: 0, color: '#15803d' },
            rug:      { name: 'Karpet Ruang',     width: 2.4, depth: 1.6, height: 0.02, elevation: 0, color: '#0e7490' }
        };

        // Penyimpanan Aset Vektor SVG Kustom
        const CUSTOM_SVG_ASSETS = {};
        const SVG_IMAGE_CACHE = {};

        const uid = () => 'id_' + Math.random().toString(36).substr(2, 9);

        // -------------------- LANTAI (LEVELS) --------------------
        const MAX_LEVELS = 6;
        const SLAB_THICKNESS = 0.2; // tebal pelat lantai antar tingkat (m)

        // level: { id, name, walls, openings, furniture, roomMeta, wallHeight, wallThickness }
        //   roomMeta[]: { cx, cy, type, floorType, floorHeight, hideCeiling, hideFloor } per ruangan
        function makeLevel(name) {
            return { id: uid(), name, walls: [], openings: [], furniture: [], roomMeta: [], wallHeight: 2.8, wallThickness: 0.18 };
        }
        const activeLevelObj = () => state.levels[state.activeLevel];
        ['walls', 'openings', 'furniture', 'roomMeta', 'wallHeight', 'wallThickness'].forEach(key => {
            Object.defineProperty(state, key, {
                get() { return activeLevelObj()[key]; },
                set(v) { activeLevelObj()[key] = v; },
                enumerable: true
            });
        });
        state.levels.push(makeLevel('Lantai 1'));

        // Jalankan fungsi seolah-olah lantai ke-i aktif (dipakai untuk menggambar lantai lain di 3D / 2D)
        function withLevel(i, fn) {
            const prev = state.activeLevel, prevSel = state.selectedItem;
            state.activeLevel = i;
            if (i !== prev) state.selectedItem = null;
            try { return fn(); } finally { state.activeLevel = prev; state.selectedItem = prevSel; }
        }

        // Ketinggian dasar lantai ke-i dari tanah: jumlah tinggi + pelat semua lantai di bawahnya
        function levelBaseY(i) {
            let y = 0;
            for (let k = 0; k < i; k++) y += state.levels[k].wallHeight + SLAB_THICKNESS;
            return y;
        }

        // -------------------- MATERIAL DARI GAMBAR (wallpaper / pola lantai) --------------------
        const CUSTOM_TEXTURES = {}; // key -> { name, dataUrl, tile (m per ulangan) }
        const TEX_ENTRIES = {};     // key -> { img, tex }
        let activeMaterial = null;
        const TEX_DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

        function getTexEntry(key) {
            const t = CUSTOM_TEXTURES[key];
            if (!t) return null;
            if (!TEX_ENTRIES[key]) {
                const img = new Image();
                const entry = { img, tex: null };
                img.onload = () => { if (entry.tex) entry.tex.needsUpdate = true; scheduleSync3D(); render2D(); };
                img.src = t.dataUrl;
                TEX_ENTRIES[key] = entry;
            }
            return TEX_ENTRIES[key];
        }

        // Tekstur bersama untuk satu gambar. UV bangunan dalam meter, jadi repeat = 1 / ukuran ubin
        function getTilingTexture(key) {
            const entry = getTexEntry(key);
            if (!entry) return null;
            if (!entry.tex) {
                entry.tex = new THREE.Texture(entry.img);
                entry.tex.wrapS = entry.tex.wrapT = THREE.RepeatWrapping;
                if (entry.img.complete && entry.img.naturalWidth > 0) entry.tex.needsUpdate = true;
            }
            const tile = CUSTOM_TEXTURES[key].tile || 1;
            entry.tex.repeat.set(1 / tile, 1 / tile);
            return entry.tex;
        }

        // Skala UV kotak agar satuannya meter (tekstur tidak melar pada dinding panjang/pendek)
        function scaleBoxUV(geo, w, h, d) {
            const uv = geo.attributes.uv;
            const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; // px, nx, py, ny, pz, nz
            for (let f = 0; f < 6; f++) {
                for (let v = 0; v < 4; v++) {
                    const i = f * 4 + v;
                    uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
                }
            }
            uv.needsUpdate = true;
        }

        function registerTexture(key, name, dataUrl, tile = 1) {
            if (CUSTOM_TEXTURES[key]) return;
            CUSTOM_TEXTURES[key] = { name, dataUrl, tile };
            renderMaterialGrid();
        }

        function renderMaterialGrid() {
            const grid = document.getElementById('material-grid');
            if (!grid) return;
            grid.replaceChildren();
            Object.entries(CUSTOM_TEXTURES).forEach(([key, t]) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.title = t.name;
                b.className = 'aspect-square rounded-lg border-2 bg-cover bg-center ' + (key === activeMaterial ? 'border-emerald-400' : 'border-slate-700 hover:border-slate-500');
                b.style.backgroundImage = `url("${t.dataUrl}")`;
                b.onclick = () => { activeMaterial = key; renderMaterialGrid(); };
                grid.appendChild(b);
            });
            const box = document.getElementById('material-actions');
            if (box) {
                const t = CUSTOM_TEXTURES[activeMaterial];
                box.classList.toggle('hidden', !t);
                if (t) {
                    document.getElementById('material-name').textContent = t.name;
                    document.getElementById('material-tile').value = Math.round((t.tile || 1) * 100);
                }
            }
        }

        function handleImageImport(event) {
            const files = Array.from(event.target.files || []);
            event.target.value = '';
            files.slice(0, 10).forEach(file => {
                if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { showToast(`"${file.name}" bukan PNG/JPG/WebP`); return; }
                if (file.size > 12 * 1024 * 1024) { showToast(`"${file.name}" terlalu besar (maks 12 MB)`); return; }
                const url = URL.createObjectURL(file);
                const img = new Image();
                img.onload = () => {
                    URL.revokeObjectURL(url);
                    let max = 1024, data = '';
                    for (let attempt = 0; attempt < 3; attempt++) {
                        const sc = Math.min(1, max / Math.max(img.width, img.height));
                        const c = document.createElement('canvas');
                        c.width = Math.max(1, Math.round(img.width * sc));
                        c.height = Math.max(1, Math.round(img.height * sc));
                        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                        data = file.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88);
                        if (data.length < 1.6e6) break;
                        max = Math.round(max * 0.6); // terlalu berat untuk disimpan: kecilkan lagi
                    }
                    const key = 'tex_' + uid();
                    registerTexture(key, file.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Gambar', data, 1.0);
                    activeMaterial = key;
                    renderMaterialGrid();
                    showToast('Gambar siap dipakai. Pilih dinding/ruangan lalu tekan tombol penerapan.');
                };
                img.onerror = () => { URL.revokeObjectURL(url); showToast(`"${file.name}" tidak bisa dibaca`); };
                img.src = url;
            });
        }

        function setMaterialTile(cmVal) {
            const t = CUSTOM_TEXTURES[activeMaterial];
            if (!t) return;
            t.tile = Math.max(0.1, Math.min(10, (parseFloat(cmVal) || 100) / 100));
            sync3DScene(); render2D();
        }

        function applyMaterialWalls(scope) {
            if (!CUSTOM_TEXTURES[activeMaterial]) return;
            let walls = [];
            if (scope === 'all') walls = state.walls;
            else if (state.selectedItem?.category === 'wall') walls = [selectedWallObj()].filter(Boolean);
            else if (state.selectedItem?.category === 'room') walls = wallsOfRoom(selectedRoom() || { pts: [] });
            if (!walls.length) { showToast('Pilih dinding atau ruangan dulu, atau gunakan "Semua dinding"'); return; }
            pushHistory();
            walls.forEach(w => { w.texKey = activeMaterial; });
            render2D(); sync3DScene();
            showToast(`Wallpaper dipasang pada ${walls.length} dinding`);
        }

        function applyMaterialFloor(scope) {
            if (!CUSTOM_TEXTURES[activeMaterial]) return;
            const rooms = scope === 'all' ? getRooms() : [selectedRoom()].filter(Boolean);
            if (!rooms.length) { showToast('Pilih ruangan dulu, atau gunakan "Semua lantai"'); return; }
            pushHistory();
            rooms.forEach(r => { getOrCreateRoomMeta(r).floorTex = activeMaterial; });
            render2D(); sync3DScene();
            showToast(`Pola lantai dipasang pada ${rooms.length} ruangan`);
        }

        function clearMaterialFrom() {
            const room = selectedRoom(), wall = selectedWallObj();
            if (!room && !wall) { showToast('Pilih dinding atau ruangan yang ingin dilepas materialnya'); return; }
            pushHistory();
            if (wall) wall.texKey = null;
            if (room) { getOrCreateRoomMeta(room).floorTex = null; wallsOfRoom(room).forEach(w => { w.texKey = null; }); }
            render2D(); sync3DScene();
        }

        function materialAsSprite() {
            const t = CUSTOM_TEXTURES[activeMaterial], entry = t && getTexEntry(activeMaterial);
            if (!t) return;
            const w = (entry && entry.img.naturalWidth) || 100, h = (entry && entry.img.naturalHeight) || 100;
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" href="${t.dataUrl}"/></svg>`;
            const key = 'svg_' + uid();
            registerSVGAsset(key, t.name, svg, 'furniture-sprite');
            addFurniture(key);
        }

        function deleteActiveMaterial() {
            if (!CUSTOM_TEXTURES[activeMaterial]) return;
            const key = activeMaterial;
            pushHistory();
            state.levels.forEach(lv => {
                lv.walls.forEach(w => { if (w.texKey === key) w.texKey = null; });
                lv.roomMeta.forEach(m => { if (m.floorTex === key) m.floorTex = null; });
            });
            delete CUSTOM_TEXTURES[key];
            if (TEX_ENTRIES[key] && TEX_ENTRIES[key].tex) TEX_ENTRIES[key].tex.dispose();
            delete TEX_ENTRIES[key];
            activeMaterial = null;
            renderMaterialGrid(); render2D(); sync3DScene();
        }

        // -------------------- DETEKSI RUANGAN (poligon tertutup dari dinding) --------------------
        const WALL_TOL = 0.12; // ujung dinding yang berjarak < 12 cm dianggap tersambung
        let roomsCacheKey = '';
        let roomsCache = [];

        function computeRoomsFrom(walls) {
            const nodes = [];
            const nodeOf = (x, y) => {
                for (let i = 0; i < nodes.length; i++) {
                    if (Math.hypot(nodes[i].x - x, nodes[i].y - y) < WALL_TOL) return i;
                }
                nodes.push({ x, y });
                return nodes.length - 1;
            };
            const seen = new Set();
            const edges = [];
            const addEdge = (a, b) => {
                if (a === b) return;
                const k = a < b ? a + '_' + b : b + '_' + a;
                if (seen.has(k)) return;
                seen.add(k);
                edges.push([a, b]);
            };
            walls.forEach(w => { nodeOf(w.x1, w.y1); nodeOf(w.x2, w.y2); });
            // Titik potong dinding yang bersilangan (bentuk "+") juga menjadi simpul
            for (let i = 0; i < walls.length; i++) {
                for (let j = i + 1; j < walls.length; j++) {
                    const a = walls[i], b = walls[j];
                    const r1x = a.x2 - a.x1, r1y = a.y2 - a.y1, r2x = b.x2 - b.x1, r2y = b.y2 - b.y1;
                    const den = r1x * r2y - r1y * r2x;
                    if (Math.abs(den) < 1e-9) continue; // sejajar
                    const t = ((b.x1 - a.x1) * r2y - (b.y1 - a.y1) * r2x) / den;
                    const u = ((b.x1 - a.x1) * r1y - (b.y1 - a.y1) * r1x) / den;
                    if (t > 0 && t < 1 && u > 0 && u < 1) nodeOf(a.x1 + t * r1x, a.y1 + t * r1y);
                }
            }
            // Pecah dinding di titik-titik yang menempel di tengahnya (sambungan T / silang)
            walls.forEach(w => {
                const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy;
                if (L2 < 1e-9) return;
                const pts = [];
                nodes.forEach((n, i) => {
                    const t = ((n.x - w.x1) * dx + (n.y - w.y1) * dy) / L2;
                    if (t < -1e-6 || t > 1 + 1e-6) return;
                    if (Math.hypot(n.x - (w.x1 + t * dx), n.y - (w.y1 + t * dy)) < WALL_TOL) pts.push({ i, t });
                });
                // Ujung dinding sendiri selalu ikut (walau bergeser < toleransi dari simpul gabungan)
                const byNode = new Map(pts.map(p => [p.i, p]));
                byNode.set(nodeOf(w.x1, w.y1), { i: nodeOf(w.x1, w.y1), t: 0 });
                byNode.set(nodeOf(w.x2, w.y2), { i: nodeOf(w.x2, w.y2), t: 1 });
                const ordered = [...byNode.values()].sort((a, b) => a.t - b.t);
                for (let k = 0; k < ordered.length - 1; k++) addEdge(ordered[k].i, ordered[k + 1].i);
            });
            const adj = nodes.map(() => new Set());
            edges.forEach(([a, b]) => { adj[a].add(b); adj[b].add(a); });
            // Buang dinding menggantung (ujung bebas)
            let changed = true;
            while (changed) {
                changed = false;
                adj.forEach((s, i) => {
                    if (s.size === 1) { const j = [...s][0]; adj[j].delete(i); s.clear(); changed = true; }
                });
            }
            const sorted = adj.map((s, i) => [...s].sort((a, b) =>
                Math.atan2(nodes[a].y - nodes[i].y, nodes[a].x - nodes[i].x) -
                Math.atan2(nodes[b].y - nodes[i].y, nodes[b].x - nodes[i].x)));
            const visited = new Set();
            const rooms = [];
            for (let u = 0; u < nodes.length; u++) {
                for (const v0 of sorted[u]) {
                    if (visited.has(u + '>' + v0)) continue;
                    const poly = [];
                    let a = u, b = v0, guard = 0;
                    while (!visited.has(a + '>' + b) && guard++ < 2000) {
                        visited.add(a + '>' + b);
                        poly.push(a);
                        const list = sorted[b];
                        const idx = list.indexOf(a);
                        const next = list[(idx - 1 + list.length) % list.length];
                        a = b; b = next;
                    }
                    let area = 0, cx = 0, cy = 0;
                    for (let i = 0; i < poly.length; i++) {
                        const p = nodes[poly[i]], q = nodes[poly[(i + 1) % poly.length]];
                        const cr = p.x * q.y - q.x * p.y;
                        area += cr; cx += (p.x + q.x) * cr; cy += (p.y + q.y) * cr;
                    }
                    area /= 2;
                    if (area > 0.3) { // area positif = ruang dalam; negatif = sisi luar
                        rooms.push({
                            pts: poly.map(i => ({ x: nodes[i].x, y: nodes[i].y })),
                            area,
                            cx: cx / (6 * area),
                            cy: cy / (6 * area)
                        });
                    }
                }
            }
            return rooms;
        }

        function getRooms() {
            const key = activeLevelObj().id + '#' + state.walls.map(w => `${w.x1},${w.y1},${w.x2},${w.y2}`).join('|');
            if (key !== roomsCacheKey) {
                roomsCacheKey = key;
                roomsCache = computeRoomsFrom(state.walls);
            }
            return roomsCache;
        }

        // Dinding yang ujungnya menyentuh dinding lain diperpanjang T/2 agar sudutnya rapat
        function wallEndTouched(wall, x, y) {
            for (const o of state.walls) {
                if (o === wall) continue;
                if (Math.hypot(o.x1 - x, o.y1 - y) < WALL_TOL || Math.hypot(o.x2 - x, o.y2 - y) < WALL_TOL) return true;
                const dx = o.x2 - o.x1, dy = o.y2 - o.y1, L2 = dx * dx + dy * dy;
                if (L2 < 1e-9) continue;
                const t = ((x - o.x1) * dx + (y - o.y1) * dy) / L2;
                if (t > 0 && t < 1 && Math.hypot(x - (o.x1 + t * dx), y - (o.y1 + t * dy)) < WALL_TOL) return true;
            }
            return false;
        }

        // -------------------- VALIDASI PINTU / JENDELA --------------------
        function wallLength(w) { return Math.hypot(w.x2 - w.x1, w.y2 - w.y1); }
        // Ketebalan efektif satu dinding: nilai khusus dinding itu, atau bawaan lantai
        function wallThick(w) { return w.thickness || state.wallThickness; }
        // Tinggi efektif satu dinding: nilai khusus dinding itu (mis. dinding pagar rendah), atau tinggi bawaan lantai
        function wallHeightOf(w) { return w.height > 0 ? w.height : state.wallHeight; }

        // Posisi t yang masih muat di dalam dinding (bukaan tidak keluar ujung)
        function clampOpeningT(op, t, width = op.width) {
            const wall = state.walls.find(w => w.id === op.wallId);
            if (!wall) return t;
            const L = wallLength(wall);
            const m = (width / 2 + 0.05) / L;
            if (m >= 0.5) return 0.5;
            return Math.max(m, Math.min(1 - m, t));
        }

        function openingFitsWall(op, width = op.width) {
            const wall = state.walls.find(w => w.id === op.wallId);
            return !!wall && wallLength(wall) >= width + 0.1;
        }

        function openingOverlaps(op, t, width = op.width) {
            const wall = state.walls.find(w => w.id === op.wallId);
            if (!wall) return false;
            const L = wallLength(wall);
            return state.openings.some(o => o.id !== op.id && o.wallId === op.wallId &&
                Math.abs(o.t - t) * L < (o.width + width) / 2 + 0.05);
        }

        // Cari posisi bebas terdekat dari posisi yang diinginkan; null jika tidak ada ruang
        function findFreeOpeningT(op, preferredT) {
            const wall = state.walls.find(w => w.id === op.wallId);
            if (!wall || !openingFitsWall(op)) return null;
            const L = wallLength(wall);
            const base = clampOpeningT(op, preferredT);
            if (!openingOverlaps(op, base)) return base;
            const step = 0.1 / L;
            for (let k = 1; k * step <= 1; k++) {
                for (const dir of [1, -1]) {
                    const t = base + dir * k * step;
                    if (Math.abs(clampOpeningT(op, t) - t) > 1e-9) continue;
                    if (!openingOverlaps(op, t)) return t;
                }
            }
            return null;
        }

        // Cek apakah lebar baru muat; kembalikan posisi t baru, atau null (dengan toast) jika tidak muat
        function checkOpeningResize(op, newWidth) {
            if (!openingFitsWall(op, newWidth)) { showToast('Lebar melebihi panjang dinding'); return null; }
            const t = clampOpeningT(op, op.t, newWidth);
            if (openingOverlaps(op, t, newWidth)) { showToast('Tabrakan dengan pintu/jendela lain'); return null; }
            return t;
        }

        function reclampOpeningsOnWall(wallId) {
            state.openings.filter(o => o.wallId === wallId).forEach(o => { o.t = clampOpeningT(o, o.t); });
        }

        // -------------------- RENDER 3D: DISPOSE, CACHE, THROTTLE --------------------
        function disposeObject(obj) {
            obj.traverse(c => {
                if (c.geometry) c.geometry.dispose();
                if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => m.dispose());
            });
        }

        let sync3DQueued = false;
        function scheduleSync3D() {
            if (sync3DQueued) return;
            sync3DQueued = true;
            requestAnimationFrame(() => { sync3DQueued = false; sync3DScene(); });
        }

        // -------------------- SIMPAN / MUAT / AUTOSAVE / PNG --------------------
        const AUTOSAVE_KEY = 'denah3d.autosave.v1';
        let autosaveTimer = null;

        function buildPayload() {
            return {
                app: 'RuangKu',
                version: 3,
                timestamp: new Date().toISOString(),
                wallColor: state.wallColor,
                floorType: state.floorType,
                activeLevel: state.activeLevel,
                levels: state.levels,
                customAssets: CUSTOM_SVG_ASSETS,
                customTextures: CUSTOM_TEXTURES
            };
        }

        function scheduleAutosave() {
            clearTimeout(autosaveTimer);
            setSaveStatus('saving');
            autosaveTimer = setTimeout(() => {
                try {
                    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(buildPayload()));
                    setSaveStatus('saved');
                } catch (_e) {
                    setSaveStatus('failed'); // penyimpanan penuh / diblokir (mis. mode privat)
                }
            }, 500);
        }

        // Indikator di header: proyek tersimpan otomatis di perangkat ini (bukan di akun) setiap ada perubahan
        function setSaveStatus(kind) {
            const el = document.getElementById('save-status');
            if (!el) return;
            const txt = document.getElementById('save-status-text');
            const dot = document.getElementById('save-status-dot');
            const t = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
            let label, color, title;
            if (kind === 'saving') { label = 'Menyimpan…'; color = '#fbbf24'; title = 'Menyimpan otomatis di perangkat ini'; }
            else if (kind === 'saved') { label = `Tersimpan otomatis ${t}`; color = '#34d399'; title = 'Proyek tersimpan otomatis di browser perangkat ini setiap ada perubahan. Untuk cadangan atau pindah perangkat, gunakan Ekspor JSON (atau Proyek saya bila sudah masuk).'; }
            else { label = 'Gagal menyimpan'; color = '#fb7185'; title = 'Penyimpanan browser penuh atau diblokir (mis. mode privat). Segera Ekspor JSON agar proyek tidak hilang.'; }
            dot.style.background = color;
            txt.textContent = label;
            el.title = title;
            el.classList.toggle('text-rose-300', kind === 'failed');
            if (kind === 'failed' && !setSaveStatus.warned) { setSaveStatus.warned = true; showToast('Penyimpanan otomatis gagal. Ekspor JSON agar proyek tidak hilang.'); }
        }

        const isNum = v => typeof v === 'number' && Number.isFinite(v);

        // Validasi data impor (file tidak tepercaya) lalu terapkan ke state
        function applyPayload(data) {
            // Format lama (v1/v2) = satu lantai di level atas; format baru (v3) = daftar levels
            const hasLevels = data && Array.isArray(data.levels) && data.levels.length > 0;
            if (!data || typeof data !== 'object' || (!hasLevels && !Array.isArray(data.walls))) throw new Error('Format file tidak dikenali');
            const clamp = (v, lo, hi, def) => isNum(v) ? Math.max(lo, Math.min(hi, v)) : def;
            const str = (v, def) => typeof v === 'string' ? v.slice(0, 60) : def;
            const color = (v, def) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) ? v : def;

            const assets = (data.customAssets && typeof data.customAssets === 'object') ? data.customAssets : {};
            Object.keys(assets).forEach(k => {
                const a = assets[k];
                if (/^svg_[\w]+$/.test(k) && a && typeof a.svgText === 'string' && a.svgText.includes('<svg')) {
                    registerSVGAsset(k, str(a.name, 'Aset SVG'), a.svgText, a.kind);
                }
            });

            // Gambar material (wallpaper/pola lantai): hanya data URL gambar yang valid dan tidak terlalu besar
            const texIn = (data.customTextures && typeof data.customTextures === 'object') ? data.customTextures : {};
            Object.keys(texIn).slice(0, 40).forEach(k => {
                const t = texIn[k];
                if (/^tex_[\w]+$/.test(k) && t && typeof t.dataUrl === 'string' && t.dataUrl.length < 3e6 && TEX_DATA_URL_RE.test(t.dataUrl)) {
                    registerTexture(k, str(t.name, 'Gambar'), t.dataUrl, clamp(t.tile, 0.1, 10, 1));
                }
            });

            // Bersihkan & validasi satu lantai dari data tidak tepercaya
            const sanitizeLevel = (src, fallbackName) => {
                const lv = makeLevel(str(src.name, fallbackName));
                lv.wallHeight = clamp(src.wallHeight, 1.5, 5, 2.8);
                lv.wallThickness = clamp(src.wallThickness, 0.05, 0.6, 0.18);
                lv.walls = (Array.isArray(src.walls) ? src.walls : [])
                    .filter(w => w && isNum(w.x1) && isNum(w.y1) && isNum(w.x2) && isNum(w.y2))
                    .slice(0, 500)
                    .map(w => ({
                        id: str(w.id, uid()), x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2,
                        thickness: isNum(w.thickness) ? clamp(w.thickness, 0.05, 0.6, 0.18) : null,
                        color: color(w.color, null),
                        hidden: !!w.hidden,
                        height: isNum(w.height) ? clamp(w.height, 0.2, 10, 2.8) : undefined,
                        grp: (typeof w.grp === 'string' && /^[\w-]{1,40}$/.test(w.grp)) ? w.grp : undefined,
                        texKey: (typeof w.texKey === 'string' && CUSTOM_TEXTURES[w.texKey]) ? w.texKey : null
                    }));
                const wallIds = new Set(lv.walls.map(w => w.id));
                lv.openings = (Array.isArray(src.openings) ? src.openings : [])
                    .filter(o => o && wallIds.has(o.wallId) && (o.type === 'door' || o.type === 'window'))
                    .slice(0, 1000)
                    .map(o => ({
                        id: str(o.id, uid()), wallId: o.wallId, type: o.type,
                        t: clamp(o.t, 0, 1, 0.5),
                        width: clamp(o.width, 0.4, 3.6, 0.9),
                        height: clamp(o.height, 0.4, 2.6, o.type === 'door' ? 2.15 : 1.25),
                        sillHeight: clamp(o.sillHeight, 0, 1.8, o.type === 'door' ? 0 : 0.95),
                        frameColor: color(o.frameColor, '#475569'),
                        fillColor: color(o.fillColor, '#7dd3fc'),
                        flip: !!o.flip,
                        state: (o.state === 'closed' || o.state === 'half' || o.state === 'open') ? o.state : undefined,
                        mirror: !!o.mirror,
                        style: (OPENING_STYLES[o.type] && OPENING_STYLES[o.type][o.style]) ? o.style : 'single',
                        svgAssetId: (o.svgAssetId && CUSTOM_SVG_ASSETS[o.svgAssetId] &&
                            svgKindOpeningType(CUSTOM_SVG_ASSETS[o.svgAssetId].kind) === o.type) ? o.svgAssetId : null
                    }));
                lv.furniture = (Array.isArray(src.furniture) ? src.furniture : [])
                    .filter(f => f && isNum(f.x) && isNum(f.y))
                    .slice(0, 1000)
                    .map(f => ({
                        id: str(f.id, uid()),
                        type: str(f.type, 'table'),
                        name: str(f.name, 'Furnitur'),
                        x: f.x, y: f.y,
                        width: clamp(f.width, 0.05, 30, 1),
                        depth: clamp(f.depth, 0.01, 30, 1),
                        height: clamp(f.height, 0.02, 8, 0.5),
                        elevation: clamp(f.elevation, 0, 12, 0),
                        rotation: clamp(f.rotation, 0, 360, 0),
                        mirror: !!f.mirror,
                        on: f.on === false ? false : undefined, // lampu/AC/kipas/TV mati (default: nyala)
                        locked: f.locked === true ? true : undefined, // objek terkunci (tidak bisa digeser/dihapus)
                        state: (f.state === 'open' || f.state === 'closed') ? f.state : undefined, // gorden/tirai: buka atau tutup
                        gid: (typeof f.gid === 'string' && /^[\w-]{1,40}$/.test(f.gid)) ? f.gid : undefined, // kelompok objek
                        color: color(f.color, '#475569'),
                        svgAssetId: (f.svgAssetId && CUSTOM_SVG_ASSETS[f.svgAssetId] && !svgKindOpeningType(CUSTOM_SVG_ASSETS[f.svgAssetId].kind)) ? f.svgAssetId : null
                    }));
                lv.roomMeta = (Array.isArray(src.roomMeta) ? src.roomMeta : [])
                    .filter(m => m && isNum(m.cx) && isNum(m.cy))
                    .slice(0, 100)
                    .map(m => ({
                        cx: m.cx, cy: m.cy,
                        type: ROOM_TYPES[m.type] ? m.type : 'room',
                        floorType: FLOOR_TYPES.includes(m.floorType) ? m.floorType : null,
                        floorTex: (typeof m.floorTex === 'string' && CUSTOM_TEXTURES[m.floorTex]) ? m.floorTex : null,
                        floorHeight: clamp(m.floorHeight, 0, 1.2, 0),
                        hideCeiling: !!m.hideCeiling,
                        hideFloor: !!m.hideFloor
                    }));
                return lv;
            };

            const levels = (hasLevels ? data.levels : [data]).slice(0, MAX_LEVELS)
                .map((src, i) => sanitizeLevel(src || {}, `Lantai ${i + 1}`));
            // Buang bukaan yang tidak muat di dindingnya, lalu rapikan posisinya
            state.levels = levels;
            state.activeLevel = hasLevels && isNum(data.activeLevel) ? Math.max(0, Math.min(levels.length - 1, Math.floor(data.activeLevel))) : 0;
            levels.forEach((_lv, i) => withLevel(i, () => {
                state.openings = state.openings.filter(o => openingFitsWall(o));
                state.openings.forEach(o => { o.t = clampOpeningT(o, o.t); });
            }));
            state.wallColor = color(data.wallColor, '#f8fafc');
            state.floorType = FLOOR_TYPES.includes(data.floorType) ? data.floorType : 'wood';
            state.selectedItem = null;
            state.drawingWallStart = null;

            syncSettingsUI();
            renderLevelMenu();
            document.querySelectorAll('.wall-color-btn').forEach(btn => {
                const on = btn.style.backgroundColor && rgbToHex(btn.style.backgroundColor) === state.wallColor.toLowerCase();
                btn.classList.toggle('border-cyan-400', !!on);
                btn.classList.toggle('border-transparent', !on);
            });
            setFloorTypeUI(state.floorType);
            document.getElementById('inspector-panel').classList.add('hidden');
            updateRadialPopupPosition();
            render2D();
            sync3DScene();
        }

        function rgbToHex(rgb) {
            const m = rgb.match(/\d+/g);
            if (!m || m.length < 3) return '';
            return '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('');
        }

        function triggerJSONImport() { document.getElementById('json-import-input').click(); }

        function handleJSONImport(event) {
            const file = event.target.files && event.target.files[0];
            event.target.value = '';
            if (!file) return;
            if (file.size > 20 * 1024 * 1024) { showToast('File terlalu besar (maks 20 MB)'); return; }
            const reader = new FileReader();
            reader.onload = e => {
                try {
                    const data = JSON.parse(String(e.target.result));
                    pushHistory();
                    applyPayload(data);
                    showToast('Denah berhasil dimuat dari JSON');
                } catch (err) {
                    showToast('Gagal memuat: ' + (err.message || 'file tidak valid'));
                }
            };
            reader.readAsText(file);
        }

        function exportPNG() {
            const use2D = state.viewMode === '2d';
            let dataUrl;
            if (use2D) {
                const out = document.createElement('canvas');
                out.width = canvas2d.width; out.height = canvas2d.height;
                const g = out.getContext('2d');
                g.fillStyle = '#0b1120';
                g.fillRect(0, 0, out.width, out.height);
                g.drawImage(canvas2d, 0, 0);
                dataUrl = out.toDataURL('image/png');
            } else {
                renderer.render(scene, camera); // render tepat sebelum baca buffer
                dataUrl = renderer.domElement.toDataURL('image/png');
            }
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = use2D ? 'ruangku-2d.png' : 'ruangku-3d.png';
            a.click();
            showToast(use2D ? 'Gambar denah 2D disimpan' : 'Gambar 3D disimpan');
        }

        // -------------------- TAMPILAN PONSEL (responsif) --------------------
        const isMobileView = () => window.matchMedia('(max-width: 767px)').matches;

        function toggleSidebar(force) {
            const open = force !== undefined ? force : !document.body.classList.contains('sidebar-open');
            document.body.classList.toggle('sidebar-open', open);
            const bd = document.getElementById('sidebar-backdrop');
            if (bd) bd.classList.toggle('hidden', !open);
        }
        function closeSidebarOnMobile() { if (isMobileView()) toggleSidebar(false); }

        function toggleMoreMenu(force) {
            const m = document.getElementById('menu-more');
            if (!m) return;
            m.classList.toggle('hidden', force !== undefined ? !force : !m.classList.contains('hidden'));
        }
        document.addEventListener('click', e => {
            if (!e.target.closest('#btn-more') && !e.target.closest('#menu-more')) toggleMoreMenu(false);
        });
        window.matchMedia('(max-width: 767px)').addEventListener('change', e => { if (!e.matches) toggleSidebar(false); });

        // -------------------- EKSPOR 360°: PANORAMA & WALKTHROUGH --------------------
        function toggle360Menu(force) {
            const m = document.getElementById('menu-360');
            m.classList.toggle('hidden', force !== undefined ? !force : !m.classList.contains('hidden'));
        }
        document.addEventListener('click', e => {
            if (!e.target.closest('#btn-360') && !e.target.closest('#menu-360')) toggle360Menu(false);
        });

        // Titik berdiri (mata setinggi 1,6 m) di ruangan terpilih, ruangan pertama, atau pusat denah
        function getEyePoint() {
            const base = levelBaseY(state.activeLevel);
            const room = selectedRoom() || getRooms()[0];
            if (room) return new THREE.Vector3(room.cx, base + roomFloorHeight(room) + 1.6, room.cy);
            if (state.walls.length) {
                let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
                state.walls.forEach(w => { x0 = Math.min(x0, w.x1, w.x2); x1 = Math.max(x1, w.x1, w.x2); y0 = Math.min(y0, w.y1, w.y2); y1 = Math.max(y1, w.y1, w.y2); });
                return new THREE.Vector3((x0 + x1) / 2, base + 1.6, (y0 + y1) / 2);
            }
            return new THREE.Vector3(0, base + 1.6, 0);
        }

        // Render panorama equirectangular (360° x 180°) dari titik pandang pos; hasil: canvas (lebar = 2 x tinggi)
        function renderEquirect(pos, faceSize = 1024) {
            const outW = faceSize * 4, outH = faceSize * 2;
            const cubeRT = new THREE.WebGLCubeRenderTarget(faceSize, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
            const cc = new THREE.CubeCamera(0.05, 300, cubeRT);
            cc.position.copy(pos);
            scene.add(cc);
            // Panel gambar menghadap titik pandang, bukan kamera utama; sorotan pilihan dimatikan sementara
            const savedCam = camera.position.clone(), savedSel = state.selectedItem;
            state.selectedItem = null;
            sync3DScene();
            camera.position.copy(pos);
            updateBillboards();
            const gridWasVisible = scene.children.filter(o => o.isGridHelper);
            gridWasVisible.forEach(o => { o.visible = false; });
            cc.update(renderer, scene);
            gridWasVisible.forEach(o => { o.visible = true; });
            camera.position.copy(savedCam);
            state.selectedItem = savedSel;
            scene.remove(cc);

            // Ubah cube map -> equirect dengan shader layar penuh
            const quadScene = new THREE.Scene();
            const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
            const mat = new THREE.ShaderMaterial({
                uniforms: { tCube: { value: cubeRT.texture } },
                vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
                fragmentShader: `
                    uniform samplerCube tCube; varying vec2 vUv;
                    void main(){
                        float lon = (vUv.x - 0.5) * 6.28318530718;
                        float lat = (vUv.y - 0.5) * 3.14159265359;
                        vec3 dir = vec3(cos(lat) * sin(lon), sin(lat), -cos(lat) * cos(lon));
                        gl_FragColor = textureCube(tCube, dir);
                    }`,
                depthTest: false, depthWrite: false
            });
            quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
            const outRT = new THREE.WebGLRenderTarget(outW, outH, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
            const prevTarget = renderer.getRenderTarget();
            renderer.setRenderTarget(outRT);
            renderer.render(quadScene, quadCam);
            const buf = new Uint8Array(outW * outH * 4);
            renderer.readRenderTargetPixels(outRT, 0, 0, outW, outH, buf);
            renderer.setRenderTarget(prevTarget);

            const cv = document.createElement('canvas');
            cv.width = outW; cv.height = outH;
            const g = cv.getContext('2d');
            const img = g.createImageData(outW, outH);
            for (let y = 0; y < outH; y++) { // WebGL membaca dari bawah: balik vertikal
                img.data.set(buf.subarray((outH - 1 - y) * outW * 4, (outH - y) * outW * 4), y * outW * 4);
            }
            g.putImageData(img, 0, 0);
            cubeRT.dispose(); outRT.dispose(); mat.dispose();
            sync3DScene();
            return cv;
        }

        let panoViewer = null;

        function exportPanorama360() {
            toggle360Menu(false);
            if (!renderer) return;
            try {
                const pos = getEyePoint();
                showToast('Membuat panorama 360°…');
                setTimeout(() => {
                    const cv = renderEquirect(pos, 1024);
                    openPanoViewer(cv);
                    showToast('Panorama 360° siap. Seret untuk melihat sekeliling, lalu unduh.');
                }, 30);
            } catch (err) {
                showToast('Gagal membuat panorama: ' + (err.message || err));
            }
        }

        function downloadPano(type) {
            if (!panoViewer) return;
            const a = document.createElement('a');
            a.href = panoViewer.canvas.toDataURL(type === 'jpg' ? 'image/jpeg' : 'image/png', 0.92);
            a.download = 'ruangku-panorama-360.' + type;
            a.click();
        }

        // Penampil panorama interaktif (seret = menoleh, roda = zoom)
        function openPanoViewer(equirectCanvas) {
            closePanoViewer();
            const modal = document.getElementById('pano-modal');
            const host = document.getElementById('pano-host');
            modal.classList.remove('hidden');
            const w = host.clientWidth || 800, h = host.clientHeight || 450;
            const r2 = new THREE.WebGLRenderer({ antialias: true });
            r2.setSize(w, h);
            r2.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            host.appendChild(r2.domElement);
            const sc = new THREE.Scene();
            const cam = new THREE.PerspectiveCamera(75, w / h, 0.1, 100);
            const tex = new THREE.CanvasTexture(equirectCanvas);
            const sphereGeo = new THREE.SphereGeometry(50, 64, 32);
            sphereGeo.scale(-1, 1, 1); // lihat dari dalam
            const sphereMat = new THREE.MeshBasicMaterial({ map: tex });
            sc.add(new THREE.Mesh(sphereGeo, sphereMat));
            const v = { yaw: Math.PI / 2, pitch: 0, fov: 75, drag: null }; // awal: menghadap pusat gambar (utara denah)
            const draw = () => {
                cam.fov = v.fov; cam.updateProjectionMatrix();
                cam.rotation.set(v.pitch, v.yaw, 0, 'YXZ');
                r2.render(sc, cam);
            };
            const el = r2.domElement;
            el.style.cursor = 'grab';
            el.addEventListener('pointerdown', e => { v.drag = { x: e.clientX, y: e.clientY, yaw: v.yaw, pitch: v.pitch }; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
            el.addEventListener('pointermove', e => {
                if (!v.drag) return;
                const k = v.fov / h * (Math.PI / 180);
                v.yaw = v.drag.yaw + (e.clientX - v.drag.x) * k;
                v.pitch = Math.max(-1.5, Math.min(1.5, v.drag.pitch + (e.clientY - v.drag.y) * k));
                draw();
            });
            el.addEventListener('pointerup', () => { v.drag = null; el.style.cursor = 'grab'; });
            el.addEventListener('wheel', e => { e.preventDefault(); v.fov = Math.max(30, Math.min(100, v.fov + e.deltaY * 0.05)); draw(); }, { passive: false });
            panoViewer = { canvas: equirectCanvas, renderer: r2, tex, sphereGeo, sphereMat, draw, view: v };
            draw();
        }

        function closePanoViewer() {
            document.getElementById('pano-modal').classList.add('hidden');
            if (!panoViewer) return;
            panoViewer.renderer.dispose();
            panoViewer.tex.dispose(); panoViewer.sphereGeo.dispose(); panoViewer.sphereMat.dispose();
            panoViewer.renderer.domElement.remove();
            panoViewer = null;
        }

        // ----- Walkthrough 360° (video): tur otomatis setinggi mata, berputar 360° di tiap ruangan -----
        let walkthroughJob = null;

        function buildWalkthroughPath() {
            const base = levelBaseY(state.activeLevel);
            const rooms = getRooms().slice();
            const pts = [];
            if (!rooms.length) pts.push(getEyePoint());
            else {
                // urutkan ruangan dengan tetangga terdekat mulai dari ruangan pertama
                let cur = rooms.shift(); pts.push(new THREE.Vector3(cur.cx, base + roomFloorHeight(cur) + 1.6, cur.cy));
                while (rooms.length) {
                    let bi = 0, bd = Infinity;
                    rooms.forEach((r, i) => { const d = Math.hypot(r.cx - cur.cx, r.cy - cur.cy); if (d < bd) { bd = d; bi = i; } });
                    cur = rooms.splice(bi, 1)[0];
                    pts.push(new THREE.Vector3(cur.cx, base + roomFloorHeight(cur) + 1.6, cur.cy));
                }
            }
            return pts;
        }

        async function exportWalkthrough360() {
            toggle360Menu(false);
            if (walkthroughJob) return;
            if (typeof MediaRecorder === 'undefined' || !renderer.domElement.captureStream) {
                showToast('Browser ini tidak mendukung perekaman video. Gunakan Chrome atau Edge terbaru.');
                return;
            }
            const pts = buildWalkthroughPath();
            const SPIN = 6, SPEED = 1.4, FPS = 30;
            // Susun linimasa: putar 360° di tiap titik, lalu berjalan ke titik berikutnya
            const segs = [];
            let yaw = 0;
            pts.forEach((p, i) => {
                segs.push({ type: 'spin', p, yaw0: yaw, dur: SPIN });
                if (i < pts.length - 1) {
                    const q = pts[i + 1], dist = Math.hypot(q.x - p.x, q.z - p.z);
                    const heading = Math.atan2(-(q.x - p.x), -(q.z - p.z)); // yaw kamera menghadap arah jalan
                    segs.push({ type: 'walk', p, q, dur: Math.max(1.5, dist / SPEED), yaw0: yaw, yaw1: heading });
                    yaw = heading;
                }
            });
            let total = segs.reduce((s, g) => s + g.dur, 0);
            if (total > 120) { showToast('Tur terlalu panjang (maks. 2 menit). Kurangi jumlah ruangan.'); return; }

            const dom = renderer.domElement;
            const savedSize = { w: container3d.clientWidth, h: container3d.clientHeight };
            const savedPos = camera.position.clone(), savedTarget = controls.target.clone(), savedAspect = camera.aspect, savedFov = camera.fov, savedSel = state.selectedItem;
            controls.enabled = false;
            state.selectedItem = null;
            sync3DScene();
            renderer.setPixelRatio(1);
            renderer.setSize(1280, 720, false);
            camera.aspect = 16 / 9; camera.fov = 80; camera.near = 0.05; camera.updateProjectionMatrix();
            const grid = scene.children.filter(o => o.isGridHelper); grid.forEach(o => { o.visible = false; });

            const stream = dom.captureStream(FPS);
            // Safari (iPhone/iPad) hanya merekam MP4; Chrome/Edge/Firefox merekam WebM. Pakai yang didukung perangkat.
            const mime = [
                'video/mp4;codecs=avc1.42E01E', 'video/mp4',
                'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'
            ].find(m => MediaRecorder.isTypeSupported(m)) || '';
            const videoExt = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
            const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6e6 } : undefined);
            const chunks = [];
            rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };

            const ov = document.getElementById('record-overlay');
            const bar = document.getElementById('record-bar'), lbl = document.getElementById('record-label');
            ov.classList.remove('hidden');
            walkthroughJob = { cancel: false };

            const poseAt = t => {
                let acc = 0;
                for (const s of segs) {
                    if (t <= acc + s.dur || s === segs[segs.length - 1]) {
                        const k = Math.max(0, Math.min(1, (t - acc) / s.dur));
                        if (s.type === 'spin') return { pos: s.p, yaw: s.yaw0 + k * Math.PI * 2 };
                        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // ease-in-out
                        let dy = s.yaw1 - s.yaw0; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
                        return { pos: new THREE.Vector3().lerpVectors(s.p, s.q, e), yaw: s.yaw0 + dy * Math.min(1, k * 4) };
                    }
                    acc += s.dur;
                }
                const last = segs[segs.length - 1];
                return { pos: last.p, yaw: last.yaw0 };
            };

            await new Promise(resolve => {
                rec.onstop = resolve;
                rec.start(250);
                const t0 = performance.now();
                const frame = () => {
                    const t = (performance.now() - t0) / 1000;
                    if (walkthroughJob.cancel || t >= total) { rec.stop(); return; }
                    const { pos, yaw } = poseAt(t);
                    camera.position.copy(pos);
                    camera.rotation.set(0, yaw, 0, 'YXZ');
                    updateBillboards();
                    renderer.render(scene, camera);
                    bar.style.width = `${Math.round((t / total) * 100)}%`;
                    lbl.textContent = `Merekam walkthrough… ${Math.round(t)} / ${Math.round(total)} dtk`;
                    requestAnimationFrame(frame);
                };
                requestAnimationFrame(frame);
            });

            // Pulihkan tampilan normal
            const cancelled = walkthroughJob.cancel;
            walkthroughJob = null;
            ov.classList.add('hidden');
            grid.forEach(o => { o.visible = true; });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.setSize(savedSize.w || 800, savedSize.h || 600);
            camera.aspect = savedAspect; camera.fov = savedFov; camera.updateProjectionMatrix();
            camera.position.copy(savedPos); controls.target.copy(savedTarget); controls.enabled = true; controls.update();
            state.selectedItem = savedSel;
            sync3DScene();
            resize3D();
            if (cancelled || !chunks.length) { showToast('Perekaman dibatalkan'); return; }
            const blob = new Blob(chunks, { type: (mime || 'video/webm').split(';')[0] });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'ruangku-walkthrough-360.' + videoExt;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 10000);
            showToast(`Video walkthrough disimpan (.${videoExt})`);
        }

        let toastTimer = null;
        function showToast(msg) {
            const box = document.getElementById('toast-box');
            document.getElementById('toast-msg').textContent = msg;
            box.classList.remove('hidden');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => box.classList.add('hidden'), 3000);
        }

        // -------------------- UNDO / REDO HISTORY --------------------
        const historyStack = {
            past: [],
            future: [],
            limit: 40
        };

        function createSnapshot() {
            return JSON.stringify({
                wallColor: state.wallColor,
                floorType: state.floorType,
                levels: state.levels,
                activeLevel: state.activeLevel,
                selectedItem: state.selectedItem
            });
        }

        function applySnapshot(snapStr) {
            const snap = JSON.parse(snapStr);
            state.wallColor = snap.wallColor;
            state.floorType = snap.floorType;
            state.levels = snap.levels && snap.levels.length ? snap.levels : [makeLevel('Lantai 1')];
            state.activeLevel = Math.max(0, Math.min(state.levels.length - 1, snap.activeLevel || 0));
            state.selectedItem = snap.selectedItem || null;

            syncSettingsUI();
            renderLevelMenu();
            setFloorTypeUI(state.floorType);
            updateInspectorUI();
            updateRadialPopupPosition();
            render2D();
            sync3DScene();
            syncHistoryButtons();
        }

        function pushHistory() {
            historyStack.past.push(createSnapshot());
            if (historyStack.past.length > historyStack.limit) {
                historyStack.past.shift();
            }
            historyStack.future = [];
            syncHistoryButtons();
        }

        function undo() {
            if (historyStack.past.length === 0) return;
            const current = createSnapshot();
            const prev = historyStack.past.pop();
            historyStack.future.push(current);
            applySnapshot(prev);
            showToast('Undo dilakukan');
        }

        function redo() {
            if (historyStack.future.length === 0) return;
            const current = createSnapshot();
            const next = historyStack.future.pop();
            historyStack.past.push(current);
            applySnapshot(next);
            showToast('Redo dilakukan');
        }

        function syncHistoryButtons() {
            const uBtn = document.getElementById('btn-undo');
            const rBtn = document.getElementById('btn-redo');
            if (uBtn) uBtn.disabled = historyStack.past.length === 0;
            if (rBtn) rBtn.disabled = historyStack.future.length === 0;
        }

        // -------------------- SVG VECTOR ASSET UPLOAD & PARSING --------------------
        function triggerSVGUpload() {
            const input = document.getElementById('svg-upload-input');
            if (input) input.click();
        }

        // Daftarkan aset SVG ke katalog. Nama dimasukkan lewat textContent (bukan innerHTML) agar aman dari injeksi.
        // kind: furniture | door-front | window-front | door-top | window-top
        //   *-front = SVG tampak depan (ditempel sebagai panel di lubang dinding pada 3D)
        //   *-top   = SVG simbol denah (digambar di 2D menggantikan simbol bawaan)
        //   furniture-sprite = ilustrasi isometrik/tampak depan berwarna (gradasi, CSS) -> panel tegak menghadap kamera di 3D
        const SVG_KINDS = ['furniture-sprite', 'furniture', 'door-front', 'window-front', 'door-top', 'window-top'];
        const SPRITE_M_PER_UNIT = 0.007; // 1 satuan viewBox = 0,7 cm; bisa diubah lewat "Tinggi" di panel properti
        const isSpriteAsset = a => !!a && a.kind === 'furniture-sprite';
        const isSpriteItem = item => !!item.svgAssetId && isSpriteAsset(CUSTOM_SVG_ASSETS[item.svgAssetId]);

        // Ukuran bawaan SVG (dari viewBox, atau width/height)
        function svgIntrinsicSize(svgText) {
            try {
                const el = new DOMParser().parseFromString(svgText, 'image/svg+xml').documentElement;
                const vb = (el.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
                if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) return { w: vb[2], h: vb[3] };
                const w = parseFloat(el.getAttribute('width')), h = parseFloat(el.getAttribute('height'));
                if (w > 0 && h > 0) return { w, h };
            } catch (_e) { /* abaikan */ }
            return { w: 100, h: 100 };
        }
        const svgKindOpeningType = kind => kind.startsWith('door') ? 'door' : kind.startsWith('window') ? 'window' : null;
        const svgKindView = kind => kind.endsWith('-front') ? 'front' : kind.endsWith('-top') ? 'top' : null;

        // Daftarkan aset SVG ke katalog. Nama dimasukkan lewat textContent (bukan innerHTML) agar aman dari injeksi.
        function registerSVGAsset(assetKey, name, svgText, kind = 'furniture') {
            if (CUSTOM_SVG_ASSETS[assetKey]) return;
            if (!SVG_KINDS.includes(kind)) kind = 'furniture';
            const size = svgIntrinsicSize(svgText);
            CUSTOM_SVG_ASSETS[assetKey] = { name, svgText, kind, aspect: size.w / size.h };
            const openingType = svgKindOpeningType(kind);
            let dimLabel = '1.4m × 1.0m';
            if (kind === 'furniture-sprite') {
                // Tinggi gambar = tinggi viewBox x skala; jejak lantai (2D) ditaksir dari lebar gambar
                const ph = size.h * SPRITE_M_PER_UNIT, pw = size.w * SPRITE_M_PER_UNIT;
                const fw = Math.max(0.3, Math.round(pw * 0.75 * 20) / 20);
                const fd = Math.max(0.3, Math.round(pw * 0.6 * 20) / 20);
                FURNITURE_CATALOG[assetKey] = {
                    name, width: fw, depth: fd, height: Math.round(ph * 20) / 20, elevation: 0, color: '#06b6d4', svgAssetId: assetKey
                };
                dimLabel = `${fw.toFixed(2)}m × ${fd.toFixed(2)}m`;
            } else if (!openingType) {
                FURNITURE_CATALOG[assetKey] = {
                    name, width: 1.4, depth: 1.0, height: 0.45, elevation: 0, color: '#06b6d4', svgAssetId: assetKey
                };
            }
            const grid = document.getElementById(openingType ? 'opening-catalog-grid' : 'furniture-catalog-grid');
            if (!grid) return;
            if (openingType) document.getElementById('opening-svg-section').classList.remove('hidden');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.onclick = () => openingType ? useOpeningAsset(assetKey) : addFurniture(assetKey);
            btn.className = 'flex flex-col items-center p-2.5 rounded-xl bg-cyan-950/35 hover:bg-slate-800 border border-cyan-500/40 transition text-center group';
            const mk = (cls, text) => { const s = document.createElement('span'); s.className = cls; s.textContent = text; return s; };
            btn.append(
                mk('text-xs font-bold text-cyan-300 mb-1', openingType === 'door' ? 'SVG Pintu' : openingType === 'window' ? 'SVG Jendela' : 'SVG'),
                mk('text-xs font-medium text-slate-200 truncate w-full', name),
                mk('text-[10px] text-slate-400', openingType ? (svgKindView(kind) === 'front' ? 'tampak depan' : 'simbol denah') : dimLabel)
            );
            grid.appendChild(btn);
        }

        // Pasang aset SVG pintu/jendela: ganti gaya bukaan terpilih, atau jadikan gaya untuk bukaan yang dipasang berikutnya
        function useOpeningAsset(assetKey) {
            const asset = CUSTOM_SVG_ASSETS[assetKey];
            if (!asset) return;
            const type = svgKindOpeningType(asset.kind);
            const sel = state.selectedItem?.category === 'opening' ? state.openings.find(o => o.id === state.selectedItem.id) : null;
            if (sel && sel.type === type) {
                pushHistory();
                sel.svgAssetId = assetKey;
                updateInspectorUI(); render2D(); sync3DScene();
                showToast(`Gaya "${asset.name}" dipakai pada ${type === 'door' ? 'pintu' : 'jendela'} terpilih`);
                return;
            }
            setTool(type, true);
            state.pendingOpeningAsset = assetKey;
            showToast(`Klik dinding untuk memasang ${type === 'door' ? 'pintu' : 'jendela'} "${asset.name}"`);
        }

        function setSelectedOpeningStyle(style) {
            const op = state.selectedItem?.category === 'opening' ? state.openings.find(o => o.id === state.selectedItem.id) : null;
            if (!op || !OPENING_STYLES[op.type][style]) return;
            pushHistory();
            op.style = style;
            op.svgAssetId = null; // memilih model bawaan menggantikan gaya SVG
            updateInspectorUI(); render2D(); sync3DScene();
        }

        function setSelectedOpeningAsset(assetKey) {
            const op = state.selectedItem?.category === 'opening' ? state.openings.find(o => o.id === state.selectedItem.id) : null;
            if (!op) return;
            pushHistory();
            op.svgAssetId = (assetKey && CUSTOM_SVG_ASSETS[assetKey]) ? assetKey : null;
            render2D(); sync3DScene();
        }

        function handleSVGUpload(event) {
            const files = Array.from(event.target.files || []);
            event.target.value = '';
            if (!files.length) return;
            const kindSel = document.getElementById('svg-kind');
            const kind = kindSel && SVG_KINDS.includes(kindSel.value) ? kindSel.value : 'furniture';
            files.slice(0, 20).forEach(file => {
                if (file.size > 5 * 1024 * 1024) { showToast(`"${file.name}" terlalu besar (maks 5 MB)`); return; }
                const reader = new FileReader();
                reader.onload = function (e) {
                    const svgText = String(e.target.result || '');
                    if (!svgText.includes('<svg')) {
                        showToast(`"${file.name}" bukan SVG yang valid`);
                        return;
                    }
                    const cleanName = file.name.replace(/\.svg$/i, '').slice(0, 18) || 'Aset SVG';
                    const assetKey = 'svg_' + uid();
                    registerSVGAsset(assetKey, cleanName, svgText, kind);
                    if (svgKindOpeningType(kind)) {
                        if (files.length === 1) useOpeningAsset(assetKey);
                        else showToast(`Aset "${cleanName}" ditambahkan ke katalog pintu & jendela`);
                    } else if (files.length === 1) {
                        addFurniture(assetKey);
                        showToast(`Aset vektor "${cleanName}" siap di 2D & 3D`);
                    } else {
                        showToast(`Aset "${cleanName}" ditambahkan ke katalog`);
                    }
                };
                reader.readAsText(file);
            });
        }

        // Beri ukuran piksel eksplisit pada SVG (supaya <img>/tekstur punya dimensi), pertahankan rasio viewBox
        function svgWithSize(svgText, px = 512) {
            try {
                const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
                const el = doc.documentElement;
                if (!el || el.nodeName.toLowerCase() !== 'svg') return svgText;
                let w = 1, h = 1;
                const vb = (el.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
                if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) { w = vb[2]; h = vb[3]; }
                else {
                    const aw = parseFloat(el.getAttribute('width')), ah = parseFloat(el.getAttribute('height'));
                    if (aw > 0 && ah > 0) { w = aw; h = ah; el.setAttribute('viewBox', `0 0 ${aw} ${ah}`); }
                }
                const pw = w >= h ? px : Math.round(px * w / h);
                const ph = w >= h ? Math.round(px * h / w) : px;
                el.setAttribute('width', pw);
                el.setAttribute('height', ph);
                return new XMLSerializer().serializeToString(el);
            } catch (_e) {
                return svgText;
            }
        }

        const OPENING_IMG_CACHE = {};
        // Gambar mentah (tanpa pewarnaan) untuk aset pintu/jendela; render ulang 2D/3D saat termuat
        function getOpeningImage(assetKey) {
            const asset = CUSTOM_SVG_ASSETS[assetKey];
            if (!asset) return null;
            if (!OPENING_IMG_CACHE[assetKey]) {
                const img = new Image();
                img.onload = () => {
                    const tex = OPENING_IMG_CACHE[assetKey].tex;
                    if (tex) tex.needsUpdate = true;
                    render2D();
                };
                img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgWithSize(asset.svgText, 1024));
                OPENING_IMG_CACHE[assetKey] = { img, tex: null };
            }
            return OPENING_IMG_CACHE[assetKey];
        }

        function getOpeningTexture(assetKey) {
            const entry = getOpeningImage(assetKey);
            if (!entry) return null;
            if (!entry.tex) {
                entry.tex = new THREE.Texture(entry.img);
                entry.tex.needsUpdate = true;
            }
            return entry.tex;
        }

        function getColoredSVGImage(svgText, hexColor) {
            const cacheKey = `${hexColor}::${svgText.length}::${svgText.slice(0, 80)}`;
            if (SVG_IMAGE_CACHE[cacheKey]) return SVG_IMAGE_CACHE[cacheKey];

            let tinted = svgText;
            if (!/width=/i.test(tinted)) {
                tinted = tinted.replace(/<svg/i, '<svg width="256" height="256"');
            }
            tinted = tinted.replace(/fill="(?!none)[^"]*"/gi, `fill="${hexColor}"`);

            const img = new Image();
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(tinted);
            img.onload = () => render2D();
            SVG_IMAGE_CACHE[cacheKey] = img;
            return img;
        }

        function parseSVGShapesForExtrude(svgText) {
            const shapes = [];
            try {
                const parser = new DOMParser();
                const doc = parser.parseFromString(svgText, 'image/svg+xml');
                const svgEl = doc.querySelector('svg');
                const viewBox = svgEl ? svgEl.getAttribute('viewBox') : null;
                let vbW = 100, vbH = 100, vbX = 0, vbY = 0;
                if (viewBox) {
                    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
                    if (parts.length === 4 && parts.every(n => !Number.isNaN(n))) {
                        [vbX, vbY, vbW, vbH] = parts;
                    }
                }

                doc.querySelectorAll('rect').forEach(r => {
                    const rx = parseFloat(r.getAttribute('x') || '0');
                    const ry = parseFloat(r.getAttribute('y') || '0');
                    const rw = parseFloat(r.getAttribute('width') || '0');
                    const rh = parseFloat(r.getAttribute('height') || '0');
                    if (rw > 0 && rh > 0) {
                        const s = new THREE.Shape();
                        s.moveTo(rx, ry);
                        s.lineTo(rx + rw, ry);
                        s.lineTo(rx + rw, ry + rh);
                        s.lineTo(rx, ry + rh);
                        s.closePath();
                        shapes.push(s);
                    }
                });

                doc.querySelectorAll('circle').forEach(c => {
                    const cx = parseFloat(c.getAttribute('cx') || '0');
                    const cy = parseFloat(c.getAttribute('cy') || '0');
                    const rad = parseFloat(c.getAttribute('r') || '0');
                    if (rad > 0) {
                        const s = new THREE.Shape();
                        s.absarc(cx, cy, rad, 0, Math.PI * 2, false);
                        shapes.push(s);
                    }
                });

                doc.querySelectorAll('polygon, polyline').forEach(poly => {
                    const ptsAttr = poly.getAttribute('points') || '';
                    const nums = ptsAttr.trim().split(/[\s,]+/).map(Number).filter(n => !Number.isNaN(n));
                    if (nums.length >= 4) {
                        const s = new THREE.Shape();
                        s.moveTo(nums[0], nums[1]);
                        for (let i = 2; i < nums.length - 1; i += 2) {
                            s.lineTo(nums[i], nums[i + 1]);
                        }
                        s.closePath();
                        shapes.push(s);
                    }
                });

                if (shapes.length === 0) {
                    const fallback = new THREE.Shape();
                    fallback.moveTo(vbX, vbY);
                    fallback.lineTo(vbX + vbW, vbY);
                    fallback.lineTo(vbX + vbW, vbY + vbH);
                    fallback.lineTo(vbX, vbY + vbH);
                    fallback.closePath();
                    shapes.push(fallback);
                }

                return { shapes, vbX, vbY, vbW: Math.max(1, vbW), vbH: Math.max(1, vbH) };
            } catch (_err) {
                const fallback = new THREE.Shape();
                fallback.moveTo(-50, -50);
                fallback.lineTo(50, -50);
                fallback.lineTo(50, 50);
                fallback.lineTo(-50, 50);
                fallback.closePath();
                return { shapes: [fallback], vbX: -50, vbY: -50, vbW: 100, vbH: 100 };
            }
        }

        // -------------------- 2D CANVAS ENGINE --------------------
        const canvas2d = document.getElementById('canvas2d');
        const ctx = canvas2d.getContext('2d');
        const view2D = {
            offsetX: 0,
            offsetY: 0,
            scale: 55,
            isPanning: false,
            isDraggingObj: false,
            dragMoved: false,
            dragOffset: { x: 0, y: 0 },
            dragEndpoint: null,
            lastMouse: { x: 0, y: 0 }
        };

        function resizeCanvas2D() {
            const parent = canvas2d.parentElement;
            if (!parent || parent.clientWidth === 0) return;
            canvas2d.width = parent.clientWidth;
            canvas2d.height = parent.clientHeight;
            if (view2D.offsetX === 0 && view2D.offsetY === 0) {
                view2D.offsetX = canvas2d.width / 2;
                view2D.offsetY = canvas2d.height / 2;
            }
            render2D();
        }

        function screenToWorld(sx, sy) {
            return {
                x: (sx - view2D.offsetX) / view2D.scale,
                y: (sy - view2D.offsetY) / view2D.scale
            };
        }

        function worldToScreen(wx, wy) {
            return {
                x: wx * view2D.scale + view2D.offsetX,
                y: wy * view2D.scale + view2D.offsetY
            };
        }

        // ignoreIds: id dinding yang sedang digeser (tidak boleh menangkap dirinya sendiri); step: kisi (m)
        function getSnappedPoint(wx, wy, ignoreIds, gridStep = 0.5) {
            const snapThreshold = 0.25;
            for (const w of state.walls) {
                if (ignoreIds && ignoreIds.has(w.id)) continue;
                if (Math.hypot(w.x1 - wx, w.y1 - wy) < snapThreshold) return { x: w.x1, y: w.y1, snappedToWall: true };
                if (Math.hypot(w.x2 - wx, w.y2 - wy) < snapThreshold) return { x: w.x2, y: w.y2, snappedToWall: true };
            }
            if (state.activeLevel > 0) { // tangkap juga titik ujung dinding lantai di bawahnya
                for (const w of state.levels[state.activeLevel - 1].walls) {
                    if (Math.hypot(w.x1 - wx, w.y1 - wy) < snapThreshold) return { x: w.x1, y: w.y1, snappedToWall: true };
                    if (Math.hypot(w.x2 - wx, w.y2 - wy) < snapThreshold) return { x: w.x2, y: w.y2, snappedToWall: true };
                }
            }
            const step = gridStep;
            return {
                x: Math.round(wx / step) * step,
                y: Math.round(wy / step) * step,
                snappedToWall: false
            };
        }

        // -------------------- EDIT GEOMETRI: SUDUT, DINDING, RUANGAN --------------------
        // Semua ujung dinding di titik (x, y) (sudut yang dipakai bersama beberapa dinding)
        function endpointsNear(x, y) {
            const out = [];
            for (const w of state.walls) {
                if (Math.hypot(w.x1 - x, w.y1 - y) < WALL_TOL) out.push({ wall: w, end: 'start' });
                if (Math.hypot(w.x2 - x, w.y2 - y) < WALL_TOL) out.push({ wall: w, end: 'end' });
            }
            return out;
        }

        function setEndpoint(item, x, y) {
            if (item.end === 'start') { item.wall.x1 = x; item.wall.y1 = y; } else { item.wall.x2 = x; item.wall.y2 = y; }
        }

        function segIntersects(a, b) {
            const r1x = a.x2 - a.x1, r1y = a.y2 - a.y1, r2x = b.x2 - b.x1, r2y = b.y2 - b.y1;
            const den = r1x * r2y - r1y * r2x;
            if (Math.abs(den) < 1e-9) return false;
            const t = ((b.x1 - a.x1) * r2y - (b.y1 - a.y1) * r2x) / den;
            const u = ((b.x1 - a.x1) * r1y - (b.y1 - a.y1) * r1x) / den;
            return t >= 0 && t <= 1 && u >= 0 && u <= 1;
        }

        // Himpunan dinding yang saling tersambung (satu "bangunan") dari dinding awal
        function wallComponent(startWall) {
            const comp = new Set([startWall]);
            const queue = [startWall];
            const near = (a, b) => {
                const pa = [[a.x1, a.y1], [a.x2, a.y2]], pb = [[b.x1, b.y1], [b.x2, b.y2]];
                for (const p of pa) for (const q of pb) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < WALL_TOL) return true;
                return segIntersects(a, b) || pa.some(p => projectPointOnWall(p[0], p[1], b).dist < WALL_TOL) || pb.some(p => projectPointOnWall(p[0], p[1], a).dist < WALL_TOL);
            };
            while (queue.length) {
                const cur = queue.pop();
                for (const w of state.walls) if (!comp.has(w) && near(cur, w)) { comp.add(w); queue.push(w); }
            }
            return comp;
        }

        // "Magnet": geser sekumpulan titik agar menempel ke ujung / badan dinding lain (di luar himpunan yang digeser)
        function magnetCorrection(points, movingWalls) {
            const TH = 0.3;
            let best = null;
            for (const p of points) {
                for (const w of state.walls) {
                    if (movingWalls.has(w)) continue;
                    for (const q of [[w.x1, w.y1], [w.x2, w.y2]]) {
                        const d = Math.hypot(q[0] - p.x, q[1] - p.y);
                        if (d < TH && (!best || d < best.d)) best = { d, dx: q[0] - p.x, dy: q[1] - p.y };
                    }
                }
            }
            if (best) return best;
            for (const p of points) { // tidak ada ujung terdekat: tempel ke badan dinding (sambungan T)
                for (const w of state.walls) {
                    if (movingWalls.has(w)) continue;
                    const pr = projectPointOnWall(p.x, p.y, w);
                    if (pr.dist < 0.2 && pr.t > 0.02 && pr.t < 0.98 && (!best || pr.dist < best.d)) best = { d: pr.dist, dx: pr.x - p.x, dy: pr.y - p.y };
                }
            }
            return best;
        }

        // Setelah ruangan/dinding dilepas: dinding yang berimpit sempurna dengan dinding lain disatukan
        // (pintu/jendelanya dipindah), supaya dinding bersama hanya satu.
        function mergeCoincidentWalls(movedWalls) {
            let merged = 0;
            for (const a of [...movedWalls]) {
                const b = state.walls.find(w => w !== a && !movedWalls.has(w) && (
                    (Math.hypot(w.x1 - a.x1, w.y1 - a.y1) < 0.06 && Math.hypot(w.x2 - a.x2, w.y2 - a.y2) < 0.06) ||
                    (Math.hypot(w.x1 - a.x2, w.y1 - a.y2) < 0.06 && Math.hypot(w.x2 - a.x1, w.y2 - a.y1) < 0.06)));
                if (!b) continue;
                const reversed = Math.hypot(b.x1 - a.x2, b.y1 - a.y2) < 0.06;
                state.openings = state.openings.filter(o => {
                    if (o.wallId !== a.id) return true;
                    const t = reversed ? 1 - o.t : o.t;
                    const probe = { ...o, wallId: b.id };
                    if (openingOverlaps(probe, t)) return false; // bentrok dengan bukaan yang sudah ada: dibuang
                    o.wallId = b.id; o.t = t;
                    return true;
                });
                state.walls = state.walls.filter(w => w !== a);
                movedWalls.delete(a);
                merged++;
            }
            return merged;
        }

        function projectPointOnWall(px, py, wall) {
            const dx = wall.x2 - wall.x1;
            const dy = wall.y2 - wall.y1;
            const lenSq = dx * dx + dy * dy;
            if (lenSq === 0) return { t: 0.5, dist: Math.hypot(px - wall.x1, py - wall.y1), x: wall.x1, y: wall.y1 };
            let t = ((px - wall.x1) * dx + (py - wall.y1) * dy) / lenSq;
            t = Math.max(0, Math.min(1, t));
            const projX = wall.x1 + t * dx;
            const projY = wall.y1 + t * dy;
            return {
                t,
                dist: Math.hypot(px - projX, py - projY),
                x: projX,
                y: projY
            };
        }

        function render2D() {
            const w = canvas2d.width;
            const h = canvas2d.height;
            ctx.clearRect(0, 0, w, h);

            // 1. Grid
            const topLeft = screenToWorld(0, 0);
            const bottomRight = screenToWorld(w, h);
            const startX = Math.floor(topLeft.x * 2) / 2;
            const endX = Math.ceil(bottomRight.x * 2) / 2;
            const startY = Math.floor(topLeft.y * 2) / 2;
            const endY = Math.ceil(bottomRight.y * 2) / 2;

            for (let gx = startX; gx <= endX; gx += 0.5) {
                const sx = worldToScreen(gx, 0).x;
                const isMajor = Math.abs(gx % 1) < 0.01;
                ctx.strokeStyle = isMajor ? 'rgba(51, 65, 85, 0.55)' : 'rgba(30, 41, 59, 0.45)';
                ctx.lineWidth = isMajor ? 1 : 0.6;
                ctx.beginPath();
                ctx.moveTo(sx, 0);
                ctx.lineTo(sx, h);
                ctx.stroke();
            }

            for (let gy = startY; gy <= endY; gy += 0.5) {
                const sy = worldToScreen(0, gy).y;
                const isMajor = Math.abs(gy % 1) < 0.01;
                ctx.strokeStyle = isMajor ? 'rgba(51, 65, 85, 0.55)' : 'rgba(30, 41, 59, 0.45)';
                ctx.lineWidth = isMajor ? 1 : 0.6;
                ctx.beginPath();
                ctx.moveTo(0, sy);
                ctx.lineTo(w, sy);
                ctx.stroke();
            }

            if (window.rkDrawUnderlay) window.rkDrawUnderlay(ctx); // denah acuan (gambar) di bawah dinding

            // 1b. Bayangan dinding lantai di bawahnya sebagai acuan menggambar
            if (state.activeLevel > 0) {
                withLevel(state.activeLevel - 1, () => {
                    ctx.save();
                    ctx.globalAlpha = 0.3;
                    ctx.strokeStyle = '#94a3b8';
                    ctx.lineCap = 'square';
                    ctx.lineWidth = Math.max(4, state.wallThickness * view2D.scale);
                    for (const w of state.walls) {
                        const a = worldToScreen(w.x1, w.y1), b = worldToScreen(w.x2, w.y2);
                        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                    }
                    ctx.restore();
                });
            }

            // 2. Area Lantai per ruangan (poligon tertutup) + luas
            const rooms = getRooms();
            const selRoom = selectedRoom();
            for (const room of rooms) {
                const ft = roomFloorType(room);
                ctx.save();
                ctx.fillStyle = ({ wood: 'rgba(180, 130, 80, 0.16)', walnut: 'rgba(110, 70, 45, 0.22)', parquet: 'rgba(190, 140, 90, 0.18)', tile: 'rgba(226, 232, 240, 0.10)', marble: 'rgba(245, 245, 240, 0.16)', marble_black: 'rgba(30, 30, 40, 0.30)', terrazzo: 'rgba(225, 215, 200, 0.16)' })[ft] || 'rgba(100, 116, 139, 0.16)';
                ctx.beginPath();
                room.pts.forEach((p, i) => {
                    const s = worldToScreen(p.x, p.y);
                    if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
                });
                ctx.closePath();
                ctx.fill();
                const floorTexKey = roomFloorTex(room);
                if (floorTexKey) { // pola lantai dari gambar pengguna
                    const te = getTexEntry(floorTexKey);
                    if (te && te.img.complete && te.img.naturalWidth > 0) {
                        const pat = ctx.createPattern(te.img, 'repeat');
                        const sc = (CUSTOM_TEXTURES[floorTexKey].tile || 1) * view2D.scale / te.img.naturalWidth;
                        pat.setTransform(new DOMMatrix().translate(view2D.offsetX, view2D.offsetY).scale(sc));
                        ctx.globalAlpha = 0.8;
                        ctx.fillStyle = pat;
                        ctx.fill();
                        ctx.globalAlpha = 1;
                    }
                }
                if (room === selRoom) {
                    ctx.strokeStyle = '#22d3ee';
                    ctx.lineWidth = 2.5;
                    ctx.setLineDash([8, 5]);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // 3. Furnitur
            // Urutan gambar: karpet paling bawah, furnitur, lalu atap (menutupi) paling atas
            const drawRank = it => (it.type === 'rug' || isGroundCover(it)) ? 0 : isRoofItem(it) ? 2 : 1;
            const sortedFurniture = [...state.furniture].sort((a, b) => drawRank(a) - drawRank(b));
            for (const item of sortedFurniture) {
                const pos = worldToScreen(item.x, item.y);
                const pw = item.width * view2D.scale;
                const pd = item.depth * view2D.scale;
                const isSelected = state.selectedItem?.category === 'furniture' && state.selectedItem?.id === item.id;

                ctx.save();
                ctx.translate(pos.x, pos.y);
                ctx.rotate((item.rotation * Math.PI) / 180);
                if (item.mirror) ctx.scale(-1, 1);

                if (!isRoofItem(item) && !isFenceItem(item)) {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
                    ctx.fillRect(-pw / 2 + 3, -pd / 2 + 3, pw, pd);
                }

                ctx.fillStyle = item.type === 'rug' ? 'rgba(14, 116, 144, 0.35)' : item.color;
                ctx.strokeStyle = isSelected ? '#22d3ee' : '#94a3b8';
                ctx.lineWidth = isSelected ? 2.5 : 1.2;

                if (isRoofItem(item)) {
                    drawRoof2D(item, pw, pd, isSelected);
                } else if (isStairsItem(item)) {
                    drawStairs2D(item, pw, pd, isSelected);
                } else if (isFixtureItem(item)) {
                    drawFixture2D(item, pw, pd, isSelected);
                } else if (isFenceItem(item)) {
                    drawFence2D(item, pw, pd, isSelected);
                } else if (item.type === 'plant') {
                    ctx.beginPath();
                    ctx.arc(0, 0, pw / 2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                } else if (isSpriteItem(item)) {
                    // Jejak lantai (kotak) + ilustrasi di tengahnya, selalu tegak walau furnitur diputar
                    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
                    ctx.beginPath();
                    ctx.roundRect(-pw / 2, -pd / 2, pw, pd, 4);
                    ctx.fill();
                    ctx.stroke();
                    const entry = getOpeningImage(item.svgAssetId);
                    if (entry && entry.img.complete && entry.img.naturalWidth > 0) {
                        const box = Math.max(pw, pd) * 1.15;
                        const asp = CUSTOM_SVG_ASSETS[item.svgAssetId].aspect || 1;
                        const iw = asp >= 1 ? box : box * asp, ih = asp >= 1 ? box / asp : box;
                        ctx.save();
                        ctx.rotate(-(item.rotation * Math.PI) / 180);
                        ctx.drawImage(entry.img, -iw / 2, -ih / 2, iw, ih);
                        ctx.restore();
                    }
                } else if (item.svgAssetId && CUSTOM_SVG_ASSETS[item.svgAssetId]) {
                    const svgImg = getColoredSVGImage(CUSTOM_SVG_ASSETS[item.svgAssetId].svgText, item.color);
                    if (svgImg.complete && svgImg.naturalWidth > 0) {
                        ctx.drawImage(svgImg, -pw / 2, -pd / 2, pw, pd);
                    } else {
                        ctx.beginPath();
                        ctx.roundRect(-pw / 2, -pd / 2, pw, pd, 4);
                        ctx.fill();
                    }
                    ctx.stroke();
                } else {
                    ctx.beginPath();
                    ctx.roundRect(-pw / 2, -pd / 2, pw, pd, 4);
                    ctx.fill();
                    ctx.stroke();

                    if (item.type !== 'rug' && item.type !== 'table') {
                        ctx.fillStyle = 'rgba(255,255,255,0.22)';
                        ctx.fillRect(-pw / 2 + 3, -pd / 2 + 2, pw - 6, Math.min(8, pd * 0.2));
                    }
                }

                if (view2D.scale > 35 && !isSpriteItem(item) && !/^(lamp_|elec_)/.test(item.type)) { // simbol kecil tidak diberi teks
                    ctx.fillStyle = '#f8fafc';
                    ctx.font = '500 10px Inter, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(item.name.split(' ')[0], 0, 0);
                }

                if (isSelected) {
                    ctx.strokeStyle = '#38bdf8';
                    ctx.setLineDash([4, 3]);
                    ctx.strokeRect(-pw / 2 - 4, -pd / 2 - 4, pw + 8, pd + 8);
                }

                ctx.restore();
            }

            // 4a. Dinding lengkung: seluruh potongan satu kelompok digambar sebagai satu garis utuh (tanpa sambungan terlihat)
            const curveGroups = {};
            state.walls.forEach(w => { if (w.grp) (curveGroups[w.grp] = curveGroups[w.grp] || []).push(w); });
            Object.values(curveGroups).forEach(list => {
                const selId = state.selectedItem?.category === 'wall' ? state.selectedItem.id : null;
                const isSel = !!selId && list.some(w => w.id === selId);
                const thickPx = Math.max(6, wallThick(list[0]) * view2D.scale);
                ctx.save();
                if (list.every(w => w.hidden)) { ctx.globalAlpha = 0.4; ctx.setLineDash([8, 6]); }
                ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                [[isSel ? '#38bdf8' : '#e2e8f0', thickPx], [isSel ? '#0284c7' : '#475569', thickPx - 4]].forEach(([col, lw]) => {
                    ctx.strokeStyle = col; ctx.lineWidth = lw;
                    ctx.beginPath();
                    list.forEach(w => { const a = worldToScreen(w.x1, w.y1), b = worldToScreen(w.x2, w.y2); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); });
                    ctx.stroke();
                });
                ctx.restore();
            });

            // 4. Dinding & Label Ukuran
            for (const wall of state.walls) {
                if (wall.grp) continue; // sudah digambar sebagai lengkung di atas
                const p1 = worldToScreen(wall.x1, wall.y1);
                const p2 = worldToScreen(wall.x2, wall.y2);
                const isSelected = state.selectedItem?.category === 'wall' && state.selectedItem?.id === wall.id;
                const thickPx = Math.max(6, wallThick(wall) * view2D.scale);

                ctx.save();
                if (wall.hidden) { ctx.globalAlpha = 0.4; ctx.setLineDash([8, 6]); } // dinding disembunyikan di 3D
                ctx.lineCap = 'square';
                ctx.strokeStyle = isSelected ? '#38bdf8' : '#e2e8f0';
                ctx.lineWidth = thickPx;
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();

                ctx.strokeStyle = isSelected ? '#0284c7' : '#475569';
                ctx.lineWidth = thickPx - 4;
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();

                (wall.grp && !isSelected ? [] : [p1, p2]).forEach(pt => {
                    ctx.fillStyle = isSelected ? '#22d3ee' : '#94a3b8';
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                });

                const lengthM = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
                if (lengthM > 0.2 && (!wall.grp || isSelected)) { // potongan lengkung: label hanya saat dipilih
                    const midX = (p1.x + p2.x) / 2;
                    const midY = (p1.y + p2.y) / 2;
                    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

                    ctx.save();
                    ctx.translate(midX, midY);
                    let textAngle = angle;
                    if (textAngle > Math.PI / 2 || textAngle < -Math.PI / 2) textAngle += Math.PI;
                    ctx.rotate(textAngle);

                    const label = `${lengthM.toFixed(2)} m`;
                    ctx.font = '600 10px Inter, sans-serif';
                    const tw = ctx.measureText(label).width + 8;
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
                    ctx.fillRect(-tw / 2, -22, tw, 15);
                    ctx.fillStyle = '#38bdf8';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(label, 0, -14.5);
                    ctx.restore();
                }
                ctx.restore();
            }

            // 5. Pintu & Jendela
            for (const op of state.openings) {
                const wall = state.walls.find(w => w.id === op.wallId);
                if (!wall) continue;
                const wx = wall.x1 + (wall.x2 - wall.x1) * op.t;
                const wy = wall.y1 + (wall.y2 - wall.y1) * op.t;
                const pos = worldToScreen(wx, wy);
                const angle = Math.atan2(wall.y2 - wall.y1, wall.x2 - wall.x1);
                const opWidthPx = op.width * view2D.scale;
                const thickPx = Math.max(8, wallThick(wall) * view2D.scale + 2);
                const isSelected = state.selectedItem?.category === 'opening' && state.selectedItem?.id === op.id;
                const swingSign = op.flip ? 1 : -1;

                ctx.save();
                ctx.translate(pos.x, pos.y);
                ctx.rotate(angle);

                ctx.fillStyle = '#0b1120';
                ctx.fillRect(-opWidthPx / 2, -thickPx / 2, opWidthPx, thickPx);

                const svgAsset = op.svgAssetId ? CUSTOM_SVG_ASSETS[op.svgAssetId] : null;
                const topEntry = svgAsset && svgKindView(svgAsset.kind) === 'top' ? getOpeningImage(op.svgAssetId) : null;
                if (topEntry && topEntry.img.complete && topEntry.img.naturalWidth > 0) {
                    // Simbol denah dari SVG pengguna (pintu: ayunan ke sisi sesuai arah bukaan)
                    if (op.type === 'door') {
                        ctx.drawImage(topEntry.img, -opWidthPx / 2, swingSign < 0 ? -opWidthPx : 0, opWidthPx, opWidthPx);
                    } else {
                        ctx.drawImage(topEntry.img, -opWidthPx / 2, -thickPx / 2, opWidthPx, thickPx);
                    }
                    if (isSelected) {
                        ctx.strokeStyle = '#22d3ee';
                        ctx.lineWidth = 2;
                        ctx.setLineDash([4, 3]);
                        ctx.strokeRect(-opWidthPx / 2, op.type === 'door' ? (swingSign < 0 ? -opWidthPx : 0) : -thickPx / 2, opWidthPx, op.type === 'door' ? opWidthPx : thickPx);
                    }
                } else if (op.type === 'door') {
                    const dst = op.style || 'single';
                    ctx.strokeStyle = isSelected ? '#22d3ee' : (op.frameColor || '#f59e0b');
                    ctx.lineWidth = 2;
                    if (dst === 'folding') {
                        // pintu lipat: garis zig-zag melintang bukaan
                        const n = op.width < 1.3 ? 2 : 4;
                        const step = opWidthPx / n, amp = Math.max(3, thickPx * 0.45);
                        ctx.beginPath();
                        ctx.moveTo(-opWidthPx / 2, 0);
                        for (let i = 1; i <= n; i++) ctx.lineTo(-opWidthPx / 2 + step * i, i % 2 ? swingSign * amp : 0);
                        ctx.stroke();
                    } else if (dst === 'sliding') {
                        // dua daun geser sejajar dinding (saling menumpuk)
                        const half = thickPx / 2 - 1;
                        ctx.strokeRect(-opWidthPx / 2, -half, opWidthPx * 0.55, half);
                        ctx.strokeRect(-opWidthPx / 2 + opWidthPx * 0.45, 0, opWidthPx * 0.55, half);
                    } else if (dst === 'double' || dst === 'archdouble') {
                        const r = opWidthPx / 2;
                        ctx.beginPath();
                        ctx.moveTo(-r, 0); ctx.lineTo(-r, swingSign * r);
                        ctx.moveTo(r, 0); ctx.lineTo(r, swingSign * r);
                        ctx.stroke();
                        ctx.setLineDash([3, 3]);
                        ctx.beginPath();
                        if (swingSign < 0) {
                            ctx.arc(-r, 0, r, -Math.PI / 2, 0);
                            ctx.moveTo(0, 0);
                            ctx.arc(r, 0, r, Math.PI, Math.PI * 1.5);
                        } else {
                            ctx.arc(-r, 0, r, 0, Math.PI / 2);
                            ctx.moveTo(0, 0);
                            ctx.arc(r, 0, r, Math.PI / 2, Math.PI);
                        }
                        ctx.stroke();
                    } else {
                        // Engsel di kiri (bawaan) atau kanan (op.mirror); ayunan ke dalam/luar mengikuti op.flip
                        const mir = !!op.mirror;
                        const hx = mir ? opWidthPx / 2 : -opWidthPx / 2;
                        ctx.beginPath();
                        ctx.moveTo(hx, 0);
                        ctx.lineTo(hx, swingSign * opWidthPx);
                        ctx.stroke();

                        ctx.setLineDash([3, 3]);
                        ctx.beginPath();
                        if (!mir) {
                            if (swingSign < 0) ctx.arc(hx, 0, opWidthPx, -Math.PI / 2, 0);
                            else ctx.arc(hx, 0, opWidthPx, 0, Math.PI / 2);
                        } else {
                            if (swingSign < 0) ctx.arc(hx, 0, opWidthPx, Math.PI, Math.PI * 1.5);
                            else ctx.arc(hx, 0, opWidthPx, Math.PI / 2, Math.PI);
                        }
                        ctx.stroke();
                        if (dst === 'glass') { // pintu kaca: daun digaris ganda
                            ctx.setLineDash([]);
                            ctx.beginPath();
                            ctx.moveTo(hx + (mir ? -3 : 3), 0);
                            ctx.lineTo(hx + (mir ? -3 : 3), swingSign * opWidthPx);
                            ctx.stroke();
                        }
                    }
                } else {
                    const wst = op.style || 'single';
                    ctx.strokeStyle = isSelected ? '#22d3ee' : (op.frameColor || '#38bdf8');
                    ctx.lineWidth = 2;
                    ctx.strokeRect(-opWidthPx / 2, -thickPx / 2 + 1, opWidthPx, thickPx - 2);
                    ctx.beginPath();
                    if (wst === 'sliding') {
                        ctx.moveTo(-opWidthPx / 2, -2); ctx.lineTo(opWidthPx * 0.1, -2);
                        ctx.moveTo(-opWidthPx * 0.1, 2); ctx.lineTo(opWidthPx / 2, 2);
                    } else if (wst === 'double') {
                        ctx.moveTo(-opWidthPx / 2, 0); ctx.lineTo(opWidthPx / 2, 0);
                        ctx.moveTo(0, -thickPx / 2 + 1); ctx.lineTo(0, thickPx / 2 - 1);
                    } else if (wst === 'louver') {
                        const step = 7;
                        for (let x = -opWidthPx / 2 + step; x < opWidthPx / 2; x += step) {
                            ctx.moveTo(x - 2, -thickPx / 2 + 2); ctx.lineTo(x + 2, thickPx / 2 - 2);
                        }
                    } else if (wst === 'folding') {
                        const n = op.width < 1.3 ? 2 : 4, step = opWidthPx / n, amp = Math.max(2, thickPx * 0.3);
                        ctx.moveTo(-opWidthPx / 2, 0);
                        for (let i = 1; i <= n; i++) ctx.lineTo(-opWidthPx / 2 + step * i, i % 2 ? amp : -amp);
                    } else if (wst === 'fixed') {
                        ctx.lineWidth = 3;
                        ctx.moveTo(-opWidthPx / 2, 0); ctx.lineTo(opWidthPx / 2, 0);
                    } else {
                        ctx.moveTo(-opWidthPx / 2, 0);
                        ctx.lineTo(opWidthPx / 2, 0);
                    }
                    ctx.stroke();
                }
                ctx.restore();
            }

            // 5b. Label luas ruangan
            if (view2D.scale > 28) {
                ctx.save();
                ctx.font = '600 11px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                for (const room of rooms) {
                    const c = worldToScreen(room.cx, room.cy);
                    const label = `${room.area.toFixed(1)} m²`;
                    const rt = roomType(room);
                    const name = rt !== 'room' ? ROOM_TYPES[rt] : '';
                    const tw = Math.max(ctx.measureText(label).width, ctx.measureText(name).width) + 10;
                    const bh = name ? 32 : 18;
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
                    ctx.fillRect(c.x - tw / 2, c.y - bh / 2, tw, bh);
                    if (name) {
                        ctx.fillStyle = '#f8fafc';
                        ctx.fillText(name, c.x, c.y - 8);
                    }
                    ctx.fillStyle = '#fbbf24';
                    ctx.fillText(label, c.x, c.y + (name ? 8 : 0));
                }
                ctx.restore();
            }

            // 6. Preview Dinding
            if (state.activeTool === 'wall' && state.drawingWallStart && state.snapPoint) {
                const p1 = worldToScreen(state.drawingWallStart.x, state.drawingWallStart.y);
                const p2 = worldToScreen(state.snapPoint.x, state.snapPoint.y);
                ctx.save();
                ctx.strokeStyle = '#22d3ee';
                ctx.lineWidth = Math.max(6, state.wallThickness * view2D.scale);
                ctx.setLineDash([6, 4]);
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();

                const dist = Math.hypot(state.snapPoint.x - state.drawingWallStart.x, state.snapPoint.y - state.drawingWallStart.y);
                ctx.fillStyle = '#22d3ee';
                ctx.font = 'bold 12px Inter, sans-serif';
                ctx.fillText(`${dist.toFixed(2)} m`, (p1.x + p2.x) / 2 + 10, (p1.y + p2.y) / 2 - 10);
                ctx.restore();
            }

            // 6b. Pratinjau bentuk lengkung (busur / lingkaran / persegi membulat)
            if (state.activeTool === 'wall' && state.wallShape !== 'straight' && state.shapePts && state.shapePts.length && state.snapPoint) {
                const clicks = state.shapePts.concat([{ x: state.snapPoint.x, y: state.snapPoint.y }]);
                let prevPts = null;
                if (clicks.length === SHAPE_NEED[state.wallShape]) prevPts = shapePointsFor(state.wallShape, clicks);
                ctx.save();
                ctx.strokeStyle = '#22d3ee';
                ctx.lineWidth = Math.max(6, state.wallThickness * view2D.scale);
                ctx.setLineDash([6, 4]);
                ctx.lineJoin = 'round';
                ctx.beginPath();
                if (prevPts) {
                    prevPts.forEach((pt, i) => { const s = worldToScreen(pt.x, pt.y); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); });
                } else { // belum cukup titik: garis bantu lurus
                    clicks.forEach((pt, i) => { const s = worldToScreen(pt.x, pt.y); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); });
                }
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = '#22d3ee';
                state.shapePts.forEach(pt => { const s = worldToScreen(pt.x, pt.y); ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); });
                if (prevPts && (state.wallShape === 'circle')) {
                    const r = Math.hypot(clicks[1].x - clicks[0].x, clicks[1].y - clicks[0].y);
                    const c = worldToScreen(clicks[0].x, clicks[0].y);
                    ctx.font = 'bold 12px Inter, sans-serif';
                    ctx.fillText(`Ø ${(r * 2).toFixed(2)} m`, c.x + 8, c.y - 8);
                }
                ctx.restore();
            }

            // 7. Snap Indicator
            if (state.activeTool === 'wall' && state.snapPoint) {
                const sp = worldToScreen(state.snapPoint.x, state.snapPoint.y);
                ctx.save();
                ctx.strokeStyle = '#22d3ee';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            updateRadialPopupPosition();
        }

        // -------------------- PLANNER 5D RADIAL POP-UP MENU --------------------
        function updateRadialPopupPosition() {
            updateRadial3D();
            const popup = document.getElementById('radial-popup');
            if (!popup) return;
            if (!state.selectedItem || state.viewMode === '3d') {
                popup.classList.add('hidden');
                return;
            }

            let anchorWorld = null;
            const { category, id } = state.selectedItem;
            if (category === 'furniture') {
                const item = state.furniture.find(f => f.id === id);
                if (item) anchorWorld = { x: item.x, y: item.y };
            } else if (category === 'opening') {
                const op = state.openings.find(o => o.id === id);
                const wall = op ? state.walls.find(w => w.id === op.wallId) : null;
                if (op && wall) {
                    anchorWorld = {
                        x: wall.x1 + (wall.x2 - wall.x1) * op.t,
                        y: wall.y1 + (wall.y2 - wall.y1) * op.t
                    };
                }
            } else if (category === 'wall') {
                const wall = state.walls.find(w => w.id === id);
                if (wall) {
                    anchorWorld = {
                        x: (wall.x1 + wall.x2) / 2,
                        y: (wall.y1 + wall.y2) / 2
                    };
                }
            } else if (category === 'room') {
                const room = selectedRoom();
                if (room) anchorWorld = { x: room.cx, y: room.cy - Math.min(0.6, Math.sqrt(room.area) / 4) };
            }

            if (!anchorWorld) {
                popup.classList.add('hidden');
                return;
            }

            const sp = worldToScreen(anchorWorld.x, anchorWorld.y);
            const clampedX = Math.max(88, Math.min(canvas2d.width - 88, sp.x));
            const clampedY = Math.max(88, Math.min(canvas2d.height - 88, sp.y));

            popup.style.left = `${clampedX}px`;
            popup.style.top = `${clampedY}px`;
            popup.classList.remove('hidden');

            fillRadial(popup, category);
        }

        // Aksi menu radial per jenis objek (dipakai bersama oleh popup 2D dan 3D)
        // Ikon garis (24x24) untuk menu radial, gaya seperti Planner 5D (lingkaran putih + ikon gelap)
        const RADIAL_ICONS = {
            'eye-off': '<path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22"/>',
            'paint': '<rect x="4" y="3" width="13" height="5" rx="1"/><path d="M17 5.5h3v5.5h-9v3"/><rect x="9.5" y="14" width="3" height="7" rx="1"/>',
            'corner': '<path d="M3 17l6-7 5 5 7-9"/><circle cx="3" cy="17" r="1.6" fill="currentColor"/><circle cx="9" cy="10" r="1.6" fill="currentColor"/><circle cx="14" cy="15" r="1.6" fill="currentColor"/><circle cx="21" cy="6" r="1.6" fill="currentColor"/>',
            'door': '<path d="M6 21V4a1 1 0 011-1h10a1 1 0 011 1v17M3 21h18"/><circle cx="15" cy="12.5" r=".8" fill="currentColor"/>',
            'window': '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16M4 12h16"/>',
            'trash': '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
            'rotate': '<path d="M23 4v6h-6M20.49 15a9 9 0 11-2.12-9.36L23 10"/>',
            'flip': '<path d="M17 2l4 4-4 4M3 11V9a4 4 0 014-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 01-4 4H3"/>',
            'mirror': '<path d="M12 3v18M8 7l-5 5 5 5V7zM16 7l5 5-5 5V7z"/>',
            'copy': '<rect x="9" y="9" width="11" height="11" rx="1"/><path d="M5 15V5a1 1 0 011-1h10"/>',
            'wider': '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
            'narrower': '<path d="M3 12h7M21 12h-7M6 9l3 3-3 3M18 9l-3 3 3 3"/>',
            'target': '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
            // Cermin horizontal (garis bantu mendatar): balik arah ayunan dalam/luar
            'flip-swing': '<path d="M6 3h12l-6 7z"/><path d="M6 21h12l-6-7z"/><path d="M2 12h2M7 12h2M12 12h2M17 12h2M21 12h1"/>',
            // Cermin vertikal (garis bantu tegak): balik engsel kiri/kanan
            'flip-hinge': '<path d="M3 6v12l7-6z"/><path d="M21 6v12l-7-6z"/><path d="M12 2v2M12 7v2M12 12v2M12 17v2M12 21v1"/>'
        };
        function selectedOpeningIsDoor() {
            const op = state.selectedItem?.category === 'opening' ? state.openings.find(o => o.id === state.selectedItem.id) : null;
            return !!op && op.type === 'door';
        }
        const FOCUS_ACTION = { title: 'Fokus di 3D (zoom ke objek ini)', icon: 'target', fn: 'focusSelected3D()' };
        function radialIcon(name) {
            return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none">${RADIAL_ICONS[name] || ''}</svg>`;
        }

        function getRadialActions(category) {
            const list = getRadialActionsBase(category);
            return list.length ? [FOCUS_ACTION, ...list] : list;
        }

        function getRadialActionsBase(category) {
            if (category === 'furniture') return [
                { title: 'Putar +45°', icon: 'rotate', fn: 'rotateSelectedBy(45)' },
                { title: 'Putar 180°', icon: 'flip', fn: 'flipSelectedFurniture()' },
                { title: 'Cermin kiri-kanan (Mirror)', icon: 'mirror', fn: 'mirrorSelectedFurniture()' },
                { title: 'Duplikat', icon: 'copy', fn: 'duplicateSelectedFurniture()' },
                { title: 'Ganti warna', icon: 'paint', fn: 'cycleSelectedFurnitureColor()' },
                { title: 'Hapus', icon: 'trash', danger: true, fn: 'deleteSelected()' }
            ];
            if (category === 'opening') return [
                ...(selectedOpeningIsDoor() ? [
                    { title: 'Balik arah ayunan (ke dalam / ke luar)', icon: 'flip-swing', fn: 'flipSelectedOpening()' },
                    { title: 'Balik engsel (kiri / kanan)', icon: 'flip-hinge', fn: 'flipSelectedOpeningHinge()' }
                ] : []),
                { title: 'Lebar +15 cm', icon: 'wider', fn: 'nudgeOpeningWidth(15)' },
                { title: 'Lebar -15 cm', icon: 'narrower', fn: 'nudgeOpeningWidth(-15)' },
                { title: 'Duplikat', icon: 'copy', fn: 'duplicateSelectedOpening()' },
                { title: 'Hapus', icon: 'trash', danger: true, fn: 'deleteSelected()' }
            ];
            if (category === 'wall') return [
                { title: 'Tambah pintu', icon: 'door', fn: 'addOpeningToSelectedWall("door")' },
                { title: 'Tambah jendela', icon: 'window', fn: 'addOpeningToSelectedWall("window")' },
                { title: 'Ganti warna cat', icon: 'paint', fn: 'cycleSelectedWallColor()' },
                { title: 'Tambah sudut', icon: 'corner', fn: 'splitSelectedWall()' },
                { title: 'Sembunyikan / tampilkan dinding', icon: 'eye-off', fn: 'toggleSelectedWallHidden()' },
                { title: 'Hapus dinding', icon: 'trash', danger: true, fn: 'deleteSelected()' }
            ];
            if (category === 'room') return [
                { title: 'Ganti warna semua dinding ruangan', icon: 'paint', fn: 'paintSelectedRoomWalls()' },
                { title: 'Sembunyikan / tampilkan semua dinding ruangan', icon: 'eye-off', fn: 'toggleSelectedRoomWalls()' }
            ];
            return [];
        }

        function fillRadial(popup, category) {
            // Kunci cache: kategori (+ jenis bukaan, karena menu pintu berbeda dari jendela)
            const cacheKey = category + (category === 'opening' ? (selectedOpeningIsDoor() ? ':door' : ':window') : '');
            if (popup.dataset.category === cacheKey) return; // sudah terisi, hindari bangun ulang tiap frame
            popup.dataset.category = cacheKey;
            const actions = getRadialActions(category);
            const radius = 58;
            // Setengah lingkaran di atas objek jika hanya sedikit aksi (seperti Planner 5D), lingkaran penuh jika banyak
            const full = actions.length > 5;
            popup.innerHTML = actions.map((act, idx) => {
                const angleDeg = full ? -90 + (360 / actions.length) * idx
                    : (actions.length === 1 ? -90 : -160 + (140 / (actions.length - 1)) * idx);
                const rad = (angleDeg * Math.PI) / 180;
                const bx = 78 + Math.cos(rad) * radius;
                const by = 78 + Math.sin(rad) * radius;
                return `<button type="button" title="${act.title}" aria-label="${act.title}" onclick="${act.fn}" class="radial-action-btn ${act.danger ? 'danger' : ''}" style="left:${bx}px;top:${by}px;transform:translate(-50%,-50%)">${radialIcon(act.icon)}</button>`;
            }).join('');
        }

        // Titik jangkar objek terpilih di dunia 3D (x, y-tinggi, z)
        function getSelectionAnchor3D() {
            if (!state.selectedItem) return null;
            const floorTopY = levelBaseY(state.activeLevel); // dasar lantai aktif dari tanah
            const { category, id } = state.selectedItem;
            if (category === 'furniture') {
                const f = state.furniture.find(i => i.id === id);
                if (!f) return null;
                const fh = isBaseLevelItem(f) ? 0 : floorHeightAt(f.x, f.y);
                return new THREE.Vector3(f.x, floorTopY + fh + (f.elevation || 0) + f.height, f.y);
            }
            if (category === 'opening') {
                const op = state.openings.find(o => o.id === id);
                const wall = op ? state.walls.find(w => w.id === op.wallId) : null;
                if (!op || !wall) return null;
                const mid = op.type === 'door' ? (op.height || 2.15) : (op.sillHeight ?? 0.95) + (op.height || 1.25);
                return new THREE.Vector3(wall.x1 + (wall.x2 - wall.x1) * op.t, floorTopY + mid, wall.y1 + (wall.y2 - wall.y1) * op.t);
            }
            if (category === 'wall') {
                const wall = state.walls.find(w => w.id === id);
                return wall ? new THREE.Vector3((wall.x1 + wall.x2) / 2, floorTopY + state.wallHeight, (wall.y1 + wall.y2) / 2) : null;
            }
            return null;
        }

        // Posisikan menu radial 3D di atas objek terpilih (dipanggil tiap frame)
        function updateRadial3D() {
            const popup = document.getElementById('radial-popup-3d');
            if (!popup || !camera) return;
            const anchor = state.selectedItem && state.viewMode !== '2d' ? getSelectionAnchor3D() : null;
            if (!anchor) { popup.classList.add('hidden'); return; }
            const v = anchor.clone().project(camera);
            if (v.z > 1) { popup.classList.add('hidden'); return; }
            const w = container3d.clientWidth, h = container3d.clientHeight;
            const x = Math.max(88, Math.min(w - 88, (v.x * 0.5 + 0.5) * w));
            const y = Math.max(88, Math.min(h - 88, (-v.y * 0.5 + 0.5) * h));
            popup.style.left = `${x}px`;
            popup.style.top = `${y}px`;
            fillRadial(popup, state.selectedItem.category);
            popup.classList.remove('hidden');
        }

        // -------------------- 2D INTERACTION EVENTS --------------------
        function getPointerPos(e) {
            const rect = canvas2d.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return { x: clientX - rect.left, y: clientY - rect.top };
        }

        // -------------------- DINDING LENGKUNG (busur, lingkaran, persegi membulat) --------------------
        // Lengkung dibuat dari rangkaian dinding lurus pendek yang saling menyambung, sehingga ruangan, pintu, jendela,
        // atap, dan lantai tetap bekerja seperti biasa. Semua potongan satu lengkung diberi `grp` yang sama.
        const SHAPE_NEED = { arc: 3, circle: 2, round: 2 };
        const SHAPE_STEPS = {
            arc: ['Klik titik AWAL lengkung', 'Klik titik AKHIR lengkung', 'Klik satu titik yang dilalui lengkung (tarik ke arah cembung)'],
            circle: ['Klik titik PUSAT lingkaran', 'Klik untuk menentukan jari-jari (titik di tepi)'],
            round: ['Klik satu SUDUT bangunan', 'Klik sudut yang BERLAWANAN (jari-jari sudut diatur di panel)']
        };
        function setWallShape(shape) {
            state.wallShape = shape;
            state.shapePts = null;
            state.drawingWallStart = null; state.chainPts = null;
            syncShapeUI(); updateShapeBadge(); render2D();
        }
        function setCornerRadius(v) {
            state.cornerRadius = Math.max(0.3, Math.min(10, parseFloat(v) || 1));
            const el = document.getElementById('corner-radius-val'); if (el) el.textContent = state.cornerRadius.toFixed(1) + ' m';
            render2D();
        }
        function syncShapeUI() {
            const panel = document.getElementById('wall-shape-panel');
            if (panel) panel.classList.toggle('hidden', state.activeTool !== 'wall');
            ['straight', 'arc', 'circle', 'round'].forEach(s => {
                const b = document.getElementById('shape-' + s);
                if (!b) return;
                const on = s === state.wallShape;
                b.className = 'flex-1 px-1 py-1.5 rounded-lg border text-[10px] font-semibold transition ' +
                    (on ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200' : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800');
            });
            const cr = document.getElementById('corner-radius-row');
            if (cr) cr.classList.toggle('hidden', state.wallShape !== 'round');
        }
        function updateShapeBadge() {
            const badge = document.getElementById('wall-drawing-badge');
            if (!badge) return;
            if (state.activeTool === 'wall' && state.wallShape !== 'straight' && state.shapePts) {
                badge.textContent = SHAPE_STEPS[state.wallShape][state.shapePts.length] + ' (ESC untuk batal)';
                badge.classList.remove('hidden');
            } else if (!state.drawingWallStart) {
                badge.classList.add('hidden');
            }
        }

        // Titik-titik busur dari a ke b yang melewati c (lingkaran melalui 3 titik). null bila ketiganya segaris.
        function arcPointsThrough(a, b, c) {
            const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
            if (Math.abs(d) < 1e-6) return null;
            const a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = c.x * c.x + c.y * c.y;
            const ux = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
            const uy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
            const r = Math.hypot(a.x - ux, a.y - uy);
            if (!isFinite(r) || r > 200) return null;
            const TAU = Math.PI * 2, norm = v => ((v % TAU) + TAU) % TAU;
            const a0 = Math.atan2(a.y - uy, a.x - ux);
            const ccw = norm(Math.atan2(b.y - uy, b.x - ux) - a0);
            const toC = norm(Math.atan2(c.y - uy, c.x - ux) - a0);
            const sweep = toC <= ccw ? ccw : ccw - TAU; // arah putar yang melewati titik ketiga
            const n = Math.max(2, Math.min(72, Math.ceil(Math.abs(sweep) / (Math.PI / 18)), Math.floor(r * Math.abs(sweep) / 0.3)));
            const pts = [{ x: a.x, y: a.y }];
            for (let i = 1; i < n; i++) {
                const ang = a0 + sweep * (i / n);
                pts.push({ x: Math.round((ux + r * Math.cos(ang)) * 1000) / 1000, y: Math.round((uy + r * Math.sin(ang)) * 1000) / 1000 });
            }
            pts.push({ x: b.x, y: b.y });
            return pts;
        }

        // Lingkaran penuh (tertutup): pusat c, jari-jari r. Titik terakhir = titik pertama.
        function circlePoints(c, edge) {
            const r = Math.round(Math.hypot(edge.x - c.x, edge.y - c.y) * 20) / 20;
            if (r < 0.5) return null;
            const a0 = Math.atan2(edge.y - c.y, edge.x - c.x);
            const n = Math.max(12, Math.min(48, Math.round((2 * Math.PI * r) / 0.35)));
            const pts = [];
            for (let i = 0; i < n; i++) {
                const ang = a0 + (Math.PI * 2 * i) / n;
                pts.push({ x: Math.round((c.x + r * Math.cos(ang)) * 1000) / 1000, y: Math.round((c.y + r * Math.sin(ang)) * 1000) / 1000 });
            }
            pts.push({ x: pts[0].x, y: pts[0].y });
            return pts;
        }

        // Persegi dengan sudut membulat (tertutup) dari dua sudut berlawanan
        function roundRectPoints(p, q, rad) {
            const x0 = Math.min(p.x, q.x), x1 = Math.max(p.x, q.x), y0 = Math.min(p.y, q.y), y1 = Math.max(p.y, q.y);
            const w = x1 - x0, h = y1 - y0;
            if (w < 0.6 || h < 0.6) return null;
            const r = Math.min(rad, w / 2 - 0.05, h / 2 - 0.05);
            const R = v => Math.round(v * 1000) / 1000;
            if (r < 0.2) return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }, { x: x0, y: y0 }];
            const n = Math.max(3, Math.min(14, Math.ceil((Math.PI / 2) / (Math.PI / 18)), Math.floor((r * Math.PI / 2) / 0.3)));
            const pts = [];
            const corner = (cx, cy, from) => { // sudut busur seperempat lingkaran mulai dari sudut `from`
                for (let i = 0; i <= n; i++) {
                    const ang = from + (Math.PI / 2) * (i / n);
                    pts.push({ x: R(cx + r * Math.cos(ang)), y: R(cy + r * Math.sin(ang)) });
                }
            };
            corner(x1 - r, y0 + r, -Math.PI / 2); // kanan-atas
            corner(x1 - r, y1 - r, 0);             // kanan-bawah
            corner(x0 + r, y1 - r, Math.PI / 2);   // kiri-bawah
            corner(x0 + r, y0 + r, Math.PI);       // kiri-atas
            pts.push({ x: pts[0].x, y: pts[0].y });
            return pts;
        }

        // Titik-titik bentuk yang sedang digambar (untuk hasil akhir dan pratinjau); pts = klik yang sudah ada + titik kursor
        function shapePointsFor(shape, clicks) {
            if (shape === 'arc' && clicks.length === 3) return arcPointsThrough(clicks[0], clicks[1], clicks[2]);
            if (shape === 'circle' && clicks.length === 2) return circlePoints(clicks[0], clicks[1]);
            if (shape === 'round' && clicks.length === 2) return roundRectPoints(clicks[0], clicks[1], state.cornerRadius);
            return null;
        }

        // Pasang rangkaian titik sebagai dinding-dinding sambung (satu kelompok lengkung)
        function addWallPath(pts, closed) {
            const grp = uid();
            pushHistory();
            let n = 0;
            for (let i = 0; i < pts.length - 1; i++) {
                const a = pts[i], b = pts[i + 1];
                if (Math.hypot(b.x - a.x, b.y - a.y) < 0.05) continue;
                state.walls.push({ id: uid(), x1: a.x, y1: a.y, x2: b.x, y2: b.y, grp });
                n++;
            }
            syncHistoryButtons();
            sync3DScene();
            if (closed) {
                const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
                const rooms = getRooms();
                const room = rooms.find(r => pointInPolygon(cx, cy, r.pts));
                setTool('select');
                if (room) { selectItem('room', roomKey(room)); showToast('Ruangan bulat terbentuk. Atur jenis, lantai & plafon di menu atas.'); }
            }
            return n;
        }

        function handleShapeClick(p) {
            const shape = state.wallShape;
            state.shapePts = state.shapePts || [];
            const prev = state.shapePts[state.shapePts.length - 1];
            if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 0.3) { showToast('Titik terlalu dekat dengan titik sebelumnya'); return; }
            state.shapePts.push({ x: p.x, y: p.y });
            if (state.shapePts.length < SHAPE_NEED[shape]) { updateShapeBadge(); return; }
            const clicks = state.shapePts;
            const pts = shapePointsFor(shape, clicks);
            if (!pts) {
                clicks.pop();
                showToast(shape === 'arc' ? 'Titik ketiga harus menyimpang dari garis lurus agar terbentuk lengkung' : 'Ukuran terlalu kecil, coba lebih besar');
                updateShapeBadge();
                return;
            }
            state.shapePts = null;
            const closed = shape !== 'arc';
            const n = addWallPath(pts, closed);
            updateShapeBadge();
            if (!closed) showToast(`Dinding lengkung dibuat (${n} potongan). Hapus satu potongan = hapus seluruh lengkung.`);
        }

        // Akhiri rantai dinding yang sedang digambar. Jika membentuk ruangan tertutup, ruangan langsung dipilih
        // (menu ruangan muncul); jika belum tertutup, beri petunjuk karena lantai & plafon hanya terbentuk dari ruang tertutup.
        function finishWallChain(closedLoop) {
            const pts = state.chainPts || [];
            state.drawingWallStart = null;
            state.chainPts = null;
            document.getElementById('wall-drawing-badge').classList.add('hidden');
            const rooms = getRooms();
            if (closedLoop && rooms.length) {
                const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
                const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
                const room = rooms.find(r => pointInPolygon(cx, cy, r.pts)) || rooms[rooms.length - 1];
                setTool('select');
                selectItem('room', roomKey(room));
                render2D();
                showToast('Ruangan terbentuk. Atur jenis, ketebalan, lantai & plafon di menu atas.');
            } else if (state.walls.length >= 3 && rooms.length === 0) {
                showToast('Belum ada ruangan tertutup: sambungkan ujung dinding ke titik awal agar lantai & plafon terbentuk.');
            }
        }

        function handle2DDown(e) {
            const pos = getPointerPos(e);
            const world = screenToWorld(pos.x, pos.y);
            const snapped = getSnappedPoint(world.x, world.y);
            view2D.dragMoved = false;

            if (e.button === 2 || e.button === 1) {
                view2D.isPanning = true;
                view2D.lastMouse = pos;
                return;
            }

            if (state.activeTool === 'wall') {
                if (state.wallShape !== 'straight') { // lengkung / lingkaran / persegi membulat
                    handleShapeClick(snapped);
                    render2D();
                    return;
                }
                if (!state.drawingWallStart) {
                    state.drawingWallStart = { x: snapped.x, y: snapped.y };
                    state.chainPts = [{ x: snapped.x, y: snapped.y }]; // titik-titik rantai dinding yang sedang digambar
                    document.getElementById('wall-drawing-badge').classList.remove('hidden');
                } else {
                    const len = Math.hypot(snapped.x - state.drawingWallStart.x, snapped.y - state.drawingWallStart.y);
                    if (len >= 0.25) {
                        pushHistory();
                        state.walls.push({
                            id: uid(),
                            x1: state.drawingWallStart.x,
                            y1: state.drawingWallStart.y,
                            x2: snapped.x,
                            y2: snapped.y
                        });
                        state.drawingWallStart = { x: snapped.x, y: snapped.y };
                        const start = state.chainPts && state.chainPts[0];
                        const closes = start && state.chainPts.length >= 3 && Math.hypot(snapped.x - start.x, snapped.y - start.y) < 0.05;
                        if (state.chainPts) state.chainPts.push({ x: snapped.x, y: snapped.y });
                        syncHistoryButtons();
                        sync3DScene();
                        if (closes) { finishWallChain(true); render2D(); return; }
                    }
                }
                render2D();
                return;
            }

            if (state.activeTool === 'door' || state.activeTool === 'window') {
                // Klik pada pintu/jendela yang sudah ada langsung memilihnya (seperti Planner 5D)
                for (const op of state.openings) {
                    const wl = state.walls.find(w => w.id === op.wallId);
                    if (!wl) continue;
                    const ox = wl.x1 + (wl.x2 - wl.x1) * op.t;
                    const oy = wl.y1 + (wl.y2 - wl.y1) * op.t;
                    if (Math.hypot(world.x - ox, world.y - oy) < op.width / 2) {
                        setTool('select');
                        pushHistory();
                        selectItem('opening', op.id);
                        view2D.isDraggingObj = true;
                        view2D.dragEndpoint = null;
                        view2D.dragOpening = op.id;
                        render2D();
                        return;
                    }
                }
                let bestWall = null;
                let bestProj = null;
                for (const w of state.walls) {
                    const proj = projectPointOnWall(world.x, world.y, w);
                    if (proj.dist < 0.45 && (!bestProj || proj.dist < bestProj.dist)) {
                        bestWall = w;
                        bestProj = proj;
                    }
                }
                if (bestWall) {
                    const isDoor = state.activeTool === 'door';
                    const newOp = {
                        id: uid(),
                        wallId: bestWall.id,
                        type: state.activeTool,
                        t: bestProj.t,
                        width: isDoor ? 0.9 : 1.2,
                        height: isDoor ? 2.15 : 1.25,
                        sillHeight: isDoor ? 0 : 0.95,
                        frameColor: isDoor ? '#475569' : '#e2e8f0',
                        fillColor: isDoor ? '#92400e' : '#7dd3fc',
                        flip: false,
                        style: (state.pendingOpeningStyle && OPENING_STYLES[state.activeTool][state.pendingOpeningStyle]) ? state.pendingOpeningStyle : 'single',
                        svgAssetId: state.pendingOpeningAsset || null
                    };
                    const freeT = findFreeOpeningT(newOp, bestProj.t);
                    if (freeT === null) {
                        showToast('Dinding terlalu pendek atau sudah penuh untuk ' + (isDoor ? 'pintu' : 'jendela'));
                        return;
                    }
                    newOp.t = freeT;
                    pushHistory();
                    state.openings.push(newOp);
                    selectItem('opening', newOp.id);
                    sync3DScene();
                    render2D();
                    showToast(isDoor ? 'Pintu ditambahkan pada dinding' : 'Jendela ditambahkan pada dinding');
                    setTool('select');
                } else {
                    showToast('Klik tepat pada garis dinding untuk meletakkan ' + (state.activeTool === 'door' ? 'pintu' : 'jendela'));
                }
                return;
            }

            if (state.activeTool === 'select') {
                state.lastClickWorld = { x: world.x, y: world.y }; // dipakai tombol "Tambah sudut"
                // Sudut dinding: seret = pindahkan sudut beserta semua dinding yang bertemu di titik itu
                for (const w of state.walls) {
                    for (const end of ['start', 'end']) {
                        const ex = end === 'start' ? w.x1 : w.x2, ey = end === 'start' ? w.y1 : w.y2;
                        if (Math.hypot(ex - world.x, ey - world.y) < 0.25) {
                            pushHistory();
                            selectItem('wall', w.id);
                            const items = endpointsNear(ex, ey);
                            view2D.isDraggingObj = true;
                            view2D.dragEndpoint = null;
                            view2D.dragNode = { items, ignore: new Set(items.map(i => i.wall.id)) };
                            render2D();
                            return;
                        }
                    }
                }

                // Prioritas klik: furnitur dulu, lalu karpet, atap paling akhir (agar tidak menutupi isi ruangan)
                const hitRank = it => (it.type === 'rug' || isGroundCover(it)) ? 1 : isRoofItem(it) ? 2 : 0;
                const checkOrder = [...state.furniture].sort((a, b) => hitRank(a) - hitRank(b));
                for (const item of checkOrder) {
                    const dx = world.x - item.x;
                    const dy = world.y - item.y;
                    const rad = (-item.rotation * Math.PI) / 180;
                    const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
                    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
                    const minHit = isWallMounted(item) || item.width < 0.3 ? 0.14 : 0; // benda kecil (stop kontak, saklar) tetap mudah diklik
                    if (Math.abs(lx) <= Math.max(item.width / 2, minHit) && Math.abs(ly) <= Math.max(item.depth / 2, minHit)) {
                        pushHistory();
                        selectItem('furniture', item.id);
                        view2D.isDraggingObj = true;
                        view2D.dragEndpoint = null;
                        view2D.dragOffset = { x: world.x - item.x, y: world.y - item.y };
                        render2D();
                        return;
                    }
                }

                for (const op of state.openings) {
                    const wall = state.walls.find(w => w.id === op.wallId);
                    if (!wall) continue;
                    const wx = wall.x1 + (wall.x2 - wall.x1) * op.t;
                    const wy = wall.y1 + (wall.y2 - wall.y1) * op.t;
                    if (Math.hypot(world.x - wx, world.y - wy) < op.width / 2 + 0.15) {
                        pushHistory(); // dibatalkan otomatis di mouseup jika tidak digeser
                        selectItem('opening', op.id);
                        view2D.isDraggingObj = true;
                        view2D.dragEndpoint = null;
                        view2D.dragOpening = op.id;
                        render2D();
                        return;
                    }
                }

                for (const w of state.walls) {
                    const proj = projectPointOnWall(world.x, world.y, w);
                    if (proj.dist < Math.max(0.22, wallThick(w) / 2 + 0.05)) {
                        // Seret badan dinding = geser dinding (sudut yang menempel ikut tertarik)
                        pushHistory();
                        selectItem('wall', w.id);
                        const moving = [];
                        [[w.x1, w.y1], [w.x2, w.y2]].forEach(([px, py]) => {
                            endpointsNear(px, py).forEach(it => { if (!moving.some(m => m.wall === it.wall && m.end === it.end)) moving.push(it); });
                        });
                        view2D.isDraggingObj = true;
                        view2D.dragEndpoint = null;
                        view2D.dragWall = {
                            start: { x: world.x, y: world.y },
                            moving: moving.map(it => ({ ...it, ox: it.end === 'start' ? it.wall.x1 : it.wall.x2, oy: it.end === 'start' ? it.wall.y1 : it.wall.y2 })),
                            ids: new Set(moving.map(it => it.wall))
                        };
                        render2D();
                        return;
                    }
                }

                // Klik di dalam ruangan -> pilih ruangan; jika ruangan itu SUDAH terpilih, seret = pindahkan
                // seluruh bangunan (dinding tersambung + isinya) dan otomatis menempel ke bangunan lain.
                for (const room of getRooms()) {
                    if (pointInPolygon(world.x, world.y, room.pts)) {
                        const already = selectedRoom() === room;
                        if (already) {
                            const seedWalls = wallsOfRoom(room);
                            if (seedWalls.length) {
                                pushHistory();
                                const comp = wallComponent(seedWalls[0]);
                                const compRooms = getRooms().filter(r => wallsOfRoom(r).every(w => comp.has(w)));
                                view2D.isDraggingObj = true;
                                view2D.dragEndpoint = null;
                                view2D.dragComp = {
                                    start: { x: world.x, y: world.y },
                                    walls: [...comp].map(w => ({ w, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2 })),
                                    set: comp,
                                    furn: state.furniture.filter(f => compRooms.some(r => pointInPolygon(f.x, f.y, r.pts))).map(f => ({ f, x: f.x, y: f.y })),
                                    meta: state.roomMeta.filter(m => compRooms.some(r => pointInPolygon(m.cx, m.cy, r.pts))).map(m => ({ m, cx: m.cx, cy: m.cy })),
                                    center: { x: room.cx, y: room.cy }
                                };
                                render2D();
                                return;
                            }
                        }
                        selectItem('room', roomKey(room));
                        view2D.isPanning = true;
                        view2D.lastMouse = pos;
                        render2D();
                        return;
                    }
                }

                deselectAll();
                view2D.isPanning = true;
                view2D.lastMouse = pos;
                render2D();
            }
        }

        function handle2DMove(e) {
            const pos = getPointerPos(e);
            const world = screenToWorld(pos.x, pos.y);
            state.mouseWorldPos = world;
            state.snapPoint = getSnappedPoint(world.x, world.y);

            if (view2D.isPanning) {
                view2D.offsetX += pos.x - view2D.lastMouse.x;
                view2D.offsetY += pos.y - view2D.lastMouse.y;
                view2D.lastMouse = pos;
                render2D();
                return;
            }

            if (view2D.isDraggingObj && state.selectedItem) {
                view2D.dragMoved = true;
                if (view2D.dragNode) {
                    // Pindahkan sudut + semua dinding yang bertemu di sudut itu (ruangan tetap tertutup)
                    const dn = view2D.dragNode;
                    const sp = getSnappedPoint(world.x, world.y, dn.ignore, 0.1);
                    dn.items.forEach(it => { setEndpoint(it, sp.x, sp.y); });
                    dn.items.forEach(it => reclampOpeningsOnWall(it.wall.id));
                    updateInspectorUI();
                    scheduleSync3D();
                } else if (view2D.dragWall) {
                    // Geser satu dinding (kedua ujungnya) sejajar; dinding tetangga memanjang/memendek mengikuti
                    const dw = view2D.dragWall;
                    const q = v => Math.round(v * 10) / 10;
                    let dx = q(world.x - dw.start.x), dy = q(world.y - dw.start.y);
                    const pts = dw.moving.map(m => ({ x: m.ox + dx, y: m.oy + dy }));
                    const mg = magnetCorrection(pts, dw.ids);
                    if (mg) { dx += mg.dx; dy += mg.dy; }
                    dw.moving.forEach(m => setEndpoint(m, m.ox + dx, m.oy + dy));
                    dw.moving.forEach(m => reclampOpeningsOnWall(m.wall.id));
                    updateInspectorUI();
                    scheduleSync3D();
                } else if (view2D.dragComp) {
                    // Pindahkan seluruh bangunan; menempel (magnet) ke dinding bangunan lain di dekatnya
                    const dc = view2D.dragComp;
                    const q = v => Math.round(v * 10) / 10;
                    let dx = q(world.x - dc.start.x), dy = q(world.y - dc.start.y);
                    const pts = [];
                    dc.walls.forEach(o => { pts.push({ x: o.x1 + dx, y: o.y1 + dy }, { x: o.x2 + dx, y: o.y2 + dy }); });
                    const mg = magnetCorrection(pts, dc.set);
                    dc.snapped = !!mg;
                    if (mg) { dx += mg.dx; dy += mg.dy; }
                    dc.walls.forEach(o => { o.w.x1 = o.x1 + dx; o.w.y1 = o.y1 + dy; o.w.x2 = o.x2 + dx; o.w.y2 = o.y2 + dy; });
                    dc.furn.forEach(o => { o.f.x = o.x + dx; o.f.y = o.y + dy; });
                    dc.meta.forEach(o => { o.m.cx = o.cx + dx; o.m.cy = o.cy + dy; });
                    if (state.selectedItem?.category === 'room') {
                        state.selectedItem.id = `${(dc.center.x + dx).toFixed(2)},${(dc.center.y + dy).toFixed(2)}`;
                    }
                    scheduleSync3D();
                } else if (view2D.dragOpening) {
                    const op = state.openings.find(o => o.id === view2D.dragOpening);
                    const wall = op ? state.walls.find(w => w.id === op.wallId) : null;
                    if (op && wall) {
                        const proj = projectPointOnWall(world.x, world.y, wall);
                        const t = clampOpeningT(op, proj.t);
                        if (!openingOverlaps(op, t)) {
                            op.t = t;
                            updateInspectorUI();
                            scheduleSync3D();
                        }
                    }
                } else if (state.selectedItem.category === 'furniture') {
                    const item = state.furniture.find(f => f.id === state.selectedItem.id);
                    if (item) {
                        item.x = Math.round((world.x - view2D.dragOffset.x) * 10) / 10;
                        item.y = Math.round((world.y - view2D.dragOffset.y) * 10) / 10;
                        if (isWallMounted(item)) mountToWall(item); // menempel & menghadap ke dalam ruangan
                        scheduleSync3D();
                    }
                }
            }

            render2D();
        }

        function handle2DUp() {
            if (view2D.isDraggingObj && !view2D.dragMoved && historyStack.past.length > 0) {
                historyStack.past.pop();
                syncHistoryButtons();
            }
            // Selesai memindahkan bangunan: satukan dinding yang berimpit dengan dinding bangunan lain
            if (view2D.dragComp && view2D.dragMoved) {
                const merged = mergeCoincidentWalls(new Set(view2D.dragComp.set));
                if (merged > 0) showToast(`Ruangan menempel: ${merged} dinding disatukan. Hapus dinding pembatas untuk menjadikannya satu ruangan.`);
                else if (view2D.dragComp.snapped) showToast('Ruangan menempel ke bangunan lain.');
                render2D();
                sync3DScene();
            } else if ((view2D.dragNode || view2D.dragWall) && view2D.dragMoved) {
                sync3DScene();
            }
            view2D.dragNode = null;
            view2D.dragWall = null;
            view2D.dragComp = null;
            view2D.isPanning = false;
            view2D.isDraggingObj = false;
            view2D.dragEndpoint = null;
            view2D.dragOpening = null;
            view2D.dragMoved = false;
        }

        canvas2d.addEventListener('mousedown', handle2DDown);
        canvas2d.addEventListener('mousemove', handle2DMove);
        window.addEventListener('mouseup', handle2DUp);
        canvas2d.addEventListener('contextmenu', e => e.preventDefault());

        // Sentuh: satu jari = alat aktif / geser; dua jari = cubit untuk zoom
        let pinch2D = null;
        const touchDist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
        canvas2d.addEventListener('touchstart', e => {
            e.preventDefault();
            if (e.touches.length === 2) { handle2DUp(); pinch2D = { d: touchDist(e.touches), s: view2D.scale }; return; }
            pinch2D = null;
            handle2DDown(e);
        }, { passive: false });
        canvas2d.addEventListener('touchmove', e => {
            e.preventDefault();
            if (e.touches.length === 2 && pinch2D) {
                view2D.scale = Math.max(20, Math.min(150, pinch2D.s * touchDist(e.touches) / pinch2D.d));
                document.getElementById('zoom-label').textContent = Math.round((view2D.scale / 55) * 100) + '%';
                render2D();
                return;
            }
            if (!pinch2D) handle2DMove(e);
        }, { passive: false });
        canvas2d.addEventListener('touchend', e => { if (e.touches.length === 0) { pinch2D = null; handle2DUp(); } });

        canvas2d.addEventListener('wheel', e => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.1 : 0.9;
            zoom2D(factor);
        }, { passive: false });

        function zoom2D(factor) {
            view2D.scale = Math.max(20, Math.min(150, view2D.scale * factor));
            document.getElementById('zoom-label').textContent = Math.round((view2D.scale / 55) * 100) + '%';
            render2D();
        }

        function resetView2D() {
            view2D.scale = 55;
            view2D.offsetX = canvas2d.width / 2;
            view2D.offsetY = canvas2d.height / 2;
            document.getElementById('zoom-label').textContent = '100%';
            render2D();
        }

        // -------------------- THREE.JS 3D ENGINE --------------------
        const container3d = document.getElementById('container3d');
        let scene, camera, renderer, controls, roomGroup;
        let billboards = []; // panel ilustrasi yang diputar menghadap kamera tiap frame
        let sceneLights = null; // { ambient, hemi, dir } agar mode malam bisa meredupkan cahaya dasar

        // Mode malam: cahaya dasar diredupkan; lampu pada denah menyala (maks. MAX_LAMP_LIGHTS sumber cahaya)
        function setNightMode(on) {
            state.nightMode = !!on;
            if (sceneLights) {
                sceneLights.ambient.intensity = on ? 0.09 : 0.5;
                sceneLights.hemi.intensity = on ? 0.06 : 0.25;
                sceneLights.dir.intensity = on ? 0.05 : 0.62;
                sceneLights.dir.castShadow = !on;
            }
            if (scene) {
                scene.background = new THREE.Color(on ? '#04070f' : '#0f172a');
                scene.fog = new THREE.Fog(on ? '#04070f' : '#0f172a', 15, 38);
            }
            const btn = document.getElementById('btn-night');
            if (btn) {
                btn.querySelector('span').textContent = on ? 'Siang' : 'Malam';
                btn.classList.toggle('border-amber-400/70', !!on);
            }
            sync3DScene();
            if (on && !state.furniture.some(f => String(f.type).startsWith('lamp_')) && state.levels.every(l => !l.furniture.some(f => String(f.type).startsWith('lamp_')))) {
                showToast('Mode malam: tambahkan lampu dari katalog "Lampu" agar ruangan menyala.');
            }
        }
        function toggleNightMode() { setNightMode(!state.nightMode); }

        function updateBillboards() {
            if (!camera) return;
            for (const m of billboards) {
                const g = m.parent;
                if (!g) continue;
                const yaw = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);
                m.rotation.y = yaw - g.rotation.y; // yaw dunia dikurangi rotasi grup furnitur
            }
        }

        function init3D() {
            scene = new THREE.Scene();
            scene.background = new THREE.Color('#0f172a');
            scene.fog = new THREE.Fog('#0f172a', 15, 38);

            const width = container3d.clientWidth || 600;
            const height = container3d.clientHeight || 500;

            camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
            camera.position.set(6.5, 6.5, 7.5);

            renderer = new THREE.WebGLRenderer({ antialias: true });
            renderer.setSize(width, height);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            container3d.appendChild(renderer.domElement);

            controls = new THREE.OrbitControls(camera, renderer.domElement);
            controls.enableDamping = true;
            controls.dampingFactor = 0.06;
            controls.maxPolarAngle = Math.PI / 2 - 0.04;
            controls.minDistance = 2;
            controls.maxDistance = 22;

            const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
            scene.add(ambientLight);

            const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.25);
            scene.add(hemiLight);

            const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.62);
            dirLight.position.set(7, 12, 8);
            dirLight.castShadow = true;
            dirLight.shadow.mapSize.width = 2048;
            dirLight.shadow.mapSize.height = 2048;
            dirLight.shadow.camera.near = 1;
            dirLight.shadow.camera.far = 30;
            const d = 9;
            dirLight.shadow.camera.left = -d;
            dirLight.shadow.camera.right = d;
            dirLight.shadow.camera.top = d;
            dirLight.shadow.camera.bottom = -d;
            dirLight.shadow.bias = -0.0005;
            scene.add(dirLight);
            sceneLights = { ambient: ambientLight, hemi: hemiLight, dir: dirLight };

            const gridHelper = new THREE.GridHelper(24, 48, 0x334155, 0x1e293b);
            gridHelper.position.y = -0.01;
            scene.add(gridHelper);

            roomGroup = new THREE.Group();
            scene.add(roomGroup);

            // Klik objek di 3D untuk memilihnya (dibedakan dari drag orbit/pan)
            const raycaster = new THREE.Raycaster();
            const ndc = new THREE.Vector2();
            const dom = renderer.domElement;

            const setRay = e => {
                const rect = dom.getBoundingClientRect();
                ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
                raycaster.setFromCamera(ndc, camera);
            };
            // Objek terdepan di bawah kursor: { pick, point } atau null
            const pickAt = e => {
                setRay(e);
                for (const hit of raycaster.intersectObjects(roomGroup.children, true)) {
                    let o = hit.object;
                    while (o && !o.userData.pick) o = o.parent;
                    if (o) return { pick: o.userData.pick, point: hit.point.clone() };
                }
                return null;
            };
            const pointOnPlaneY = (e, y) => {
                setRay(e);
                const out = new THREE.Vector3();
                return raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), out) ? out : null;
            };

            // Klik = pilih; tekan-geser pada furnitur / pintu / jendela = pindahkan langsung di 3D
            let drag = null;
            dom.addEventListener('pointerdown', e => {
                if (e.button !== 0) return;
                const hit = pickAt(e);
                drag = { x: e.clientX, y: e.clientY, hit, active: false, off: null };
                if (hit && (hit.pick.category === 'furniture' || hit.pick.category === 'opening')) {
                    if (hit.pick.category === 'furniture') {
                        const f = state.furniture.find(i => i.id === hit.pick.id);
                        if (f) drag.off = { x: hit.point.x - f.x, z: hit.point.z - f.y };
                    }
                    controls.enabled = false; // cegah kamera ikut berputar saat objek diseret
                } else {
                    drag.hit = hit; // klik pada dinding/lantai: hanya memilih jika tidak digeser
                }
            }, true);

            // Klik ganda = pilih objek lalu zoom ke sana; klik ganda di area kosong = tampilkan seluruh bangunan
            dom.addEventListener('dblclick', e => {
                const hit = pickAt(e);
                if (hit) { selectItem(hit.pick.category, hit.pick.id); render2D(); focusSelected3D(); }
                else fitAll3D();
            });

            window.addEventListener('pointermove', e => {
                if (!drag || !drag.hit) return;
                const cat = drag.hit.pick.category;
                if (cat !== 'furniture' && cat !== 'opening') return;
                if (!drag.active) {
                    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
                    drag.active = true;
                    pushHistory(); // satu langkah undo untuk seluruh gerakan
                    selectItem(cat, drag.hit.pick.id);
                }
                const p = pointOnPlaneY(e, drag.hit.point.y);
                if (!p) return;
                if (cat === 'furniture') {
                    const f = state.furniture.find(i => i.id === drag.hit.pick.id);
                    if (!f) return;
                    f.x = Math.round((p.x - drag.off.x) * 10) / 10;
                    f.y = Math.round((p.z - drag.off.z) * 10) / 10;
                    if (isWallMounted(f)) mountToWall(f);
                } else {
                    const op = state.openings.find(o => o.id === drag.hit.pick.id);
                    const wall = op ? state.walls.find(w => w.id === op.wallId) : null;
                    if (!op || !wall) return;
                    const proj = projectPointOnWall(p.x, p.z, wall);
                    const t = clampOpeningT(op, proj.t);
                    if (openingOverlaps(op, t)) return;
                    op.t = t;
                    updateInspectorUI();
                }
                scheduleSync3D();
                render2D();
            });

            window.addEventListener('pointerup', e => {
                if (!drag) return;
                const d = drag;
                drag = null;
                controls.enabled = true;
                if (d.active) return; // selesai memindahkan
                if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5 || e.button !== 0) return; // orbit/pan kamera
                if (e.target !== dom) return;
                if (d.hit) { selectItem(d.hit.pick.category, d.hit.pick.id); render2D(); }
                else deselectAll();
            });
        }

        // Material panel SVG tampak depan (transparan; tekstur dipakai bersama, tidak ikut di-dispose)
        function svgPanelMat(tex) {
            // MeshBasicMaterial = warna ilustrasi tampil apa adanya (tanpa dipengaruhi cahaya)
            return new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide });
        }

        const FLOOR_TEX_CACHE = {};
        function getFloorTexture(type) {
            if (!FLOOR_TEX_CACHE[type]) {
                const tex = createFloorTexture(type);
                const rep = (type === 'marble' || type === 'marble_black') ? 0.5 : 1; // marmer: 1 lembar = 2 m
                tex.repeat.set(rep, rep); // UV lantai dalam meter: 1 ubin tekstur = 1 m
                FLOOR_TEX_CACHE[type] = tex;
            }
            return FLOOR_TEX_CACHE[type];
        }

        function createFloorTexture(type) {
            const c = document.createElement('canvas');
            c.width = 512;
            c.height = 512;
            const g = c.getContext('2d');

            if (type === 'wood') {
                g.fillStyle = '#b07d4f';
                g.fillRect(0, 0, 512, 512);
                const planks = 8;
                const ph = 512 / planks;
                for (let i = 0; i < planks; i++) {
                    g.fillStyle = i % 2 === 0 ? '#a87446' : '#bc8858';
                    g.fillRect(0, i * ph, 512, ph - 2);
                    g.fillStyle = 'rgba(60, 30, 10, 0.25)';
                    g.fillRect(0, (i + 1) * ph - 2, 512, 2);
                }
            } else if (type === 'walnut') {
                g.fillStyle = '#5a3a26'; g.fillRect(0, 0, 512, 512);
                const pl = 6, ph2 = 512 / pl;
                for (let i = 0; i < pl; i++) {
                    g.fillStyle = i % 2 ? '#54351f' : '#654229'; g.fillRect(0, i * ph2, 512, ph2 - 2);
                    for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(20,10,4,' + (0.08 + Math.random() * 0.12) + ')'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y0 = i * ph2 + Math.random() * ph2; g.moveTo(0, y0); g.bezierCurveTo(170, y0 + (Math.random() - 0.5) * 8, 340, y0 + (Math.random() - 0.5) * 8, 512, y0); g.stroke(); }
                    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, (i + 1) * ph2 - 2, 512, 2);
                    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(((i * 211) % 400) + 40, i * ph2, 2, ph2);
                }
            } else if (type === 'parquet') {
                // Parket susun anyam (basket weave): kotak 128 px berisi 4 bilah, arah berselang-seling
                g.fillStyle = '#9b6b3f'; g.fillRect(0, 0, 512, 512);
                const tones = ['#b07a49', '#a46f40', '#bc8654', '#9a6638'];
                for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) {
                    const horiz = (bx + by) % 2 === 0;
                    for (let s = 0; s < 4; s++) {
                        g.fillStyle = tones[(bx * 3 + by * 5 + s) % 4];
                        if (horiz) g.fillRect(bx * 128, by * 128 + s * 32, 128, 31); else g.fillRect(bx * 128 + s * 32, by * 128, 31, 128);
                        g.strokeStyle = 'rgba(50,25,8,0.18)'; g.lineWidth = 1;
                        for (let q = 0; q < 3; q++) { g.beginPath(); if (horiz) { const y = by * 128 + s * 32 + 6 + q * 9; g.moveTo(bx * 128 + 4, y); g.lineTo(bx * 128 + 124, y + (q - 1) * 1.5); } else { const x = bx * 128 + s * 32 + 6 + q * 9; g.moveTo(x, by * 128 + 4); g.lineTo(x + (q - 1) * 1.5, by * 128 + 124); } g.stroke(); }
                    }
                }
            } else if (type === 'marble' || type === 'marble_black') {
                const dark = type === 'marble_black';
                g.fillStyle = dark ? '#17181c' : '#f3f2ee'; g.fillRect(0, 0, 512, 512);
                for (let i = 0; i < 40; i++) { g.fillStyle = dark ? 'rgba(255,255,255,' + (Math.random() * 0.03) + ')' : 'rgba(120,125,135,' + (Math.random() * 0.05) + ')'; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 30 + Math.random() * 90, 0, 6.28); g.fill(); }
                for (let v = 0; v < 7; v++) {
                    g.strokeStyle = dark ? (v % 3 === 0 ? 'rgba(212,175,95,0.75)' : 'rgba(235,235,240,0.5)') : 'rgba(95,100,112,' + (0.25 + Math.random() * 0.4) + ')';
                    g.lineWidth = 0.7 + Math.random() * 2.2; g.beginPath();
                    let x = Math.random() * 512, y = -10; g.moveTo(x, y);
                    while (y < 522) { x += (Math.random() - 0.5) * 70; y += 18 + Math.random() * 26; g.lineTo(x, y); if (Math.random() < 0.18) { g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 90, y + 30 + Math.random() * 30); g.moveTo(x, y); } }
                    g.stroke();
                }
            } else if (type === 'terrazzo') {
                g.fillStyle = '#e7e1d6'; g.fillRect(0, 0, 512, 512);
                const cs = ['#c9bfae', '#8c8576', '#d8cdbb', '#b0a591', '#6f6a5f', '#c98b6b', '#9fb1a4'];
                for (let i = 0; i < 520; i++) {
                    g.fillStyle = cs[Math.floor(Math.random() * cs.length)];
                    const cx = Math.random() * 512, cy = Math.random() * 512, r = 3 + Math.random() * 8;
                    g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + Math.random() * 0.8, rr = r * (0.6 + Math.random() * 0.6); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill();
                }
            } else if (type === 'tile') {
                g.fillStyle = '#e2e8f0';
                g.fillRect(0, 0, 512, 512);
                g.strokeStyle = '#94a3b8';
                g.lineWidth = 3;
                const step = 128;
                for (let x = 0; x <= 512; x += step) {
                    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke();
                    g.beginPath(); g.moveTo(0, x); g.lineTo(512, x); g.stroke();
                }
            } else {
                g.fillStyle = '#64748b';
                g.fillRect(0, 0, 512, 512);
                for (let i = 0; i < 1500; i++) {
                    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
                    g.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
                }
            }

            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(4, 4);
            return tex;
        }

        // -------------------- ATAP --------------------
        // Prisma penampang (u = bentang di sumbu z, v = tinggi) diekstrusi sepanjang x (lebar len); alas di y = 0
        function roofPrismGeo(len, pts) {
            const shape = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)));
            const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
            geo.translate(0, 0, -len / 2);
            geo.rotateY(Math.PI / 2); // ekstrusi z -> x, bentang u -> -z
            return geo;
        }

        // Atap perisai/limas: alas w x d, bubungan sepanjang sisi terpanjang pada tinggi h
        function roofHipGeo(w, d, h) {
            const alongX = w >= d;
            const L = alongX ? w : d, S = alongX ? d : w; // L panjang, S bentang
            const r = (L - S) / 2;
            const A = [-L / 2, 0, -S / 2], B = [L / 2, 0, -S / 2], C = [L / 2, 0, S / 2], D = [-L / 2, 0, S / 2];
            const R1 = [-r, h, 0], R2 = [r, h, 0];
            const tris = [
                D, C, R2, D, R2, R1,   // sisi depan
                B, A, R1, B, R1, R2,   // sisi belakang
                A, D, R1,              // ujung kiri
                C, B, R2,              // ujung kanan
                A, B, C, A, C, D       // alas
            ];
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
            geo.computeVertexNormals();
            if (!alongX) geo.rotateY(Math.PI / 2);
            return geo;
        }

        // Daftar geometri atap menurut jenis. Total ukuran = w (x) x d (z) x h (tinggi).
        function buildRoofMeshes(type, w, d, h) {
            if (type === 'roof_gable') return [roofPrismGeo(w, [[-d / 2, 0], [d / 2, 0], [0, h]])];
            if (type === 'roof_asym') return [roofPrismGeo(w, [[-d / 2, 0], [d / 2, 0], [-d * 0.18, h]])];
            if (type === 'roof_shed') return [roofPrismGeo(w, [[-d / 2, 0], [d / 2, 0], [d / 2, h], [-d / 2, h * 0.15]])];
            if (type === 'roof_hip') return [roofHipGeo(w, d, h)];
            if (type === 'roof_pyramid') return [roofHipGeo(w, d, h)];
            if (type === 'roof_L') {
                // Dua pelana saling memotong: sayap A sepanjang x (sisi depan), sayap B sepanjang z (sisi kiri)
                const dA = d * 0.5, wB = w * 0.5;
                const pitch = h / Math.max(dA, wB);
                const hA = pitch * dA, hB = pitch * wB;
                const a = roofPrismGeo(w, [[-dA / 2, 0], [dA / 2, 0], [0, hA]]);
                a.translate(0, 0, d / 4);
                const b = roofPrismGeo(d, [[-wB / 2, 0], [wB / 2, 0], [0, hB]]);
                b.rotateY(Math.PI / 2);
                b.translate(-w / 4, 0, 0);
                return [a, b];
            }
            if (type === 'roof_gambrel') {
                return [roofPrismGeo(w, [[-d / 2, 0], [-d * 0.36, h * 0.55], [0, h], [d * 0.36, h * 0.55], [d / 2, 0]])];
            }
            if (type === 'roof_barrel') {
                const pts = [];
                for (let k = 0; k <= 20; k++) { const a = (k / 20) * Math.PI; pts.push([Math.cos(a) * d / 2, Math.sin(a) * h]); }
                return [roofPrismGeo(w, pts)];
            }
            if (type === 'roof_flat') {
                const th = 0.18, pr = Math.max(0.15, h), pt = 0.12;
                const base = new THREE.BoxGeometry(w, th, d); base.translate(0, th / 2, 0);
                const mk = (bw, bd, x, z) => { const g = new THREE.BoxGeometry(bw, pr, bd); g.translate(x, th + pr / 2, z); return g; };
                return [base, mk(w, pt, 0, -d / 2 + pt / 2), mk(w, pt, 0, d / 2 - pt / 2), mk(pt, d - 2 * pt, -w / 2 + pt / 2, 0), mk(pt, d - 2 * pt, w / 2 - pt / 2, 0)];
            }
            if (type === 'roof_dome') { // kubah setengah bola (cocok untuk bangunan bulat)
                const g = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2);
                g.scale(w / 2, h, d / 2);
                return [g];
            }
            if (type === 'roof_cone') { // kerucut (cocok untuk menara / bangunan bulat)
                const g = new THREE.ConeGeometry(1, 1, 40, 1, false);
                g.translate(0, 0.5, 0); g.scale(w / 2, h, d / 2);
                return [g];
            }
            if (type === 'roof_joglo') { // tumpang sari: lereng landai, "brunjung" tegak, lalu puncak curam
                const a = 0.62;
                const hip = roofHipGeo(w * a, d * a, h * 0.46); hip.translate(0, h * 0.54, 0);
                return [frustumGeo(w, d, w * a, d * a, 0, h * 0.36), frustumGeo(w * a, d * a, w * a, d * a, h * 0.36, h * 0.54), hip];
            }
            if (type === 'roof_pagoda') { // tiga tingkat bersusun dengan tritisan, tiang pucuk di atas
                const tier = (s, th, y0) => { const g = roofHipGeo(w * s, d * s, th); g.translate(0, y0, 0); return g; };
                const core = new THREE.BoxGeometry(w * 0.3, h * 0.62, d * 0.3); core.translate(0, h * 0.31, 0);
                const spire = new THREE.CylinderGeometry(0.03, 0.05, h * 0.16, 8); spire.translate(0, h * 0.9, 0);
                return [tier(1, h * 0.4, 0), tier(0.66, h * 0.32, h * 0.3), tier(0.36, h * 0.28, h * 0.6), core, spire];
            }
            if (type === 'roof_dutch') { // perisai terpotong + pelana kecil di puncak
                const ht = h * 0.58, tw = w * 0.56, td = d * 0.4;
                const gab = roofPrismGeo(tw, [[-td / 2, 0], [td / 2, 0], [0, h - ht]]); gab.translate(0, ht, 0);
                return [frustumGeo(w, d, tw, td, 0, ht), gab];
            }
            if (type === 'roof_cross') { // dua pelana saling silang membentuk tanda plus
                const a = roofPrismGeo(w, [[-d * 0.31, 0], [d * 0.31, 0], [0, h]]);
                const b = roofPrismGeo(d, [[-w * 0.31, 0], [w * 0.31, 0], [0, h]]); b.rotateY(Math.PI / 2);
                return [a, b];
            }
            if (type === 'roof_butterfly') { // dua bidang miring tipis turun ke tengah (bentuk V)
                const t = 0.1;
                return [
                    roofPrismGeo(w, [[-d / 2, h], [0, h * 0.28], [0, h * 0.28 - t], [-d / 2, h - t]]),
                    roofPrismGeo(w, [[d / 2, h], [0, h * 0.28], [0, h * 0.28 - t], [d / 2, h - t]])
                ];
            }
            if (type === 'roof_sawtooth') { // gerigi: lereng landai naik lalu tegak (cocok untuk jendela cahaya)
                const n = Math.max(2, Math.round(d / 2));
                const top = [[-d / 2, h * 0.25]];
                for (let i = 1; i <= n; i++) { const u = -d / 2 + (d * i) / n; top.push([u, h]); if (i < n) top.push([u, h * 0.25]); }
                return [roofPrismGeo(w, [[-d / 2, 0], [d / 2, 0], ...top.slice().reverse()])];
            }
            if (type === 'roof_canopy') { // kanopi miring bertiang (teras / carport)
                const ang = Math.atan2(0.35, d), th = 0.1, y = h - 0.18;
                const slab = new THREE.BoxGeometry(w, th, d); slab.rotateX(ang); slab.translate(0, y, 0);
                const geos = [slab];
                [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
                    const z = sz * (d / 2 - 0.08), top = y - z * Math.tan(ang) - 0.07;
                    const p = new THREE.BoxGeometry(0.1, top, 0.1); p.translate(sx * (w / 2 - 0.08), top / 2, z); geos.push(p);
                });
                return geos;
            }
            if (type === 'roof_gableend') { // dinding segitiga di ujung atap pelana
                const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
                const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.1, d), bevelEnabled: false });
                g.translate(0, 0, -Math.max(0.1, d) / 2);
                return [g];
            }
            if (type === 'roof_truss') { // rangka kayu (kuda-kuda) tiap ~1 m sepanjang lebar
                const geos = [];
                const beam = (x, z1, y1, z2, y2, th) => {
                    const L = Math.hypot(z2 - z1, y2 - y1), ang = -Math.atan2(y2 - y1, z2 - z1);
                    const g = new THREE.BoxGeometry(th, th, L);
                    g.rotateX(ang);
                    g.translate(x, (y1 + y2) / 2, (z1 + z2) / 2);
                    return g;
                };
                const n = Math.max(2, Math.round(w / 1.0) + 1);
                for (let i = 0; i < n; i++) {
                    const x = -w / 2 + (w * i) / (n - 1), t = 0.07;
                    geos.push(beam(x, -d / 2, 0, d / 2, 0, t));
                    geos.push(beam(x, -d / 2, 0, 0, h, t));
                    geos.push(beam(x, d / 2, 0, 0, h, t));
                    geos.push(beam(x, 0, 0, 0, h, t * 0.8));
                    geos.push(beam(x, -d / 4, 0, 0, h * 0.5, t * 0.7));
                    geos.push(beam(x, d / 4, 0, 0, h * 0.5, t * 0.7));
                }
                [0.5, 0.0, -0.5].forEach(f => { // gording sepanjang x
                    const z = f * d / 2 * 0.95, y = h * (1 - Math.abs(f) * 0.95);
                    const g = new THREE.BoxGeometry(w, 0.07, 0.07); g.translate(0, y, z); geos.push(g);
                });
                return geos;
            }
            return [roofPrismGeo(w, [[-d / 2, 0], [d / 2, 0], [0, h]])];
        }

        // -------------------- PAGAR --------------------
        function instRow(group, geo, mat, matrices) {
            const im = new THREE.InstancedMesh(geo, mat, matrices.length);
            matrices.forEach((m, i) => im.setMatrixAt(i, m));
            im.instanceMatrix.needsUpdate = true;
            im.castShadow = true;
            group.add(im);
            return im;
        }

        // Pagar sepanjang x (panjang w), tebal d, tinggi h
        function buildFenceMeshes(group, type, w, d, h, color) {
            const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
            const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.6), roughness: 0.6 });
            const mk = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
            const posts = (step, pw) => {
                const n = Math.max(1, Math.ceil(w / step));
                const ms = [];
                for (let i = 0; i <= n; i++) ms.push(mk(-w / 2 + (w * i) / n, (h + 0.06) / 2, 0));
                instRow(group, new THREE.BoxGeometry(pw, h + 0.06, pw), dark, ms);
            };
            if (type === 'fence_picket') {
                const pitch = 0.13, n = Math.max(1, Math.floor(w / pitch));
                const ms = [];
                for (let i = 0; i < n; i++) ms.push(mk(-w / 2 + pitch / 2 + (w - pitch) * (n > 1 ? i / (n - 1) : 0.5), h * 0.45, 0));
                instRow(group, new THREE.BoxGeometry(0.07, h * 0.9, 0.02), mat, ms);
                [0.25, 0.7].forEach(f => {
                    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.03), dark);
                    rail.position.set(0, h * f, -0.03);
                    rail.castShadow = true;
                    group.add(rail);
                });
                posts(2, 0.1);
            } else if (type === 'fence_board') {
                const boards = 5, bh = h / (boards + 1.2);
                for (let i = 0; i < boards; i++) {
                    const b = new THREE.Mesh(new THREE.BoxGeometry(w, bh, 0.04), mat);
                    b.position.set(0, h * 0.08 + (i + 0.5) * (h * 0.92 / boards), 0.02);
                    b.castShadow = true;
                    group.add(b);
                }
                posts(2, 0.1);
            } else if (type === 'fence_bars') {
                const pitch = 0.12, n = Math.max(2, Math.floor(w / pitch));
                const bars = [], tips = [];
                for (let i = 0; i < n; i++) {
                    const x = -w / 2 + 0.05 + (w - 0.1) * (i / (n - 1));
                    bars.push(mk(x, h * 0.5, 0));
                    tips.push(mk(x, h + 0.03, 0));
                }
                instRow(group, new THREE.CylinderGeometry(0.013, 0.013, h, 6), mat, bars);
                instRow(group, new THREE.ConeGeometry(0.025, 0.07, 6), mat, tips);
                [0.12, 0.82].forEach(f => {
                    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.035), dark);
                    rail.position.set(0, h * f, 0);
                    group.add(rail);
                });
                posts(1.5, 0.07);
            } else { // gerbang
                const pw = 0.1;
                [-w / 2 + pw / 2, w / 2 - pw / 2].forEach(x => {
                    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, h + 0.15, pw), dark);
                    p.position.set(x, (h + 0.15) / 2, 0);
                    p.castShadow = true;
                    group.add(p);
                });
                const iw = w - 2 * pw;
                [0.1, 0.9].forEach(f => {
                    const rail = new THREE.Mesh(new THREE.BoxGeometry(iw, 0.05, 0.04), mat);
                    rail.position.set(0, h * f, 0);
                    group.add(rail);
                });
                const pitch = 0.12, n = Math.max(2, Math.floor(iw / pitch));
                const bars = [];
                for (let i = 0; i < n; i++) bars.push(mk(-iw / 2 + 0.03 + (iw - 0.06) * (i / (n - 1)), h * 0.5, 0));
                instRow(group, new THREE.CylinderGeometry(0.012, 0.012, h * 0.8, 6), mat, bars);
                const diag = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(iw, h * 0.8), 0.03, 0.03), mat);
                diag.position.set(0, h * 0.5, 0.02);
                diag.rotation.z = Math.atan2(h * 0.8, iw);
                group.add(diag);
            }
        }

        // -------------------- KAMAR MANDI, DAPUR, LISTRIK, UTILITAS (model sederhana, buatan sendiri) --------------------
        const FIXTURE_PREFIXES = ['san_', 'kit_', 'elec_', 'util_', 'lamp_', 'app_', 'fur_', 'gdn_'];
        // Lampu yang menempel/menggantung di plafon: ketinggiannya dihitung dari plafon, bukan dari lantai
        const CEILING_MOUNTED_TYPES = ['lamp_downlight', 'lamp_panel', 'lamp_tube', 'lamp_round', 'lamp_pendant', 'lamp_chandelier', 'app_ac_cassette', 'app_fan_ceiling'];
        // Perangkat yang bisa dinyalakan / dimatikan (tombol Nyala/Mati di panel properti)
        function isPowered(item) {
            const t = item && item.type;
            return typeof t === 'string' && (t.startsWith('lamp_') || t.startsWith('app_') || t === 'fur_tvset');
        }
        function isCeilingMounted(item) { return CEILING_MOUNTED_TYPES.includes(item.type); }
        const MAX_LAMP_LIGHTS = 10; // batas sumber cahaya nyata di mode malam (agar tetap ringan di ponsel)
        function isFixtureItem(item) { return typeof item.type === 'string' && FIXTURE_PREFIXES.some(p => item.type.startsWith(p)); }

        // Objek yang menempel di dinding: otomatis "menempel" ke dinding terdekat saat ditaruh / digeser
        const WALL_MOUNTED_TYPES = ['kit_hang', 'kit_hood', 'san_mirror', 'san_basin_wall', 'san_toilet_wall', 'san_urinal', 'lamp_wall', 'app_ac_split', 'app_tv_wall', 'app_fan_wall'];
        function isWallMounted(item) {
            return typeof item.type === 'string' && (item.type.startsWith('elec_') || WALL_MOUNTED_TYPES.includes(item.type));
        }

        // Tempelkan objek ke dinding: punggung objek menyentuh permukaan dinding, depan menghadap ke sisi tempat objek berada
        function mountToWall(item, preferWall) {
            let wall = preferWall, proj = null;
            if (wall) proj = projectPointOnWall(item.x, item.y, wall);
            else {
                let bd = Infinity;
                for (const w of state.walls) {
                    const p = projectPointOnWall(item.x, item.y, w);
                    if (p.dist < bd) { bd = p.dist; wall = w; proj = p; }
                }
            }
            if (!wall || !proj) return false;
            const len = wallLength(wall);
            if (len < 0.2) return false;
            const dx = (wall.x2 - wall.x1) / len, dy = (wall.y2 - wall.y1) / len;
            let nx = -dy, ny = dx; // normal dinding
            const side = ((item.x - proj.x) * nx + (item.y - proj.y) * ny) >= 0 ? 1 : -1;
            nx *= side; ny *= side;
            const off = wallThick(wall) / 2 + item.depth / 2;
            item.x = Math.round((proj.x + nx * off) * 1000) / 1000;
            item.y = Math.round((proj.y + ny * off) * 1000) / 1000;
            let deg = (Math.atan2(-nx, ny) * 180) / Math.PI;
            deg = ((Math.round(deg) % 360) + 360) % 360;
            item.rotation = deg;
            return true;
        }

        function buildFixtureMeshes(group, type, w, d, h, color) {
            if (window.RK && RK.has(type)) { RK.build(group, type, w, d, h, color); return; } // aset premium (rk-assets.js)
            if (type === 'lamp_garden' || type.startsWith('app_') || type.startsWith('fur_') || type.startsWith('gdn_')) {
                buildExtraMeshes(group, type, w, d, h, color); // AC, kipas, TV, kasur, lemari, taman
                return;
            }
            const ceramic = new THREE.MeshStandardMaterial({ color, roughness: 0.22 });
            const white = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
            const chrome = new THREE.MeshStandardMaterial({ color: '#d1d5db', metalness: 0.85, roughness: 0.2 });
            const gold = new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 0.8, roughness: 0.25 });
            const dark = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.5 });
            const body = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
            const top = new THREE.MeshStandardMaterial({ color: '#3f3f46', roughness: 0.35 });
            const water = new THREE.MeshStandardMaterial({ color: '#bfe3f2', roughness: 0.1, transparent: true, opacity: 0.85 });
            const glass = new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.28, roughness: 0.08, side: THREE.DoubleSide });
            const box = (bw, bh, bd, x, y, z, m = body, ry = 0, rx = 0) => boxMesh(group, bw, bh, bd, x, y, z, m, ry, rx);
            // Silinder elips (jari-jari x = rx, z = rz), tinggi hh, pusat di y
            const cyl = (rx, rz, hh, y, x, z, m, rt = 1, rb = 1) => {
                const g = new THREE.CylinderGeometry(rt, rb, hh, 28);
                const me = new THREE.Mesh(g, m);
                me.scale.set(rx, 1, rz); me.position.set(x, y, z); me.castShadow = true; group.add(me); return me;
            };
            const tap = (x, y, z) => {
                cyl(0.015, 0.015, 0.12, y + 0.06, x, z, chrome);
                box(0.02, 0.02, 0.1, x, y + 0.12, z + 0.05, chrome);
            };
            const doors = (bw, bh, bd, y0, n, zFront) => { // alur pintu + gagang pada sisi depan
                for (let i = 1; i < n; i++) box(0.006, bh * 0.94, 0.004, -bw / 2 + (bw * i) / n, y0 + bh / 2, zFront, dark);
                for (let i = 0; i < n; i++) box(0.12, 0.012, 0.015, -bw / 2 + (bw * (i + 0.5)) / n, y0 + bh * 0.88, zFront + 0.008, chrome);
            };

            switch (type) {
                case 'san_toilet': {
                    box(w * 0.92, h * 0.55, d * 0.24, 0, h - h * 0.275, -d / 2 + d * 0.12, ceramic);
                    cyl(w * 0.34, d * 0.28, 0.26, 0.13, 0, d * 0.1, ceramic, 1, 0.6);
                    cyl(w * 0.5, d * 0.4, 0.2, 0.34, 0, d * 0.1, ceramic, 1, 0.8);
                    cyl(w * 0.5, d * 0.4, 0.035, 0.45, 0, d * 0.1, white);
                    cyl(0.02, 0.02, 0.02, h + 0.01, 0, -d / 2 + d * 0.12, chrome);
                    break;
                }
                case 'san_toilet_wall': {
                    cyl(w * 0.5, d * 0.42, 0.22, 0.13, 0, d * 0.05, ceramic, 1, 0.75);
                    cyl(w * 0.5, d * 0.42, 0.035, 0.25, 0, d * 0.05, white);
                    box(w * 0.9, 0.95, 0.1, 0, 0.45, -d / 2 + 0.05, white);   // rangka tangki tertanam
                    box(0.22, 0.14, 0.015, 0, 0.78, -d / 2 + 0.105, chrome);  // plat tombol bilas
                    break;
                }
                case 'san_bidet': {
                    cyl(w * 0.5, d * 0.42, 0.28, 0.14, 0, d * 0.05, ceramic, 1, 0.65);
                    cyl(w * 0.42, d * 0.34, 0.02, h + 0.0, 0, d * 0.05, water);
                    tap(0, h, -d * 0.3);
                    break;
                }
                case 'san_urinal': {
                    cyl(w * 0.5, d * 0.5, h, h / 2, 0, 0, ceramic, 0.75, 1);
                    cyl(0.015, 0.015, 0.3, h + 0.12, 0, -d * 0.3, chrome);
                    break;
                }
                case 'san_basin_pedestal': {
                    cyl(w * 0.14, d * 0.14, h - 0.2, (h - 0.2) / 2, 0, -d * 0.1, ceramic, 1, 1.3);
                    cyl(w * 0.5, d * 0.5, 0.17, h - 0.1, 0, 0, ceramic, 1, 0.55);
                    cyl(w * 0.4, d * 0.38, 0.02, h - 0.018, 0, 0, water);
                    tap(0, h - 0.02, -d * 0.38);
                    break;
                }
                case 'san_basin_vanity': {
                    box(w, h - 0.05, d, 0, (h - 0.05) / 2, 0, body);
                    box(w + 0.02, 0.05, d + 0.02, 0, h - 0.025, 0, white);
                    doors(w, h - 0.12, d, 0.04, 2, d / 2 + 0.002);
                    cyl(w * 0.2, d * 0.32, 0.13, h + 0.065, 0, 0, white, 1, 0.75);
                    tap(0, h + 0.1, -d * 0.35);
                    break;
                }
                case 'san_basin_wall': {
                    cyl(w * 0.5, d * 0.5, h, h / 2, 0, 0, ceramic, 1, 0.55);
                    cyl(w * 0.4, d * 0.38, 0.02, h - 0.012, 0, 0, water);
                    tap(0, h - 0.015, -d * 0.38);
                    break;
                }
                case 'san_bath_oval': {
                    cyl(w / 2, d / 2, h, h / 2, 0, 0, ceramic, 1, 0.82);
                    cyl(w / 2 * 0.9, d / 2 * 0.84, 0.02, h - 0.07, 0, 0, water);
                    tap(-w / 2 + 0.16, h, 0);
                    break;
                }
                case 'san_bath_rect': {
                    box(w, h, d, 0, h / 2, 0, ceramic);
                    box(w - 0.14, 0.02, d - 0.14, 0, h - 0.06, 0, water);
                    tap(-w / 2 + 0.12, h, 0);
                    break;
                }
                case 'san_shower_box': {
                    box(w, 0.07, d, 0, 0.035, 0, white);
                    cyl(0.04, 0.04, 0.008, 0.074, 0, 0, dark);
                    box(w, h - 0.1, 0.02, 0, 0.07 + (h - 0.1) / 2, d / 2 - 0.01, glass);       // depan
                    box(0.02, h - 0.1, d, w / 2 - 0.01, 0.07 + (h - 0.1) / 2, 0, glass);        // samping
                    [[-w / 2 + 0.015, d / 2 - 0.015], [w / 2 - 0.015, d / 2 - 0.015], [w / 2 - 0.015, -d / 2 + 0.015]].forEach(([x, z]) => box(0.03, h - 0.07, 0.03, x, 0.07 + (h - 0.07) / 2, z, body));
                    box(w, 0.03, 0.03, 0, h - 0.015, d / 2 - 0.015, body); box(0.03, 0.03, d, w / 2 - 0.015, h - 0.015, 0, body);
                    cyl(0.012, 0.012, h - 0.3, 0.15 + (h - 0.3) / 2, -w / 2 + 0.12, -d / 2 + 0.08, gold);
                    box(0.02, 0.02, 0.2, -w / 2 + 0.12, h - 0.2, -d / 2 + 0.17, gold);
                    cyl(0.1, 0.1, 0.02, h - 0.22, -w / 2 + 0.12, -d / 2 + 0.28, gold);
                    break;
                }
                case 'san_shower_open': {
                    box(w, 0.06, d, 0, 0.03, 0, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
                    box(0.02, h - 0.06, d * 0.85, w / 2 - 0.01, 0.06 + (h - 0.06) / 2, 0, glass);
                    box(0.04, 0.04, d * 0.85, w / 2 - 0.02, h - 0.02, 0, chrome);
                    cyl(0.012, 0.012, h - 0.4, 0.2 + (h - 0.4) / 2, -w / 2 + 0.1, -d / 2 + 0.08, gold);
                    cyl(0.11, 0.11, 0.02, h - 0.22, -w / 2 + 0.1, -d / 2 + 0.2, gold);
                    break;
                }
                case 'san_cabinet': {
                    box(w, h, d, 0, h / 2, 0, body);
                    doors(w, h * 0.9, d, h * 0.05, 1, d / 2 + 0.002);
                    box(0.01, 0.012, 0.015, w * 0.3, h * 0.5, d / 2 + 0.01, chrome);
                    break;
                }
                case 'san_shelf': {
                    const wood = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
                    [-1, 1].forEach(s => {
                        box(0.035, h, 0.035, s * (w / 2 - 0.02), h / 2, -d / 2 + 0.03, wood, 0, 0.06);
                        box(0.035, h, 0.035, s * (w / 2 - 0.02), h / 2, d / 2 - 0.03, wood, 0, -0.06);
                    });
                    for (let i = 0; i < 4; i++) box(w, 0.025, d * (0.7 + i * 0.07), 0, 0.2 + i * (h - 0.3) / 3.2, 0, wood);
                    break;
                }
                case 'san_mirror': {
                    box(w, h, d, 0, h / 2, 0, body);
                    box(w - 0.05, h - 0.05, d * 0.6, 0, h / 2, d * 0.35, new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.05 }));
                    break;
                }
                case 'kit_base': {
                    box(w, h - 0.04, d - 0.02, 0, (h - 0.04) / 2, -0.01, body);
                    box(w + 0.01, 0.04, d, 0, h - 0.02, 0, top);
                    doors(w, h - 0.14, d, 0.07, Math.max(1, Math.round(w / 0.45)), d / 2 - 0.005);
                    break;
                }
                case 'kit_sink': {
                    box(w, h - 0.04, d - 0.02, 0, (h - 0.04) / 2, -0.01, body);
                    box(w + 0.01, 0.04, d, 0, h - 0.02, 0, top);
                    doors(w, h - 0.14, d, 0.07, Math.max(1, Math.round(w / 0.45)), d / 2 - 0.005);
                    box(w * 0.4, 0.02, d * 0.7, -w * 0.12, h + 0.0, 0, chrome);
                    box(w * 0.4 - 0.08, 0.025, d * 0.7 - 0.08, -w * 0.12, h + 0.004, 0, new THREE.MeshStandardMaterial({ color: '#9ca3af', metalness: 0.7, roughness: 0.4 }));
                    tap(-w * 0.12, h, -d * 0.36);
                    break;
                }
                case 'kit_hob': {
                    box(w, h - 0.04, d - 0.02, 0, (h - 0.04) / 2, -0.01, body);
                    box(w + 0.01, 0.04, d, 0, h - 0.02, 0, top);
                    box(w * 0.88, 0.012, d * 0.88, 0, h + 0.006, 0, dark);
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
                        cyl(w * 0.15, d * 0.15, 0.006, h + 0.015, sx * w * 0.22, sz * d * 0.22, new THREE.MeshStandardMaterial({ color: '#52525b', roughness: 0.4 }));
                    });
                    box(w * 0.86, h * 0.5, 0.02, 0, h * 0.42, d / 2 - 0.005, dark);   // pintu oven
                    box(w * 0.6, 0.02, 0.03, 0, h * 0.62, d / 2 + 0.012, chrome);
                    break;
                }
                case 'kit_hang': {
                    box(w, h, d, 0, h / 2, 0, body);
                    doors(w, h * 0.92, d, h * 0.04, Math.max(1, Math.round(w / 0.4)), d / 2 + 0.002);
                    break;
                }
                case 'kit_tall': {
                    box(w, h, d, 0, h / 2, 0, body);
                    box(0.006, h * 0.94, 0.004, 0, h / 2, d / 2 + 0.002, dark);
                    box(0.012, 0.3, 0.02, -0.05, h * 0.5, d / 2 + 0.012, chrome); box(0.012, 0.3, 0.02, 0.05, h * 0.5, d / 2 + 0.012, chrome);
                    break;
                }
                case 'kit_fridge': {
                    const steel = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.35 });
                    box(w, h, d, 0, h / 2, 0, steel);
                    box(w * 0.98, 0.008, 0.004, 0, h * 0.35, d / 2 + 0.002, dark);
                    box(0.02, h * 0.18, 0.03, w * 0.38, h * 0.52, d / 2 + 0.018, chrome); box(0.02, h * 0.12, 0.03, w * 0.38, h * 0.22, d / 2 + 0.018, chrome);
                    break;
                }
                case 'kit_island': {
                    box(w, h - 0.05, d, 0, (h - 0.05) / 2, 0, body);
                    box(w + 0.04, 0.05, d + 0.3, 0, h - 0.025, 0.15, top);
                    doors(w, h - 0.15, d, 0.07, Math.max(2, Math.round(w / 0.5)), -d / 2 - 0.002);
                    box(0.6, 0.012, 0.5, -w * 0.2, h + 0.006, -d * 0.1, dark);
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => cyl(0.07, 0.07, 0.006, h + 0.015, -w * 0.2 + sx * 0.14, -d * 0.1 + sz * 0.11, new THREE.MeshStandardMaterial({ color: '#52525b' })));
                    for (let i = -1; i <= 1; i++) { // 3 bangku bar
                        cyl(0.17, 0.17, 0.05, 0.66, i * w * 0.28, d / 2 + 0.45, dark);
                        cyl(0.025, 0.025, 0.64, 0.32, i * w * 0.28, d / 2 + 0.45, chrome);
                    }
                    break;
                }
                case 'kit_hood': {
                    const steel = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.35 });
                    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.72, h * 0.4, 4, 1), steel);
                    canopy.rotation.y = Math.PI / 4; canopy.scale.set(w * 1.0 / 1.0, 1, d * 1.0 / 1.0); canopy.position.set(0, h * 0.2, d * 0.1); canopy.castShadow = true; group.add(canopy);
                    box(w * 0.32, h * 0.6, d * 0.35, 0, h * 0.7, -d * 0.2, steel);
                    break;
                }
                case 'elec_outlet': {
                    box(w, h, d, 0, h / 2, 0, white);
                    [-1, 1].forEach(s => { cyl(0.007, 0.007, 0.012, h / 2, s * w * 0.17, d / 2 + 0.002, dark).rotation.x = Math.PI / 2; });
                    box(0.014, 0.004, 0.004, 0, h * 0.75, d / 2 + 0.002, chrome);
                    break;
                }
                case 'elec_outlet2': {
                    [-1, 1].forEach(s => {
                        box(w / 2 - 0.004, h, d, s * w / 4, h / 2, 0, white);
                        [-1, 1].forEach(t => { cyl(0.007, 0.007, 0.012, h / 2, s * w / 4 + t * 0.017, d / 2 + 0.002, dark).rotation.x = Math.PI / 2; });
                    });
                    break;
                }
                case 'elec_outlet3': {
                    box(w, h, d, 0, h / 2, 0, dark);
                    for (let i = -1; i <= 1; i++) {
                        cyl(0.03, 0.03, 0.01, h / 2, i * w * 0.31, d / 2 + 0.002, new THREE.MeshStandardMaterial({ color: '#0a0a0a' })).rotation.x = Math.PI / 2;
                        [-1, 1].forEach(t => { cyl(0.004, 0.004, 0.012, h / 2, i * w * 0.31 + t * 0.012, d / 2 + 0.006, chrome).rotation.x = Math.PI / 2; });
                    }
                    break;
                }
                case 'elec_switch': {
                    box(w, h, d, 0, h / 2, 0, white);
                    box(w * 0.5, h * 0.62, 0.008, 0, h / 2, d / 2 + 0.003, new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.4 }));
                    break;
                }
                case 'elec_panel': {
                    box(w, h, d, 0, h / 2, 0, body);
                    box(w - 0.04, h - 0.04, 0.01, 0, h / 2, d / 2 + 0.003, new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 }));
                    for (let i = 0; i < 6; i++) box(0.035, 0.055, 0.02, -w * 0.3 + (i % 3) * 0.09, h * 0.62 - Math.floor(i / 3) * 0.11, d / 2 + 0.012, dark);
                    box(0.02, 0.05, 0.02, w * 0.38, h * 0.2, d / 2 + 0.012, new THREE.MeshStandardMaterial({ color: '#dc2626' }));
                    break;
                }
                case 'util_tank': {
                    const th = h * 0.62, rr = w * 0.35;
                    const steel = new THREE.MeshStandardMaterial({ color: '#7c4a2d', roughness: 0.6, metalness: 0.3 });
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
                        box(0.07, th, 0.07, sx * rr, th / 2, sz * rr, steel);
                        box(0.2, 0.06, 0.2, sx * rr, 0.03, sz * rr, new THREE.MeshStandardMaterial({ color: '#6b7280' }));
                    });
                    [0.3, 0.62].forEach(f => {
                        const y = th * f;
                        box(rr * 2, 0.05, 0.05, 0, y, -rr, steel); box(rr * 2, 0.05, 0.05, 0, y, rr, steel);
                        box(0.05, 0.05, rr * 2, -rr, y, 0, steel); box(0.05, 0.05, rr * 2, rr, y, 0, steel);
                    });
                    // Palang silang (X) di keempat sisi menara, di antara dua cincin
                    const segH = th * 0.32, yMid = th * 0.46, len = Math.hypot(rr * 2, segH), ang = Math.atan2(segH, rr * 2);
                    for (let face = 0; face < 4; face++) {
                        const g2 = new THREE.Group();
                        g2.rotation.y = (face * Math.PI) / 2;
                        g2.position.set(0, 0, 0);
                        group.add(g2);
                        [ang, -ang].forEach(a => {
                            const m = boxMesh(g2, len, 0.035, 0.035, 0, yMid, rr, steel);
                            m.rotation.z = a;
                        });
                    }
                    cyl(rr * 1.35, rr * 1.35, 0.08, th + 0.04, 0, 0, new THREE.MeshStandardMaterial({ color: '#6b7280' }));
                    cyl(w * 0.42, w * 0.42, h * 0.27, th + 0.08 + h * 0.135, 0, 0, new THREE.MeshStandardMaterial({ color, roughness: 0.45 }));
                    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.46, h * 0.09, 28), new THREE.MeshStandardMaterial({ color: '#60a5fa', roughness: 0.45 }));
                    roof.position.y = th + 0.08 + h * 0.27 + h * 0.045; roof.castShadow = true; group.add(roof);
                    [-1, 1].forEach(s => box(0.03, th + 0.3, 0.03, rr + 0.12, (th + 0.3) / 2, s * 0.14, steel));
                    for (let i = 1; i < th / 0.3; i++) box(0.03, 0.03, 0.3, rr + 0.12, i * 0.3, 0, steel);
                    break;
                }
                case 'util_tank_roof': {
                    const legH = 0.3;
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.08, legH, 0.08, sx * w * 0.32, legH / 2, sz * d * 0.32, new THREE.MeshStandardMaterial({ color: '#6b7280' })));
                    cyl(w * 0.5, d * 0.5, h - legH - 0.1, legH + (h - legH - 0.1) / 2, 0, 0, new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
                    const lid = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.4 }));
                    lid.scale.set(w * 0.5, 0.1, d * 0.5); lid.position.y = h - 0.1; lid.castShadow = true; group.add(lid);
                    [0.3, 0.6].forEach(f => cyl(w * 0.505, d * 0.505, 0.03, legH + (h - legH - 0.1) * f, 0, 0, new THREE.MeshStandardMaterial({ color: '#1e3a8a' })));
                    break;
                }
                // ----- Lampu: model + (mode malam) sumber cahaya -----
                case 'lamp_downlight': {
                    cyl(w / 2, d / 2, h, h / 2, 0, 0, white);
                    cyl(w * 0.36, d * 0.36, 0.006, 0.002, 0, 0, lampBulb());
                    lampLight(group, 0, -0.04, 0, 0.55, 4.5);
                    break;
                }
                case 'lamp_panel': {
                    box(w, h, d, 0, h / 2, 0, ceramic);
                    box(w - 0.05, 0.006, d - 0.05, 0, 0.002, 0, lampBulb());
                    lampLight(group, 0, -0.12, 0, 0.9, 6);
                    break;
                }
                case 'lamp_tube': {
                    box(w, h, d, 0, h / 2, 0, ceramic);
                    box(w - 0.04, 0.01, d - 0.02, 0, 0.004, 0, lampBulb());
                    lampLight(group, 0, -0.1, 0, 0.8, 5);
                    break;
                }
                case 'lamp_round': {
                    cyl(w / 2, d / 2, 0.02, h - 0.01, 0, 0, white);
                    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lampBulb(true));
                    dome.scale.set(w / 2, h - 0.02, d / 2); dome.position.y = h - 0.02; dome.castShadow = false; group.add(dome);
                    lampLight(group, 0, 0.02, 0, 0.8, 5.5);
                    break;
                }
                case 'lamp_pendant': {
                    const shadeH = Math.min(0.28, h * 0.4);
                    cyl(0.006, 0.006, h - shadeH, shadeH + (h - shadeH) / 2, 0, 0, dark);
                    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, w / 2, shadeH, 28, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide }));
                    shade.position.y = shadeH / 2; shade.castShadow = true; group.add(shade);
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), lampBulb());
                    bulb.position.y = shadeH * 0.45; group.add(bulb);
                    lampLight(group, 0, shadeH * 0.4, 0, 0.9, 5);
                    break;
                }
                case 'lamp_chandelier': {
                    const gold = new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.3 });
                    cyl(0.012, 0.012, h * 0.5, h - h * 0.25, 0, 0, gold);                        // batang gantung
                    cyl(0.05, 0.05, 0.05, h * 0.52, 0, 0, gold);                                 // badan tengah
                    const arms = 6, r = w * 0.4;
                    for (let i = 0; i < arms; i++) {
                        const a = (i / arms) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
                        boxMesh(group, r, 0.012, 0.012, Math.cos(a) * r / 2, h * 0.52, Math.sin(a) * r / 2, gold, -a);  // lengan
                        cyl(0.012, 0.012, 0.1, h * 0.52 + 0.05, x, z, gold);                    // dudukan lilin
                        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), lampBulb());
                        bulb.position.set(x, h * 0.52 + 0.13, z); group.add(bulb);
                        const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.025), new THREE.MeshStandardMaterial({ color: '#dbeafe', transparent: true, opacity: 0.7, roughness: 0.05 }));
                        drop.position.set(x, h * 0.52 - 0.07, z); group.add(drop);
                    }
                    lampLight(group, 0, h * 0.55, 0, 1.1, 7);
                    break;
                }
                case 'lamp_wall': {
                    box(w * 0.5, h, 0.02, 0, h / 2, -d / 2 + 0.01, body);
                    const shade = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.28, h * 0.6, 22, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
                    shade.position.set(0, h * 0.5, -d / 2 + d * 0.5); group.add(shade);
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), lampBulb());
                    bulb.position.set(0, h * 0.5, -d / 2 + d * 0.5); group.add(bulb);
                    lampLight(group, 0, h * 0.5, d * 0.3, 0.6, 4);
                    break;
                }
                case 'lamp_floor': {
                    cyl(w * 0.32, d * 0.32, 0.03, 0.015, 0, 0, dark);
                    cyl(0.012, 0.012, h - 0.3, 0.03 + (h - 0.3) / 2, 0, 0, dark);
                    const shade = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.28, w * 0.46, 0.3, 28, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide }));
                    shade.position.y = h - 0.17; shade.castShadow = true; group.add(shade);
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), lampBulb());
                    bulb.position.y = h - 0.2; group.add(bulb);
                    lampLight(group, 0, h - 0.2, 0, 0.8, 5);
                    break;
                }
                case 'lamp_table': {
                    cyl(w * 0.3, d * 0.3, 0.03, 0.015, 0, 0, dark);
                    cyl(0.015, 0.015, h * 0.5, 0.03 + h * 0.25, 0, 0, dark);
                    const shade = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.26, w * 0.46, h * 0.38, 24, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide }));
                    shade.position.y = h - h * 0.2; shade.castShadow = true; group.add(shade);
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), lampBulb());
                    bulb.position.y = h - h * 0.24; group.add(bulb);
                    lampLight(group, 0, h - h * 0.24, 0, 0.5, 3.5);
                    break;
                }
                default:
                    box(w, h, d, 0, h / 2, 0, body);
            }
        }

        // Bola lampu: menyala terang di mode malam, redup di mode siang
        let currentItemOn = true;     // status nyala/mati benda yang sedang dibangun (default nyala)
        let fanSpinners = [];         // baling-baling kipas yang berputar: { obj, axis, speed }
        function lampBulb(translucent = false) {
            const lit = state.nightMode && currentItemOn;
            return new THREE.MeshBasicMaterial({ color: !currentItemOn ? '#9ca3af' : lit ? '#fff3c4' : '#ece5d2', transparent: translucent, opacity: translucent ? 0.92 : 1 });
        }
        // Sumber cahaya nyata (hanya mode malam, maksimal MAX_LAMP_LIGHTS agar tetap ringan)
        let litLampIds = new Set();   // lampu yang benar-benar diberi sumber cahaya (terpilih)
        let currentLampLit = false;   // penanda untuk lampu yang sedang dibangun
        // Pilih maksimal MAX_LAMP_LIGHTS lampu yang menyala. Prioritas: lampu hias/gantung, lalu dinding/berdiri/meja, lalu plafon, terakhir downlight
        function chooseLitLamps() {
            litLampIds = new Set();
            if (!state.nightMode) return;
            const rank = { lamp_chandelier: 0, lamp_pendant: 0, lamp_wall: 1, lamp_floor: 1, lamp_table: 1, lamp_garden: 1, lamp_panel: 2, lamp_round: 2, lamp_tube: 2, lamp_downlight: 3 };
            const all = [];
            for (let i = 0; i <= state.activeLevel; i++) state.levels[i].furniture.forEach(f => { if (rank[f.type] !== undefined && f.on !== false) all.push(f); });
            all.sort((a, b) => rank[a.type] - rank[b.type]);
            all.slice(0, MAX_LAMP_LIGHTS).forEach(f => litLampIds.add(f.id));
        }
        function lampLight(group, x, y, z, intensity, distance) {
            if (!state.nightMode || !currentLampLit) return;
            const l = new THREE.PointLight(0xffe2ad, intensity, distance, 2);
            l.position.set(x, y, z);
            group.add(l);
        }

        // -------------------- AC, KIPAS, TV, KASUR, LEMARI, TAMAN (model prosedural, buatan sendiri) --------------------
        let tvScreenTex = null;
        function getTvScreenTexture() {
            if (tvScreenTex) return tvScreenTex;
            const c = document.createElement('canvas'); c.width = 128; c.height = 72;
            const g = c.getContext('2d');
            const grd = g.createLinearGradient(0, 0, 128, 72);
            grd.addColorStop(0, '#1e3a8a'); grd.addColorStop(0.55, '#0ea5e9'); grd.addColorStop(1, '#a855f7');
            g.fillStyle = grd; g.fillRect(0, 0, 128, 72);
            g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(10, 46, 62, 6); g.fillRect(10, 56, 40, 5);
            g.beginPath(); g.arc(98, 26, 12, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fill();
            tvScreenTex = new THREE.CanvasTexture(c);
            return tvScreenTex;
        }
        // Pengacak deterministik: bentuk tanaman sama setiap kali adegan dibangun ulang
        function seeded(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

        // Bidang atap berbentuk limas terpotong: alas (w0 x d0) di y0 menyempit ke (w1 x d1) di y1, dengan tutup atas
        function frustumGeo(w0, d0, w1, d1, y0, y1) {
            const a = [-w0 / 2, y0, -d0 / 2], b = [w0 / 2, y0, -d0 / 2], c = [w0 / 2, y0, d0 / 2], e = [-w0 / 2, y0, d0 / 2];
            const A = [-w1 / 2, y1, -d1 / 2], B = [w1 / 2, y1, -d1 / 2], C = [w1 / 2, y1, d1 / 2], E = [-w1 / 2, y1, d1 / 2];
            const tris = [e, c, C, e, C, E, b, a, A, b, A, B, a, e, E, a, E, A, c, b, B, c, B, C, A, B, C, A, C, E];
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
            geo.computeVertexNormals();
            return geo;
        }

        function buildExtraMeshes(group, type, w, d, h, color) {
            const on = currentItemOn;
            const M = (c, r = 0.7, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, extra || {}));
            const body = M(color, 0.6), white = M('#f8fafc', 0.45), dark = M('#1f2937', 0.5), black = M('#0b0f14', 0.3);
            const wood = M('#8b5a2b', 0.65), chrome = M('#d1d5db', 0.2, { metalness: 0.85 }), trunk = M('#6b4423', 0.9);
            const stone = M('#8b8f98', 0.9), soil = M('#5b3a29', 0.95);
            const leaf = M(color, 0.85), leafB = M(new THREE.Color(color).offsetHSL(0, 0, 0.07), 0.85), leafD = M(new THREE.Color(color).offsetHSL(0, 0, -0.07), 0.85);
            const water = M('#38bdf8', 0.1, { transparent: true, opacity: 0.8 });
            const green = M('#3f9142', 0.85), greenB = M('#58a84a', 0.85); // daun tetap hijau walau warna benda diubah (bak, bedengan, pergola)
            const box = (bw, bh, bd, x, y, z, m = body, ry = 0, rx = 0) => boxMesh(group, bw, bh, bd, x, y, z, m, ry, rx);
            const cyl = (rt, rb, hh, x, y, z, m = body, seg = 20) => {
                const me = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, hh, seg), m);
                me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; group.add(me); return me;
            };
            const ball = (r, x, y, z, m, sx = 1, sy = 1, sz = 1, detail = 1) => {
                const me = new THREE.Mesh(new THREE.DodecahedronGeometry(r, detail), m);
                me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = me.receiveShadow = true; group.add(me); return me;
            };
            const smooth = (r, x, y, z, m, sx = 1, sy = 1, sz = 1) => {
                const me = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), m);
                me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = true; group.add(me); return me;
            };
            const cone = (r, hh, x, y0, z, m, seg = 16) => {
                const me = new THREE.Mesh(new THREE.ConeGeometry(r, hh, seg), m);
                me.position.set(x, y0 + hh / 2, z); me.castShadow = true; group.add(me); return me;
            };
            const beam = (x1, y1, z1, x2, y2, z2, t, m = body) => { // balok tipis dari titik ke titik
                const dir = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1), len = dir.length();
                const me = new THREE.Mesh(new THREE.BoxGeometry(t, t, len), m);
                me.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
                me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
                me.castShadow = true; group.add(me); return me;
            };
            const screen = (sw, sh, x, y, z) => {
                const m = on ? new THREE.MeshBasicMaterial({ map: getTvScreenTexture() }) : M('#0b0f14', 0.1, { metalness: 0.4 });
                const me = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), m);
                me.position.set(x, y, z); group.add(me); return me;
            };
            const led = (x, y, z, s = 0.02) => {
                const me = new THREE.Mesh(new THREE.BoxGeometry(s, s, 0.004), new THREE.MeshBasicMaterial({ color: on ? '#22c55e' : '#6b7280' }));
                me.position.set(x, y, z); group.add(me); return me;
            };
            const spin = (obj, axis, speed) => { if (on) fanSpinners.push({ obj, axis, speed }); };
            // Kepala kipas menghadap +z: sangkar (cincin) + baling-baling (3 bilah) yang berputar di sumbu z
            const fanHead = (cx, cy, cz, R) => {
                [R, R * 0.55].forEach(r => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 28), chrome); t.position.set(cx, cy, cz + 0.045); group.add(t); });
                const guard = new THREE.Mesh(new THREE.CircleGeometry(R, 28), new THREE.MeshBasicMaterial({ color: '#9ca3af', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
                guard.position.set(cx, cy, cz + 0.045); group.add(guard);
                for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(2 * R, 0.004, 0.004), chrome); sp.position.set(cx, cy, cz + 0.045); sp.rotation.z = (i * Math.PI) / 4; group.add(sp); }
                const rotor = new THREE.Group(); rotor.position.set(cx, cy, cz + 0.02);
                for (let i = 0; i < 3; i++) {
                    const pivot = new THREE.Group(); pivot.rotation.z = (i * Math.PI * 2) / 3 + 0.4;
                    const b = new THREE.Mesh(new THREE.BoxGeometry(R * 0.5, R * 0.82, 0.006), M('#cbd5e1', 0.4, { transparent: true, opacity: 0.85 }));
                    b.position.y = R * 0.5; b.rotation.y = 0.35; pivot.add(b); rotor.add(pivot);
                }
                const hub = new THREE.Mesh(new THREE.SphereGeometry(R * 0.14, 12, 8), dark); rotor.add(hub);
                group.add(rotor); spin(rotor, 'z', 0.3);
            };
            // Pucuk daun (palem / pisang): rantai 3 ruas yang melengkung turun, diputar mengelilingi (px,py,pz)
            const frond = (px, py, pz, yaw, L, wd, m, angles) => {
                const g = new THREE.Group(); g.position.set(px, py, pz); g.rotation.y = yaw;
                let cx = 0, cy = 0;
                angles.forEach(a => {
                    const l = L / angles.length;
                    const me = new THREE.Mesh(new THREE.BoxGeometry(l, 0.012, wd), m);
                    me.position.set(cx + Math.cos(a) * l / 2, cy + Math.sin(a) * l / 2, 0); me.rotation.z = a; me.castShadow = true; g.add(me);
                    cx += Math.cos(a) * l; cy += Math.sin(a) * l;
                });
                group.add(g);
            };
            const bookColors = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];
            const flowerColors = ['#f472b6', '#fbbf24', '#f87171', '#c084fc', '#fb923c', '#fde047'];

            // ----- Kasur -----
            const bedUnit = (bw, bd, y0, headH, bedding) => { // satu tempat tidur dengan alas dasar di y0
                const legH = 0.12;
                [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.06, legH + 0.02, 0.06, sx * (bw / 2 - 0.05), y0 + legH / 2, sz * (bd / 2 - 0.05), wood));
                box(bw, 0.2, bd, 0, y0 + legH + 0.1, 0, wood);
                box(bw * 0.96, 0.2, bd * 0.97, 0, y0 + legH + 0.3, 0.005, white);
                box(bw * 0.98, 0.045, bd * 0.6, 0, y0 + legH + 0.41, bd * 0.18, bedding);
                const np = bw > 1.3 ? 2 : 1;
                for (let i = 0; i < np; i++) box((bw * 0.9) / np - 0.04, 0.11, 0.36, -bw * 0.45 + ((i + 0.5) * bw * 0.9) / np, y0 + legH + 0.47, -bd / 2 + 0.28, white);
                if (headH > 0) box(bw + 0.04, headH, 0.08, 0, y0 + legH + headH / 2 + 0.04, -bd / 2 + 0.04, wood);
            };
            // ----- Rak / lemari -----
            const drawerFront = (bw, bh, x, y, z, m, knobs = 1) => {
                box(bw, bh, 0.02, x, y, z, m);
                for (let k = 0; k < knobs; k++) smooth(0.014, x + (knobs === 1 ? 0 : (k - 0.5) * bw * 0.4), y, z + 0.018, chrome);
            };
            const books = (bw, y, z, count, seed) => {
                const R = seeded(seed); let x = -bw / 2 + 0.03;
                for (let i = 0; i < count && x < bw / 2 - 0.05; i++) {
                    const th = 0.025 + R() * 0.03, bh = 0.2 + R() * 0.12;
                    box(th, bh, 0.2, x + th / 2, y + bh / 2, z, M(bookColors[Math.floor(R() * bookColors.length)], 0.8));
                    x += th + 0.004;
                }
            };
            const tvCabinet = (cw, ch, cd) => {
                [-1, 1].forEach(s => box(0.04, 0.12, cd * 0.85, s * (cw / 2 - 0.08), 0.06, 0, dark));
                box(cw, ch - 0.12, cd, 0, 0.12 + (ch - 0.12) / 2, 0, body);
                box(cw + 0.02, 0.025, cd + 0.02, 0, ch - 0.0125 + 0.0, 0, wood);
                box(cw * 0.3, ch * 0.5, 0.008, 0, ch * 0.55, cd / 2 + 0.004, black); // ruang terbuka
                [-1, 1].forEach(s => { box(cw * 0.3, ch * 0.62, 0.02, s * cw * 0.32, ch * 0.55, cd / 2 + 0.008, M('#a16207', 0.6)); smooth(0.012, s * cw * 0.2, ch * 0.55, cd / 2 + 0.024, chrome); });
            };

            switch (type) {
                // ================= AC =================
                case 'app_ac_split': {
                    box(w, h * 0.78, d * 0.82, 0, h * 0.6, -d * 0.09, white);
                    box(w * 0.98, h * 0.2, d * 0.62, 0, h * 0.1, -d * 0.0, M('#e5e7eb', 0.4));
                    box(w * 0.88, 0.02, d * 0.5, 0, h * 0.04, d * 0.05, dark);               // lubang tiup bawah
                    for (let i = 0; i < 3; i++) box(w * 0.8, 0.004, 0.008, 0, h * 0.7 + i * 0.03, d * 0.323, M('#cbd5e1', 0.5)); // kisi atas
                    led(w * 0.38, h * 0.4, d * 0.324); led(w * 0.31, h * 0.4, d * 0.324, 0.012);
                    break;
                }
                case 'app_ac_cassette': {
                    box(w * 0.86, h * 0.55, d * 0.86, 0, h * 0.72, 0, M('#e5e7eb', 0.5));
                    box(w, h * 0.28, d, 0, h * 0.14, 0, white);
                    [-1, 1].forEach(s => { box(w * 0.66, 0.008, 0.06, 0, 0.002, s * (d / 2 - 0.09), dark); box(0.06, 0.008, d * 0.66, s * (w / 2 - 0.09), 0.002, 0, dark); });
                    box(w * 0.3, 0.008, d * 0.3, 0, 0.002, 0, M('#d1d5db', 0.6));
                    led(w * 0.4, h * 0.14, d / 2 + 0.002);
                    break;
                }
                case 'app_ac_standing': {
                    box(w, h, d, 0, h / 2, 0, white);
                    box(w * 0.8, 0.2, 0.02, 0, h * 0.82, d / 2 + 0.005, dark);
                    for (let i = 0; i < 4; i++) box(w * 0.74, 0.004, 0.01, 0, h * 0.78 + i * 0.045, d / 2 + 0.014, M('#9ca3af', 0.5));
                    box(w * 0.88, h * 0.08, 0.01, 0, h * 0.08, d / 2 + 0.005, M('#e5e7eb', 0.4));
                    box(0.16, 0.05, 0.004, 0, h * 0.62, d / 2 + 0.003, black);
                    led(w * 0.3, h * 0.62, d / 2 + 0.006);
                    break;
                }
                case 'app_ac_outdoor': {
                    [-1, 1].forEach(s => box(0.06, 0.06, d * 0.8, s * (w * 0.38), 0.03, 0, dark));
                    box(w, h - 0.06, d, 0, 0.06 + (h - 0.06) / 2, 0, body);
                    const cy = 0.06 + (h - 0.06) / 2;
                    const disk = cyl(Math.min(w, h) * 0.36, Math.min(w, h) * 0.36, 0.01, -w * 0.08, cy, d / 2 + 0.004, black, 28); disk.rotation.x = Math.PI / 2;
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.min(w, h) * 0.37, 0.01, 6, 30), chrome); ring.position.set(-w * 0.08, cy, d / 2 + 0.006); group.add(ring);
                    const rotor = new THREE.Group(); rotor.position.set(-w * 0.08, cy, d / 2 + 0.012);
                    for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.rotation.z = (i * Math.PI * 2) / 3; const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.17, 0.004), M('#9ca3af', 0.5)); b.position.y = 0.1; p.add(b); rotor.add(p); }
                    group.add(rotor); spin(rotor, 'z', 0.28);
                    for (let i = 0; i < 6; i++) box(0.004, h * 0.6, 0.01, w / 2 + 0.003, cy, -d * 0.35 + i * d * 0.13, M('#94a3b8', 0.6)); // kisi samping
                    break;
                }
                // ================= KIPAS =================
                case 'app_fan_stand': {
                    cyl(0.19, 0.2, 0.03, 0, 0.015, 0, dark);
                    cyl(0.018, 0.018, h * 0.62, 0, 0.03 + h * 0.31, 0, chrome);
                    const hy = h * 0.8;
                    box(0.1, 0.1, 0.14, 0, hy, -0.07, body);
                    fanHead(0, hy, 0, Math.min(w, d) * 0.4);
                    break;
                }
                case 'app_fan_desk': {
                    cyl(0.1, 0.11, 0.025, 0, 0.0125, -d * 0.1, dark);
                    cyl(0.015, 0.015, h * 0.4, 0, 0.025 + h * 0.2, -d * 0.1, chrome);
                    box(0.08, 0.08, 0.12, 0, h * 0.66, -d * 0.1 - 0.05, body);
                    fanHead(0, h * 0.66, -d * 0.1, Math.min(w, h) * 0.38);
                    break;
                }
                case 'app_fan_wall': {
                    box(0.16, 0.16, 0.025, 0, h * 0.6, -d / 2 + 0.013, dark);
                    box(0.04, 0.04, d * 0.5, 0, h * 0.6, -d / 2 + 0.2, body);
                    box(0.1, 0.1, 0.12, 0, h * 0.6, -d * 0.0 - 0.02, body);
                    fanHead(0, h * 0.6, -0.03, Math.min(w, h) * 0.42);
                    break;
                }
                case 'app_fan_ceiling': {
                    const rod = Math.max(0.05, h - 0.3);
                    cyl(0.07, 0.09, 0.05, 0, h - 0.025, 0, white);
                    cyl(0.012, 0.012, rod, 0, h - 0.05 - rod / 2, 0, chrome);
                    cyl(0.1, 0.11, 0.1, 0, 0.17, 0, body);
                    const rotor = new THREE.Group(); rotor.position.set(0, 0.14, 0);
                    const len = Math.max(0.3, w / 2 - 0.12);
                    for (let i = 0; i < 4; i++) {
                        const pivot = new THREE.Group(); pivot.rotation.y = (i * Math.PI) / 2;
                        const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.012, 0.13), M('#e7e5e4', 0.6));
                        b.position.x = 0.1 + len / 2; b.rotation.x = 0.1; b.castShadow = true; pivot.add(b);
                        const br = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.04), dark); br.position.x = 0.1; pivot.add(br);
                        rotor.add(pivot);
                    }
                    group.add(rotor); spin(rotor, 'y', 0.2);
                    smooth(0.085, 0, 0.065, 0, new THREE.MeshBasicMaterial({ color: on && state.nightMode ? '#fff3c4' : '#e5e7eb' }), 1, 0.55, 1);
                    break;
                }
                // ================= TV =================
                case 'app_tv_wall': {
                    box(w, h, d, 0, h / 2, 0, black);
                    screen(w * 0.95, h * 0.93, 0, h / 2, d / 2 + 0.002);
                    break;
                }
                case 'app_tv_stand': {
                    box(w * 0.42, 0.02, d * 0.95, 0, 0.01, 0, dark);
                    box(0.07, 0.08, 0.05, 0, 0.06, -d * 0.2, dark);
                    box(w, h - 0.1, 0.04, 0, 0.1 + (h - 0.1) / 2, -d * 0.2, black);
                    screen(w * 0.95, (h - 0.1) * 0.93, 0, 0.1 + (h - 0.1) / 2, -d * 0.2 + 0.022);
                    break;
                }
                // ================= KASUR =================
                case 'fur_bed_single': case 'fur_bed_queen': {
                    bedUnit(w, d, 0, h * 1.55, M(color, 0.85));
                    break;
                }
                case 'fur_bed_divan': {
                    box(w, h * 0.55, d, 0, h * 0.275, 0, wood);
                    box(w * 0.97, 0.2, d * 0.97, 0, h * 0.55 + 0.1, 0, white);
                    box(w * 0.99, 0.045, d * 0.6, 0, h * 0.55 + 0.21, d * 0.18, M(color, 0.85));
                    for (let i = 0; i < 2; i++) box(w * 0.4, 0.11, 0.36, -w * 0.23 + i * w * 0.46, h * 0.55 + 0.27, -d / 2 + 0.3, white);
                    box(w, h * 1.0, 0.07, 0, h * 0.5 + 0.05, -d / 2 + 0.035, M(color, 0.8));
                    break;
                }
                case 'fur_bed_bunk': {
                    const post = (x, z) => box(0.07, h, 0.07, x, h / 2, z, wood);
                    [-1, 1].forEach(sx => [-1, 1].forEach(sz => post(sx * (w / 2 - 0.035), sz * (d / 2 - 0.035))));
                    [0.28, 1.0].forEach((y, i) => {
                        box(w - 0.07, 0.06, d - 0.07, 0, y, 0, wood);
                        box(w - 0.12, 0.17, d - 0.12, 0, y + 0.115, 0, white);
                        box(w - 0.1, 0.04, (d - 0.12) * 0.6, 0, y + 0.215, (d - 0.12) * 0.18, M(color, 0.85));
                        box(w * 0.7, 0.1, 0.34, 0, y + 0.25, -d / 2 + 0.3, white);
                        box(w - 0.07, 0.3, 0.03, 0, y + 0.17, -d / 2 + 0.05, wood);
                    });
                    box(0.03, 0.3, d * 0.55, w / 2 - 0.03, 1.2, -d * 0.2, wood); // pengaman tempat atas
                    [0.35, 0.65, 0.95].forEach(y => box(0.34, 0.03, 0.03, -w / 2 + 0.25, y, d / 2 - 0.0, wood)); // tangga
                    [-1, 1].forEach(s => box(0.03, 1.15, 0.03, -w / 2 + 0.25 + s * 0.17, 0.6, d / 2 + 0.0, wood));
                    break;
                }
                case 'fur_bed_baby': {
                    const legs = 0.18;
                    box(w * 0.94, 0.04, d * 0.94, 0, legs + 0.12, 0, wood);
                    box(w * 0.9, 0.07, d * 0.9, 0, legs + 0.17, 0, white);
                    [-1, 1].forEach(sx => [-1, 1].forEach(sz => box(0.05, h, 0.05, sx * (w / 2 - 0.03), h / 2, sz * (d / 2 - 0.03), wood)));
                    [-1, 1].forEach(s => { box(w, 0.04, 0.04, 0, h - 0.03, s * (d / 2 - 0.03), wood); box(0.04, 0.04, d, s * (w / 2 - 0.03), h - 0.03, 0, wood); });
                    const nb = Math.max(4, Math.round(d / 0.09));
                    for (let i = 0; i < nb; i++) [-1, 1].forEach(s => box(0.015, h - 0.4, 0.015, s * (w / 2 - 0.03), legs + 0.2 + (h - 0.4) / 2, -d / 2 + 0.06 + ((d - 0.12) * i) / (nb - 1), wood));
                    const nw = Math.max(3, Math.round(w / 0.09));
                    for (let i = 0; i < nw; i++) [-1, 1].forEach(s => box(0.015, h - 0.4, 0.015, -w / 2 + 0.06 + ((w - 0.12) * i) / (nw - 1), legs + 0.2 + (h - 0.4) / 2, s * (d / 2 - 0.03), wood));
                    box(w * 0.8, 0.04, d * 0.5, 0, legs + 0.22, d * 0.12, M(color, 0.85));
                    break;
                }
                case 'fur_nightstand': {
                    box(w, h - 0.08, d, 0, 0.08 + (h - 0.08) / 2, 0, body);
                    box(w + 0.02, 0.025, d + 0.02, 0, h - 0.0125, 0, wood);
                    [-1, 1].forEach(sx => [-1, 1].forEach(sz => box(0.04, 0.08, 0.04, sx * (w / 2 - 0.04), 0.04, sz * (d / 2 - 0.04), dark)));
                    drawerFront(w * 0.86, (h - 0.14) * 0.44, 0, h * 0.74, d / 2 + 0.01, M('#b7791f', 0.6));
                    drawerFront(w * 0.86, (h - 0.14) * 0.44, 0, h * 0.36, d / 2 + 0.01, M('#b7791f', 0.6));
                    break;
                }
                // ================= LEMARI & RAK =================
                case 'fur_ward_2door': {
                    box(w * 0.96, 0.08, d * 0.9, 0, 0.04, -0.005, dark);
                    box(w, h - 0.08, d, 0, 0.08 + (h - 0.08) / 2, 0, body);
                    box(w + 0.03, 0.03, d + 0.02, 0, h - 0.015, 0, wood);
                    box(0.008, h * 0.88, 0.006, 0, h * 0.5, d / 2 + 0.003, dark);
                    [-1, 1].forEach(s => box(0.018, 0.28, 0.025, s * 0.06, h * 0.5, d / 2 + 0.014, chrome));
                    break;
                }
                case 'fur_ward_sliding': {
                    box(w * 0.98, 0.08, d * 0.9, 0, 0.04, -0.005, dark);
                    box(w, h - 0.08, d, 0, 0.08 + (h - 0.08) / 2, 0, M('#d6d3d1', 0.8));
                    box(w * 0.52, h - 0.14, 0.03, -w * 0.245, 0.08 + (h - 0.08) / 2, d / 2 - 0.005, body);
                    box(w * 0.52, h - 0.14, 0.03, w * 0.245, 0.08 + (h - 0.08) / 2, d / 2 + 0.03, M(new THREE.Color(color).offsetHSL(0, 0, -0.05), 0.7));
                    box(w * 0.36, h * 0.74, 0.006, w * 0.245, 0.08 + (h - 0.08) / 2, d / 2 + 0.048, M('#bfdbfe', 0.08, { transparent: true, opacity: 0.55 }));
                    [[-w * 0.03, d / 2 + 0.02], [w * 0.03 - 0.01, d / 2 + 0.05]].forEach(([x, z]) => box(0.015, h * 0.3, 0.02, x, h * 0.48, z, chrome));
                    box(w + 0.02, 0.03, d + 0.02, 0, h - 0.015, 0, wood);
                    break;
                }
                case 'fur_ward_open': {
                    box(0.03, h, d, -w / 2 + 0.015, h / 2, 0, body); box(0.03, h, d, w / 2 - 0.015, h / 2, 0, body); box(0.03, h, d, 0, h / 2, 0, body);
                    box(w, 0.03, d, 0, h - 0.015, 0, body); box(w, 0.04, d, 0, 0.1, 0, body);
                    box(w, h, 0.02, 0, h / 2, -d / 2 + 0.01, M(new THREE.Color(color).offsetHSL(0, 0, -0.08), 0.8));
                    [-1, 1].forEach(s => {
                        const cx = s * w * 0.25;
                        const rail = cyl(0.012, 0.012, w * 0.46, cx, h * 0.86, 0, chrome, 8); rail.rotation.z = Math.PI / 2;
                        box(w * 0.46, 0.025, d * 0.92, cx, h * 0.55 * (s > 0 ? 0.55 : 1) + (s > 0 ? 0.35 : 0.2), 0, body);
                        const R = seeded(s > 0 ? 3 : 9);
                        for (let i = 0; i < 6; i++) box(0.05, 0.62 + R() * 0.2, 0.32, cx - w * 0.2 + i * (w * 0.4 / 5), h * 0.86 - 0.34, 0, M(bookColors[Math.floor(R() * bookColors.length)], 0.9));
                    });
                    break;
                }
                case 'fur_dresser': {
                    [-1, 1].forEach(sx => [-1, 1].forEach(sz => box(0.05, 0.1, 0.05, sx * (w / 2 - 0.05), 0.05, sz * (d / 2 - 0.05), dark)));
                    box(w, h - 0.1, d, 0, 0.1 + (h - 0.1) / 2, 0, body);
                    box(w + 0.03, 0.03, d + 0.03, 0, h - 0.015, 0, wood);
                    for (let i = 0; i < 3; i++) drawerFront(w * 0.9, (h - 0.2) / 3 - 0.02, 0, 0.14 + ((h - 0.2) / 3) * (i + 0.5), d / 2 + 0.01, M('#b7791f', 0.6), 2);
                    break;
                }
                case 'fur_shelf_book': {
                    box(0.025, h, d, -w / 2 + 0.0125, h / 2, 0, body); box(0.025, h, d, w / 2 - 0.0125, h / 2, 0, body);
                    box(w, h, 0.012, 0, h / 2, -d / 2 + 0.006, M(new THREE.Color(color).offsetHSL(0, 0, -0.06), 0.8));
                    const n = Math.max(3, Math.floor(h / 0.36));
                    for (let i = 0; i <= n; i++) {
                        const y = 0.03 + ((h - 0.06) * i) / n;
                        box(w, 0.03, d, 0, y, 0, body);
                        if (i < n && i % 5 !== 4) books(w - 0.06, y + 0.015, -0.02, 18, 40 + i);
                    }
                    break;
                }
                case 'fur_shoe': {
                    box(0.02, h, d, -w / 2 + 0.01, h / 2, 0, body); box(0.02, h, d, w / 2 - 0.01, h / 2, 0, body);
                    const n = Math.max(3, Math.round(h / 0.22));
                    const R = seeded(77);
                    for (let i = 0; i <= n; i++) {
                        const y = 0.04 + ((h - 0.06) * i) / n;
                        box(w, 0.025, d, 0, y, 0, body);
                        if (i < n) for (let k = 0; k < 3; k++) box(0.11, 0.07, 0.24, -w * 0.3 + k * w * 0.3, y + 0.05, 0, M(bookColors[Math.floor(R() * bookColors.length)], 0.8));
                    }
                    break;
                }
                case 'fur_tvcab': {
                    tvCabinet(w, h, d);
                    break;
                }
                case 'fur_tvset': {
                    const ch = 0.5;
                    tvCabinet(w, ch, d);
                    const tw = Math.min(w * 0.78, 1.25), th = Math.min(h - ch - 0.12, tw * 0.57);
                    box(tw * 0.34, 0.015, d * 0.7, 0, ch + 0.0075, 0, dark);
                    box(tw, th, 0.04, 0, ch + 0.08 + th / 2, -d * 0.1, black);
                    screen(tw * 0.95, th * 0.93, 0, ch + 0.08 + th / 2, -d * 0.1 + 0.022);
                    break;
                }
                // ================= TAMAN =================
                case 'gdn_tree_round': {
                    cyl(0.11, 0.17, h * 0.5, 0, h * 0.25, 0, trunk, 10);
                    const rc = w * 0.27, R = seeded(11);
                    ball(rc * 1.15, 0, h * 0.74, 0, leaf, 1, 0.95, 1);
                    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + R() * 0.4; ball(rc * (0.7 + R() * 0.2), Math.cos(a) * w * 0.22, h * (0.62 + R() * 0.12), Math.sin(a) * w * 0.22, i % 2 ? leafB : leafD); }
                    ball(rc * 0.8, 0, h * 0.93, 0, leafB);
                    break;
                }
                case 'gdn_tree_flower': {
                    beam(0, 0, 0, 0.12, h * 0.42, 0.05, 0.2, trunk); beam(0.12, h * 0.4, 0.05, -0.18, h * 0.68, -0.08, 0.13, trunk); beam(0.12, h * 0.4, 0.05, 0.3, h * 0.66, 0.1, 0.12, trunk);
                    const R = seeded(5), rc = w * 0.26;
                    [[0, 0.78, 0, 1.1], [-0.3, 0.7, -0.1, 0.8], [0.32, 0.7, 0.12, 0.82], [0.05, 0.62, 0.3, 0.72], [-0.05, 0.64, -0.3, 0.72]].forEach(([px, py, pz, s], i) => ball(rc * s, px * w * 0.8, h * py, pz * w * 0.8, i % 2 ? leafB : leaf));
                    const pm = M('#f9a8d4', 0.7), wm = M('#fff1f2', 0.7);
                    for (let i = 0; i < 34; i++) {
                        const a = R() * Math.PI * 2, e = 0.2 + R() * 1.0, r = rc * (1.5 + R() * 0.5);
                        smooth(0.045, Math.cos(a) * Math.cos(e) * r, h * 0.7 + Math.sin(e) * r * 0.9, Math.sin(a) * Math.cos(e) * r, i % 3 ? pm : wm);
                    }
                    break;
                }
                case 'gdn_tree_palm': {
                    const segs = 9, trunkH = h * 0.78; let tx = 0;
                    for (let i = 0; i < segs; i++) {
                        const t = i / segs, nx = 0.28 * Math.pow((i + 1) / segs, 2) * (w / 2.2);
                        const seg = cyl(0.13 - t * 0.05, 0.14 - t * 0.05, trunkH / segs + 0.02, (tx + nx) / 2, (trunkH / segs) * (i + 0.5), 0, trunk, 8);
                        seg.rotation.z = -Math.atan2(nx - tx, trunkH / segs); tx = nx;
                    }
                    for (let i = 0; i < 10; i++) frond(tx, trunkH, 0, (i / 10) * Math.PI * 2, w * 0.78, 0.3, i % 2 ? leaf : leafB, [0.45, -0.05, -0.6]);
                    [[-0.07, 0, 0.05], [0.07, 0, 0.05], [0, 0, -0.08]].forEach(([dx, , dz]) => smooth(0.075, tx + dx, trunkH - 0.08, dz, M('#7c5a2a', 0.8)));
                    break;
                }
                case 'gdn_tree_pine': {
                    cyl(0.1, 0.14, h * 0.3, 0, h * 0.15, 0, trunk, 8);
                    [[0.13, 0.5], [0.3, 0.42], [0.47, 0.33], [0.64, 0.22]].forEach(([y0, r], i) => cone(w * r, h * 0.34, 0, h * y0, 0, i % 2 ? leafB : leaf, 14));
                    break;
                }
                case 'gdn_banana': {
                    cyl(0.1, 0.14, h * 0.55, 0, h * 0.275, 0, M('#7a8f3a', 0.85), 10);
                    for (let i = 0; i < 7; i++) frond(0, h * 0.55, 0, (i / 7) * Math.PI * 2 + 0.3, w * 0.85, 0.42, i % 2 ? leaf : leafB, [0.9, 0.25, -0.45]);
                    box(0.07, 0.2, 0.07, 0.1, h * 0.47, 0.06, M('#facc15', 0.7)); box(0.07, 0.17, 0.07, 0.17, h * 0.45, 0.02, M('#facc15', 0.7));
                    break;
                }
                case 'gdn_bamboo': {
                    const R = seeded(13);
                    for (let i = 0; i < 10; i++) {
                        const a = R() * Math.PI * 2, r = R() * w * 0.34, sh = h * (0.78 + R() * 0.22);
                        const st = cyl(0.028, 0.034, sh, Math.cos(a) * r, sh / 2, Math.sin(a) * r, i % 2 ? M('#9bbd4a', 0.7) : M('#84a93b', 0.7), 8);
                        st.rotation.z = (R() - 0.5) * 0.1; st.rotation.x = (R() - 0.5) * 0.1;
                        for (let k = 1; k < 4; k++) cyl(0.036, 0.036, 0.015, Math.cos(a) * r, sh * (k / 4), Math.sin(a) * r, M('#5f7a2a', 0.8), 8);
                        ball(0.2, Math.cos(a) * r, sh - 0.1, Math.sin(a) * r, i % 2 ? leaf : leafB, 1, 0.55, 1, 0);
                    }
                    break;
                }
                case 'gdn_bush': {
                    [[0, 0.5, 0, 0.38], [0.22, 0.4, 0.1, 0.3], [-0.2, 0.4, -0.08, 0.3], [0.05, 0.38, -0.22, 0.28], [-0.05, 0.36, 0.24, 0.27]].forEach(([x, y, z, r], i) => ball(r * w / 0.9, x * w, y * h, z * w, i % 2 ? leafB : leaf, 1, 0.85, 1));
                    break;
                }
                case 'gdn_hedge': {
                    box(w * 0.98, h * 0.55, d * 0.8, 0, h * 0.3, 0, leafD);
                    const n = Math.max(2, Math.round(w / 0.42)), r = Math.min(d * 0.55, h * 0.4);
                    for (let i = 0; i < n; i++) ball(r, -w / 2 + r * 0.7 + ((w - r * 1.4) * i) / Math.max(1, n - 1), h * 0.62, 0, i % 2 ? leafB : leaf, 1, 1, d / (r * 1.8));
                    break;
                }
                case 'gdn_flowerbed': {
                    box(w, h * 0.35, d, 0, h * 0.175, 0, soil);
                    [-1, 1].forEach(s => { box(w + 0.06, h * 0.4, 0.05, 0, h * 0.2, s * (d / 2), stone); box(0.05, h * 0.4, d, s * (w / 2), h * 0.2, 0, stone); });
                    const R = seeded(21);
                    for (let i = 0; i < 12; i++) ball(0.12, (R() - 0.5) * (w - 0.2), h * 0.45, (R() - 0.5) * (d - 0.2), i % 2 ? green : greenB, 1, 0.8, 1, 0);
                    for (let i = 0; i < 26; i++) smooth(0.05, (R() - 0.5) * (w - 0.15), h * 0.62 + R() * h * 0.2, (R() - 0.5) * (d - 0.15), M(flowerColors[Math.floor(R() * flowerColors.length)], 0.7));
                    break;
                }
                case 'gdn_pot': {
                    cyl(w * 0.42, w * 0.3, h * 0.4, 0, h * 0.2, 0, M('#c2410c', 0.7), 20);
                    cyl(w * 0.44, w * 0.44, 0.04, 0, h * 0.4, 0, M('#9a3412', 0.7), 20);
                    const R = seeded(31);
                    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, tl = 0.28 + R() * 0.2; const b = box(0.07, h * tl + 0.35, 0.012, Math.cos(a) * w * 0.14, h * 0.4 + (h * tl + 0.35) / 2, Math.sin(a) * w * 0.14, i % 2 ? leaf : leafB); b.rotation.y = -a; b.rotation.z = 0.0; b.rotation.x = 0.0; }
                    ball(0.17, 0, h * 0.72, 0, leaf);
                    break;
                }
                case 'gdn_planter': {
                    box(w, h * 0.8, d, 0, h * 0.4, 0, wood);
                    box(w * 0.94, 0.02, d * 0.78, 0, h * 0.8 + 0.01, 0, soil);
                    const n = Math.max(2, Math.round(w / 0.5));
                    for (let i = 0; i < n; i++) ball(0.2, -w / 2 + (w * (i + 0.5)) / n, h * 0.8 + 0.2, 0, i % 2 ? greenB : green, 1, 0.85, 1);
                    break;
                }
                case 'gdn_lawn': {
                    box(w, h, d, 0, h / 2, 0, M(color, 1));
                    box(w - 0.1, 0.004, d - 0.1, 0, h + 0.002, 0, M(new THREE.Color(color).offsetHSL(0, 0, 0.04), 1));
                    break;
                }
                case 'gdn_lawn_round': {
                    const me = cyl(0.5, 0.5, h, 0, h / 2, 0, M(color, 1), 36); me.scale.set(w, 1, d);
                    const me2 = cyl(0.46, 0.46, h + 0.004, 0, h / 2 + 0.001, 0, M(new THREE.Color(color).offsetHSL(0, 0, 0.04), 1), 36); me2.scale.set(w, 1, d);
                    break;
                }
                case 'gdn_path': {
                    const n = Math.max(3, Math.floor(d / 0.6)), R = seeded(17);
                    for (let i = 0; i < n; i++) {
                        const z = -d / 2 + ((i + 0.5) * d) / n, sx = (i % 2 ? 1 : -1) * w * 0.1;
                        const st = cyl(0.5, 0.5, h, sx, h / 2, z, M(new THREE.Color(color).offsetHSL(0, 0, (R() - 0.5) * 0.12), 0.9), 9);
                        st.scale.set(w * 0.78, 1, (d / n) * 0.78); st.rotation.y = R() * Math.PI;
                    }
                    break;
                }
                case 'gdn_paving': {
                    box(w, h, d, 0, h / 2, 0, body);
                    const nx = Math.min(14, Math.floor(w / 0.5)), nz = Math.min(14, Math.floor(d / 0.5)), jm = M('#6b645a', 0.9);
                    for (let i = 1; i < nx; i++) box(0.014, 0.004, d, -w / 2 + (w * i) / nx, h + 0.002, 0, jm);
                    for (let i = 1; i < nz; i++) box(w, 0.004, 0.014, 0, h + 0.002, -d / 2 + (d * i) / nz, jm);
                    break;
                }
                case 'gdn_pond': {
                    const bottom = cyl(0.5, 0.5, 0.03, 0, 0.02, 0, M('#0e3a4f', 0.6), 32); bottom.scale.set(w * 0.92, 1, d * 0.92);
                    const wat = cyl(0.5, 0.5, 0.02, 0, h * 0.72, 0, water, 32); wat.scale.set(w * 0.9, 1, d * 0.9);
                    const R = seeded(2), N = 18;
                    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; ball(0.2 + R() * 0.1, Math.cos(a) * w * 0.48, h * 0.4, Math.sin(a) * d * 0.48, M(new THREE.Color('#8b8f98').offsetHSL(0, 0, (R() - 0.5) * 0.15), 0.9), 1, 0.9, 1, 0); }
                    [[-0.25, 0.1], [0.3, -0.2], [0.05, 0.3]].forEach(([x, z]) => cyl(0.12, 0.12, 0.012, x * w, h * 0.74, z * d, M('#3f9142', 0.7), 12));
                    [[-0.15, -0.1, 0.4], [0.2, 0.15, -2.2]].forEach(([x, z, r]) => { const f = smooth(0.06, x * w, h * 0.66, z * d, M('#fb923c', 0.5), 1.8, 0.7, 0.8); f.rotation.y = r; });
                    break;
                }
                case 'gdn_fountain': {
                    cyl(w * 0.5, w * 0.52, 0.35, 0, 0.175, 0, stone, 32);
                    cyl(w * 0.46, w * 0.46, 0.02, 0, 0.33, 0, water, 32);
                    cyl(0.1, 0.14, h * 0.4, 0, 0.35 + h * 0.2, 0, stone, 14);
                    cyl(w * 0.3, 0.1, 0.12, 0, 0.35 + h * 0.4 + 0.04, 0, stone, 24);
                    cyl(w * 0.27, w * 0.27, 0.015, 0, 0.35 + h * 0.4 + 0.1, 0, water, 24);
                    cyl(0.06, 0.09, h * 0.2, 0, 0.35 + h * 0.4 + 0.15, 0, stone, 12);
                    cyl(0.015, 0.03, h * 0.26, 0, h * 0.86, 0, water, 8);
                    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; smooth(0.025, Math.cos(a) * w * 0.13, h * 0.74, Math.sin(a) * w * 0.13, water); }
                    break;
                }
                case 'gdn_pool': {
                    const rim = M('#e5e7eb', 0.6), t = 0.25;
                    box(w, h, t, 0, h / 2, -d / 2 + t / 2, rim); box(w, h, t, 0, h / 2, d / 2 - t / 2, rim);
                    box(t, h, d - 2 * t, -w / 2 + t / 2, h / 2, 0, rim); box(t, h, d - 2 * t, w / 2 - t / 2, h / 2, 0, rim);
                    box(w - 2 * t, 0.03, d - 2 * t, 0, 0.03, 0, M('#0e7490', 0.5));
                    box(w - 2 * t, h * 0.72, d - 2 * t, 0, h * 0.4, 0, M(color, 0.08, { transparent: true, opacity: 0.72 }));
                    [-1, 1].forEach(s => { const bar = beam(-w / 2 + 0.55 + s * 0.18, h + 0.55, -d / 2 + t / 2, -w / 2 + 0.55 + s * 0.18, h * 0.4, -d / 2 + t + 0.1, 0.03, chrome); });
                    box(0.42, 0.03, 0.03, -w / 2 + 0.55, h + 0.55, -d / 2 + t / 2, chrome);
                    break;
                }
                case 'gdn_rock': {
                    ball(w * 0.38, 0, h * 0.4, 0, stone, 1, 0.7, 0.85, 0);
                    ball(w * 0.26, w * 0.32, h * 0.22, d * 0.1, M('#7c8089', 0.9), 1, 0.7, 1, 0);
                    ball(w * 0.2, -w * 0.28, h * 0.18, -d * 0.15, M('#9a9ea6', 0.9), 1, 0.75, 1, 0);
                    break;
                }
                case 'gdn_bench': {
                    const sl = M(color, 0.7);
                    [-1, 1].forEach(s => { box(0.05, 0.44, d * 0.85, s * (w / 2 - 0.05), 0.22, 0, dark); box(0.06, 0.04, d * 0.8, s * (w / 2 - 0.05), 0.62, 0, dark); box(0.05, 0.45, 0.05, s * (w / 2 - 0.05), 0.65, -d * 0.4, dark); });
                    for (let i = 0; i < 4; i++) box(w, 0.035, 0.1, 0, 0.45, -d * 0.1 + i * 0.12, sl);
                    for (let i = 0; i < 3; i++) { const b = box(w, 0.1, 0.03, 0, 0.62 + i * 0.12, -d * 0.4 - i * 0.025, sl); b.rotation.x = -0.18; }
                    break;
                }
                case 'gdn_gazebo': {
                    box(w, 0.12, d, 0, 0.06, 0, M('#a8a29e', 0.9));
                    const ph = h * 0.74, px = w / 2 - 0.15, pz = d / 2 - 0.15;
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.12, ph, 0.12, sx * px, 0.12 + ph / 2, sz * pz, wood));
                    [-1, 1].forEach(s => { box(w - 0.2, 0.08, 0.08, 0, 0.12 + ph - 0.05, s * pz, wood); box(0.08, 0.08, d - 0.2, s * px, 0.12 + ph - 0.05, 0, wood); box(w - 0.3, 0.05, 0.05, 0, 0.12 + 0.9, s * pz, wood); box(0.05, 0.05, d - 0.3, s * px, 0.12 + 0.9, 0, wood); });
                    const R = (w / 2 + 0.25) * Math.SQRT2, g = new THREE.ConeGeometry(R, h * 0.26, 4); g.rotateY(Math.PI / 4);
                    const roof = new THREE.Mesh(g, M(color, 0.75)); roof.scale.z = (d / 2 + 0.25) / (w / 2 + 0.25); roof.position.y = 0.12 + ph + h * 0.13; roof.castShadow = true; group.add(roof);
                    break;
                }
                case 'gdn_pergola': {
                    const px = w / 2 - 0.1, pz = d / 2 - 0.1;
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.14, h, 0.14, sx * px, h / 2, sz * pz, wood));
                    [-1, 1].forEach(s => box(w + 0.4, 0.12, 0.1, 0, h + 0.02, s * pz, wood));
                    const n = Math.max(4, Math.round(w / 0.4)), R = seeded(8);
                    for (let i = 0; i < n; i++) box(0.07, 0.08, d + 0.4, -w / 2 + (w * i) / (n - 1), h + 0.1, 0, wood);
                    for (let i = 0; i < 9; i++) ball(0.16, (R() - 0.5) * w, h + 0.18, (R() - 0.5) * d, i % 2 ? green : greenB, 1, 0.5, 1, 0);
                    break;
                }
                case 'gdn_umbrella': {
                    cyl(0.025, 0.025, h * 0.95, 0, h * 0.475, 0, chrome, 8);
                    const can = new THREE.Mesh(new THREE.ConeGeometry(w * 0.5, h * 0.17, 8, 1, true), M(color, 0.7, { side: THREE.DoubleSide }));
                    can.position.y = h * 0.84; can.castShadow = true; group.add(can);
                    smooth(0.04, 0, h * 0.94, 0, chrome);
                    cyl(0.55, 0.55, 0.04, 0, 0.72, 0, wood, 24); cyl(0.04, 0.1, 0.68, 0, 0.36, 0, dark, 10);
                    for (let i = 0; i < 4; i++) {
                        const a = (i / 4) * Math.PI * 2 + Math.PI / 4, cg = new THREE.Group();
                        cg.position.set(Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82); cg.rotation.y = -a + Math.PI / 2;
                        const mk = (bw, bh, bd, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); b.position.set(x, y, z); b.castShadow = true; cg.add(b); };
                        mk(0.4, 0.04, 0.4, 0, 0.44, 0, wood); mk(0.4, 0.4, 0.04, 0, 0.68, -0.2, wood);
                        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => mk(0.03, 0.42, 0.03, sx * 0.17, 0.21, sz * 0.17, dark));
                        group.add(cg);
                    }
                    break;
                }
                case 'gdn_swing': {
                    const tx = w / 2 - 0.1, topY = h, sw = M('#8b5a2b', 0.7);
                    box(w, 0.1, 0.1, 0, topY, 0, sw);
                    [-1, 1].forEach(sx => { beam(sx * tx, 0, d * 0.42, sx * tx * 0.96, topY, 0, 0.09, sw); beam(sx * tx, 0, -d * 0.42, sx * tx * 0.96, topY, 0, 0.09, sw); });
                    [-0.2, 0.2].forEach(x => { beam(x, topY, 0, x, 0.5, 0, 0.015, chrome); });
                    box(0.5, 0.04, 0.22, 0, 0.48, 0, M('#ef4444', 0.7));
                    break;
                }
                case 'lamp_garden': {
                    cyl(0.025, 0.03, h * 0.82, 0, h * 0.41, 0, dark, 10);
                    cyl(0.06, 0.07, 0.04, 0, 0.02, 0, dark, 10);
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), lampBulb(true)); bulb.position.y = h * 0.86; group.add(bulb);
                    cone(0.11, 0.07, 0, h * 0.9, 0, dark, 8);
                    cyl(0.09, 0.09, 0.015, 0, h * 0.82, 0, dark, 10);
                    lampLight(group, 0, h * 0.82, 0, 1.1, 6);
                    break;
                }
                default:
                    box(w, h, d, 0, h / 2, 0, body);
            }
        }

        // -------------------- TANGGA --------------------
        function isStairsItem(item) { return typeof item.type === 'string' && item.type.startsWith('stairs_'); }

        // Tangga naik ke arah +z lokal (dasar di -d/2, puncak di +d/2), lebar sepanjang x, tinggi total h
        function buildStairs(group, type, w, d, h, color) {
            if (window.RK && RK.stairs(group, type, w, d, h, color)) return; // model tangga tambahan (rk-assets2.js)
            const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.65 });
            const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.55), roughness: 0.6 });
            const metal = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.5, metalness: 0.4 });
            const add = (bw, bh, bd, x, y, z, m = mat, rx = 0, ry = 0) => boxMesh(group, bw, bh, bd, x, y, z, m, ry, rx);
            const n = Math.max(3, Math.round(h / 0.18)), sh = h / n;

            // Satu bidang tangga lurus berisi `count` anak tangga solid dari titik (x0,z0) searah (dx,dz)
            const flight = (x0, z0, dx, dz, len, width, count, yStart, solid = true) => {
                const tread = len / count;
                for (let i = 0; i < count; i++) {
                    const top = yStart + sh * (i + 1);
                    const cx = x0 + dx * (i + 0.5) * tread, cz = z0 + dz * (i + 0.5) * tread;
                    const along = dx !== 0; // arah x -> panjang tapak sepanjang x
                    if (solid) add(along ? tread : width, top, along ? width : tread, cx, top / 2, cz);
                    else add(along ? tread * 0.9 : width, 0.05, along ? width : tread * 0.9, cx, top - 0.025, cz);
                }
            };
            const rail = (x, z0, z1, y0, y1) => { // pegangan miring + tiang (pada x tetap)
                const L = Math.hypot(z1 - z0, y1 - y0), ang = -Math.atan2(y1 - y0, z1 - z0);
                add(0.04, 0.04, L, x, (y0 + y1) / 2 + 0.9, (z0 + z1) / 2, metal, ang);
                const posts = Math.max(2, Math.round(L / 0.6));
                for (let k = 0; k <= posts; k++) {
                    const f = k / posts;
                    add(0.025, 0.9, 0.025, x, y0 + (y1 - y0) * f + 0.45, z0 + (z1 - z0) * f, metal);
                }
            };

            if (type === 'stairs_straight') {
                flight(0, -d / 2, 0, 1, d, w, n, 0, true);
                rail(-w / 2 + 0.02, -d / 2, d / 2, sh, h);
                rail(w / 2 - 0.02, -d / 2, d / 2, sh, h);
            } else if (type === 'stairs_floating') {
                flight(0, -d / 2, 0, 1, d, w, n, 0, false);
                const L = Math.hypot(d, h), ang = -Math.atan2(h, d);
                [-1, 1].forEach(s => add(0.04, 0.14, L, s * (w / 2 - 0.02), h / 2 - 0.1, 0, metal, ang));
            } else if (type === 'stairs_ladder') {
                const L = Math.hypot(d, h), ang = -Math.atan2(h, d);
                [-1, 1].forEach(s => add(0.04, 0.04, L, s * (w / 2 - 0.02), h / 2, 0, metal, ang));
                const rungs = Math.max(4, Math.round(L / 0.28));
                for (let i = 1; i <= rungs; i++) {
                    const f = i / (rungs + 0.5);
                    add(w - 0.04, 0.03, 0.03, 0, h * f, -d / 2 + d * f, metal);
                }
            } else if (type === 'stairs_L') {
                const sw = Math.min(1.1, w * 0.45, d * 0.45);
                const LA = d - sw, LB = w - sw;
                const nA = Math.max(1, Math.min(n - 2, Math.round((n - 1) * LA / (LA + LB)))), nB = n - nA - 1;
                flight(-w / 2 + sw / 2, -d / 2, 0, 1, LA, sw, nA, 0, true);
                const landTop = sh * (nA + 1);
                add(sw, landTop, sw, -w / 2 + sw / 2, landTop / 2, d / 2 - sw / 2);
                flight(-w / 2 + sw, d / 2 - sw / 2, 1, 0, LB, sw, nB, landTop, true);
                rail(-w / 2 + 0.02, -d / 2, d / 2 - sw, sh, landTop);
            } else if (type === 'stairs_U') {
                const gap = 0.1, sw = (w - gap) / 2;
                const LA = d - sw, nA = Math.max(1, Math.round((n - 1) / 2)), nB = n - nA - 1;
                flight(-w / 2 + sw / 2, -d / 2, 0, 1, LA, sw, nA, 0, true);
                const landTop = sh * (nA + 1);
                add(w, landTop, sw, 0, landTop / 2, d / 2 - sw / 2);
                flight(w / 2 - sw / 2, d / 2 - sw, 0, -1, LA, sw, nB, landTop, true);
                rail(-w / 2 + 0.02, -d / 2, d / 2 - sw, sh, landTop);
                rail(w / 2 - 0.02, d / 2 - sw, -d / 2, landTop + sh, h);
            } else { // spiral
                const R = Math.min(w, d) / 2, dAng = (Math.PI * 2) / n;
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h + 0.9, 12), metal);
                pole.position.y = (h + 0.9) / 2; pole.castShadow = true; group.add(pole);
                for (let i = 0; i < n; i++) {
                    const a = i * dAng, top = sh * (i + 1);
                    const len = R - 0.06, wid = 2 * (R * 0.55) * Math.sin(dAng / 2) + 0.12;
                    const cx = Math.cos(a) * (0.06 + len / 2), cz = Math.sin(a) * (0.06 + len / 2);
                    boxMesh(group, len, 0.05, Math.min(wid, 0.6), cx, top - 0.025, cz, mat, -a);
                    boxMesh(group, 0.025, 0.9, 0.025, Math.cos(a) * (R - 0.03), top + 0.45, Math.sin(a) * (R - 0.03), metal);
                }
            }
        }

        // -------------------- PARTISI --------------------
        function buildPartitionMeshes(group, type, w, d, h, color) {
            const frameMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
            const lightMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35), roughness: 0.6 });
            const frosted = new THREE.MeshStandardMaterial({ color: '#f1f5f9', transparent: true, opacity: 0.6, roughness: 0.3, side: THREE.DoubleSide });
            const add = (bw, bh, bd, x, y, z, m = frameMat, ry = 0) => boxMesh(group, bw, bh, bd, x, y, z, m, ry);
            const panel = (pw, ph, x, y, z = 0, ry = 0) => {
                const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), frosted);
                m.position.set(x, y, z); m.rotation.y = ry; group.add(m);
            };
            const bar = 0.05;
            if (type === 'part_glass' || type === 'part_shoji') {
                const cols = type === 'part_shoji' ? Math.max(2, Math.round(w / 0.55)) : Math.max(2, Math.round(w / 0.7));
                const rows = type === 'part_shoji' ? 4 : 3;
                addFrame(group, 0, h / 2, w, h, bar, d, frameMat);
                for (let c = 1; c < cols; c++) add(bar * 0.7, h - 2 * bar, d * 0.8, -w / 2 + (w * c) / cols, h / 2, 0);
                for (let r = 1; r < rows; r++) add(w - 2 * bar, bar * 0.7, d * 0.8, 0, (h * r) / rows, 0);
                panel(w - 2 * bar, h - 2 * bar, 0, h / 2);
            } else if (type === 'part_slat_h') {
                add(bar, h, d, -w / 2 + bar / 2, h / 2, 0); add(bar, h, d, w / 2 - bar / 2, h / 2, 0);
                const n = Math.max(4, Math.floor(h / 0.12));
                for (let i = 0; i < n; i++) add(w - 2 * bar, 0.07, d, 0, 0.06 + (i + 0.5) * ((h - 0.1) / n), 0, i % 7 === 3 ? lightMat : frameMat);
            } else if (type === 'part_slat_v') {
                add(w, bar, d, 0, h - bar / 2, 0); add(w, bar, d, 0, bar / 2, 0);
                const n = Math.max(3, Math.floor(w / 0.1));
                const geo = new THREE.BoxGeometry(0.05, h - 2 * bar, d);
                const im = new THREE.InstancedMesh(geo, frameMat, n);
                for (let i = 0; i < n; i++) im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-w / 2 + 0.07 + (w - 0.14) * (n > 1 ? i / (n - 1) : 0.5), h / 2, 0));
                im.castShadow = true; group.add(im);
            } else if (type === 'part_louver') {
                add(bar, h, d, -w / 2 + bar / 2, h / 2, 0); add(bar, h, d, w / 2 - bar / 2, h / 2, 0);
                const n = Math.max(6, Math.floor(h / 0.08));
                for (let i = 0; i < n; i++) boxMesh(group, w - 2 * bar, 0.012, d * 1.6, 0, 0.05 + (i + 0.5) * ((h - 0.08) / n), 0, lightMat, 0, -0.55);
            } else if (type === 'part_fold') {
                const n = Math.max(3, Math.round(w / 0.55)), a = 0.62, L = w / (n * Math.cos(a));
                for (let i = 0; i < n; i++) {
                    const x = -w / 2 + (i + 0.5) * L * Math.cos(a), sg = i % 2 === 0 ? 1 : -1;
                    const p = new THREE.Group();
                    addFrame(p, 0, h / 2, L - 0.01, h, 0.04, 0.03, frameMat);
                    const m = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.09, h - 0.09), frosted);
                    m.position.y = h / 2; p.add(m);
                    p.position.set(x, 0, 0); p.rotation.y = sg * a; group.add(p);
                }
            } else { // panel polos
                add(w, h, Math.max(d, 0.03), 0, h / 2, 0, frameMat);
            }
        }

        // -------------------- KACA ATAP (SKYLIGHT) --------------------
        function buildSkylight(group, type, w, d, h, color) {
            const frameMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.3 });
            const glass = new THREE.MeshStandardMaterial({ color: '#9fb8c8', transparent: true, opacity: 0.38, roughness: 0.1, side: THREE.DoubleSide });
            const lineMat = new THREE.LineBasicMaterial({ color });
            const curb = 0.14, t = 0.07;
            boxMesh(group, w, curb, t, 0, curb / 2, -d / 2 + t / 2, frameMat); boxMesh(group, w, curb, t, 0, curb / 2, d / 2 - t / 2, frameMat);
            boxMesh(group, t, curb, d - 2 * t, -w / 2 + t / 2, curb / 2, 0, frameMat); boxMesh(group, t, curb, d - 2 * t, w / 2 - t / 2, curb / 2, 0, frameMat);
            let geo;
            if (type === 'skyl_pyramid') {
                geo = new THREE.ConeGeometry(Math.min(w, d) * 0.5 * Math.SQRT2, h, 4, 1, true);
                geo.rotateY(Math.PI / 4); geo.translate(0, curb + h / 2, 0);
            } else if (type === 'skyl_lean') {
                geo = roofPrismGeo(w - 0.04, [[-d / 2, 0], [d / 2, 0], [d / 2, h], [-d / 2, h * 0.3]]); geo.translate(0, curb, 0);
            } else if (type === 'skyl_barrel') {
                const pts = []; for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI; pts.push([Math.cos(a) * d / 2, Math.sin(a) * h]); }
                geo = roofPrismGeo(w - 0.04, pts); geo.translate(0, curb, 0);
            } else { // datar / kubah rendah
                geo = new THREE.BoxGeometry(w - 0.1, 0.05, d - 0.1); geo.translate(0, curb + 0.02, 0);
            }
            const m = new THREE.Mesh(geo, glass);
            group.add(m);
            group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), lineMat));
        }

        // Ubah SVG tampak atas jadi bentuk 3D: bentuk diambil dari SVGLoader (mendukung <path>), lalu
        // diskalakan agar kotak pembatasnya = lebar x kedalaman furnitur.
        function buildSvgExtrudeGeometry(svgText, w, d, depth) {
            let shapes = [];
            if (THREE.SVGLoader) {
                try {
                    const data = new THREE.SVGLoader().parse(svgText);
                    data.paths.forEach(p => {
                        const style = p.userData && p.userData.style;
                        if (style && style.fill === 'none') return; // hanya bentuk berisi (garis saja dilewati)
                        THREE.SVGLoader.createShapes(p).forEach(s => shapes.push(s));
                    });
                } catch (_e) { shapes = []; }
            }
            if (!shapes.length) shapes = parseSVGShapesForExtrude(svgText).shapes; // cadangan: rect/circle/polygon
            const geo = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false });
            geo.computeBoundingBox();
            const bb = geo.boundingBox;
            const sx = Math.max(1e-6, bb.max.x - bb.min.x), sy = Math.max(1e-6, bb.max.y - bb.min.y);
            geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, 0);
            geo.scale(w / sx, d / sy, 1);
            geo.rotateX(Math.PI / 2); // y SVG (ke bawah) -> sumbu z dunia, ekstrusi -> turun
            geo.computeVertexNormals();
            return geo;
        }

        function buildFurnitureMesh3D(item, isSelected, floorTopY) {
            const group = new THREE.Group();
            const matMain = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.65 });
            const matDark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
            const matLight = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8 });
            const matWood = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.6 });

            const w = item.width, d = item.depth, h = item.height;

            if (window.RK && RK.overrides(item.type)) {
                RK.build(group, item.type, w, d, h, item.color); // model premium menggantikan model dasar
            } else if (item.type === 'sofa') {
                const base = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.42, d), matMain);
                base.position.y = h * 0.21;
                base.castShadow = base.receiveShadow = true;
                group.add(base);

                const back = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.58, d * 0.24), matMain);
                back.position.set(0, h * 0.71, -d * 0.38);
                back.castShadow = back.receiveShadow = true;
                group.add(back);

                [-1, 1].forEach(side => {
                    const arm = new THREE.Mesh(new THREE.BoxGeometry(w * 0.12, h * 0.35, d * 0.95), matMain);
                    arm.position.set(side * (w * 0.44), h * 0.55, 0);
                    arm.castShadow = arm.receiveShadow = true;
                    group.add(arm);
                });

                [-0.3, 0.3].forEach(offset => {
                    const pillow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, h * 0.28, 0.12), matLight);
                    pillow.position.set(w * offset, h * 0.56, -d * 0.2);
                    pillow.rotation.x = -0.2;
                    pillow.castShadow = true;
                    group.add(pillow);
                });

            } else if (item.type === 'table') {
                const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), matMain);
                top.position.y = h - 0.03;
                top.castShadow = top.receiveShadow = true;
                group.add(top);

                const lx = w / 2 - 0.08, lz = d / 2 - 0.08;
                [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
                    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, h - 0.06, 12), matDark);
                    leg.position.set(px, (h - 0.06) / 2, pz);
                    leg.castShadow = true;
                    group.add(leg);
                });

            } else if (item.type === 'bed') {
                const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.45, d), matWood);
                frame.position.y = h * 0.225;
                frame.castShadow = frame.receiveShadow = true;
                group.add(frame);

                const mattress = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, h * 0.4, d * 0.94), matLight);
                mattress.position.y = h * 0.62;
                mattress.castShadow = mattress.receiveShadow = true;
                group.add(mattress);

                const blanket = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h * 0.42, d * 0.55), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.85 }));
                blanket.position.set(0, h * 0.63, d * 0.2);
                blanket.castShadow = true;
                group.add(blanket);

                const head = new THREE.Mesh(new THREE.BoxGeometry(w, h * 1.9, 0.12), matWood);
                head.position.set(0, h * 0.95, -d / 2 + 0.06);
                head.castShadow = true;
                group.add(head);

                [-0.25, 0.25].forEach(ox => {
                    const p = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 0.12, 0.38), matLight);
                    p.position.set(w * ox, h * 0.88, -d * 0.32);
                    p.castShadow = true;
                    group.add(p);
                });

            } else if (item.type === 'wardrobe') {
                const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matMain);
                body.position.y = h / 2;
                body.castShadow = body.receiveShadow = true;
                group.add(body);

                const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, h * 0.94, 0.02), matDark);
                seam.position.set(0, h / 2, d / 2 + 0.005);
                group.add(seam);

                [-0.08, 0.08].forEach(ox => {
                    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.25, 0.03), matLight);
                    handle.position.set(ox, h * 0.5, d / 2 + 0.015);
                    group.add(handle);
                });

            } else if (item.type === 'desk') {
                const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d * 0.65), matMain);
                top.position.set(0, h - 0.025, -d * 0.15);
                top.castShadow = top.receiveShadow = true;
                group.add(top);

                [[-w / 2 + 0.06, -d * 0.42], [w / 2 - 0.06, -d * 0.42], [-w / 2 + 0.06, d * 0.12], [w / 2 - 0.06, d * 0.12]].forEach(([lx, lz]) => {
                    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, h - 0.05, 0.05), matDark);
                    leg.position.set(lx, (h - 0.05) / 2, lz);
                    leg.castShadow = true;
                    group.add(leg);
                });

                const screen = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.03), matDark);
                screen.position.set(0, h + 0.22, -d * 0.28);
                screen.castShadow = true;
                group.add(screen);

                const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.45), matDark);
                seat.position.set(0, 0.45, d * 0.28);
                seat.castShadow = true;
                group.add(seat);

                const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.06), matDark);
                chairBack.position.set(0, 0.7, d * 0.48);
                chairBack.castShadow = true;
                group.add(chairBack);

                const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45), matDark);
                chairStem.position.set(0, 0.225, d * 0.28);
                group.add(chairStem);

            } else if (item.type === 'plant') {
                const pot = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.38, w * 0.28, h * 0.35, 16), new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.7 }));
                pot.position.y = h * 0.175;
                pot.castShadow = pot.receiveShadow = true;
                group.add(pot);

                const leafMat = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.8 });
                const foliagePositions = [[0, h * 0.55, 0, 0.22], [-0.1, h * 0.72, 0.08, 0.18], [0.12, h * 0.68, -0.06, 0.19], [0, h * 0.85, 0, 0.16]];
                foliagePositions.forEach(([fx, fy, fz, rad]) => {
                    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), leafMat);
                    leaf.position.set(fx, fy, fz);
                    leaf.castShadow = true;
                    group.add(leaf);
                });

            } else if (item.type === 'rug') {
                const rugMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.015, d), new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.95 }));
                rugMesh.position.y = 0.008;
                rugMesh.receiveShadow = true;
                group.add(rugMesh);
            } else if (item.type.startsWith('roof_')) {
                const roofMat = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.8, side: THREE.DoubleSide });
                buildRoofMeshes(item.type, w, d, h).forEach(geo => {
                    const m = new THREE.Mesh(geo, roofMat);
                    m.castShadow = m.receiveShadow = true;
                    group.add(m);
                });
            } else if (isFixtureItem(item)) {
                currentLampLit = litLampIds.has(item.id);
                currentItemOn = item.on !== false;
                if (window.RK) RK.itemState = item.state;
                buildFixtureMeshes(group, item.type, w, d, h, item.color);
            } else if (item.type.startsWith('skyl_')) {
                buildSkylight(group, item.type, w, d, h, item.color);
            } else if (item.type.startsWith('stairs_')) {
                buildStairs(group, item.type, w, d, h, item.color);
            } else if (item.type.startsWith('part_')) {
                buildPartitionMeshes(group, item.type, w, d, h, item.color);
            } else if (item.type.startsWith('fence_')) {
                buildFenceMeshes(group, item.type, w, d, h, item.color);
            } else if (isSpriteItem(item)) {
                // Ilustrasi SVG: panel tegak yang selalu menghadap kamera, berdiri di lantai + bayangan lembut
                const asset = CUSTOM_SVG_ASSETS[item.svgAssetId];
                const ph = Math.max(0.05, h), pw = ph * (asset.aspect || 1);
                const pgeo = new THREE.PlaneGeometry(pw, ph);
                pgeo.translate(0, ph / 2, 0);
                const panel = new THREE.Mesh(pgeo, svgPanelMat(getOpeningTexture(item.svgAssetId)));
                panel.position.y = 0.005;
                panel.userData.isBillboard = true;
                billboards.push(panel);
                group.add(panel);

                const sgeo = new THREE.CircleGeometry(0.5, 32);
                sgeo.scale(Math.max(0.2, w), Math.max(0.2, d), 1);
                sgeo.rotateX(-Math.PI / 2);
                const blob = new THREE.Mesh(sgeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
                blob.position.y = 0.012;
                group.add(blob);
            } else if (item.svgAssetId && CUSTOM_SVG_ASSETS[item.svgAssetId]) {
                const extrudeDepth = Math.max(0.04, h);
                const svgGeo = buildSvgExtrudeGeometry(CUSTOM_SVG_ASSETS[item.svgAssetId].svgText, w, d, extrudeDepth);
                const svgMesh = new THREE.Mesh(svgGeo, matMain);
                svgMesh.position.y = extrudeDepth; // ekstrusi mengarah ke bawah dari y = tinggi
                svgMesh.castShadow = svgMesh.receiveShadow = true;
                group.add(svgMesh);
            }

            if (isSelected) {
                const ring = new THREE.Mesh(
                    new THREE.RingGeometry(Math.max(w, d) * 0.55, Math.max(w, d) * 0.6, 32),
                    new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
                );
                ring.rotation.x = -Math.PI / 2;
                ring.position.y = 0.02;
                group.add(ring);
            }

            const baseY = floorTopY + (item.elevation || 0);
            group.position.set(item.x, baseY, item.y);
            group.rotation.y = -(item.rotation * Math.PI) / 180;
            if (item.mirror) group.scale.x = -1; // cermin kiri-kanan (berguna untuk atap/pelana asimetris & L)
            return group;
        }

        // -------------------- MODEL PINTU & JENDELA (3D, koordinat lokal dinding) --------------------
        const OPENING_STYLES = {
            door: {
                single: 'Pintu Panel', double: 'Pintu Ganda', glass: 'Pintu Kaca', sliding: 'Pintu Geser',
                arch: 'Pintu Lengkung', archdouble: 'Pintu Lengkung Ganda', folding: 'Pintu Lipat'
            },
            window: {
                single: 'Jendela Standar', double: 'Jendela Ganda', sliding: 'Jendela Geser', louver: 'Jendela Jalusi',
                fixed: 'Jendela Mati (Besar)', arch: 'Jendela Lengkung', folding: 'Jendela Lipat'
            }
        };
        const isArchStyle = s => s === 'arch' || s === 'archdouble';

        // Bentuk persegi dengan ujung atas melengkung: x -W/2..W/2, y 0..H (jari-jari lengkung <= W/2)
        function archRadius(W, H) { return Math.min(W / 2, H * 0.5); }
        function archShape(W, H) {
            const r = archRadius(W, H), y0 = H - r;
            const s = new THREE.Shape();
            s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, y0);
            s.absellipse(0, y0, W / 2, r, 0, Math.PI, false, 0);
            s.lineTo(-W / 2, 0);
            return s;
        }
        // Setengah bentuk lengkung (untuk daun pintu ganda): side -1 = kiri, +1 = kanan
        function archHalfShape(W, H, side) {
            const r = archRadius(W, H), y0 = H - r;
            const s = new THREE.Shape();
            if (side < 0) {
                s.moveTo(-W / 2, 0); s.lineTo(0, 0); s.lineTo(0, y0 + r);
                s.absellipse(0, y0, W / 2, r, Math.PI / 2, Math.PI, false, 0);
                s.lineTo(-W / 2, 0);
            } else {
                s.moveTo(0, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, y0);
                s.absellipse(0, y0, W / 2, r, 0, Math.PI / 2, false, 0);
                s.lineTo(0, 0);
            }
            return s;
        }
        // Dinding di atas bukaan lengkung: persegi dari pangkal lengkung sampai atap, dikurangi setengah elips
        function archSpandrelShape(W, openH, wallH) {
            const r = archRadius(W, openH), y0 = openH - r;
            const s = new THREE.Shape();
            s.moveTo(-W / 2, y0); s.lineTo(-W / 2, wallH); s.lineTo(W / 2, wallH); s.lineTo(W / 2, y0);
            s.absellipse(0, y0, W / 2, r, 0, Math.PI, false, 0);
            return s;
        }
        function extrudeShapeMesh(group, shape, depth, mat, x, y, z) {
            const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
            geo.translate(0, 0, -depth / 2);
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = true;
            group.add(m);
            return m;
        }

        function boxMesh(group, w, h, d, x, y, z, mat, ry = 0, rx = 0) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
            m.position.set(x, y, z);
            m.rotation.y = ry;
            m.rotation.x = rx;
            m.castShadow = true;
            group.add(m);
            return m;
        }

        // Bingkai persegi (4 batang) di bidang dinding
        function addFrame(group, cx, cy, W, H, bar, depth, mat) {
            boxMesh(group, bar, H, depth, cx - W / 2 + bar / 2, cy, 0, mat);
            boxMesh(group, bar, H, depth, cx + W / 2 - bar / 2, cy, 0, mat);
            boxMesh(group, W - 2 * bar, bar, depth, cx, cy + H / 2 - bar / 2, 0, mat);
            boxMesh(group, W - 2 * bar, bar, depth, cx, cy - H / 2 + bar / 2, 0, mat);
        }

        function glassPane(group, w, h, x, y, z) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.4, roughness: 0.1 }));
            m.position.set(x, y, z);
            group.add(m);
            return m;
        }

        // Daun pintu terayun (engsel di hingeX). side=+1: daun memanjang ke +x dari engsel, -1: ke -x
        function swungLeaf(group, hingeX, len, H, mat, angle, side) {
            const a = side > 0 ? angle : -angle;
            const x = hingeX + side * (len / 2) * Math.cos(angle);
            const z = -(len / 2) * Math.sin(angle);
            return boxMesh(group, len, H - 0.04, 0.05, x, H / 2, z, mat, a);
        }

        // Posisi buka/tutup bukaan: op.state = 'closed' | 'half' | 'open' (bawaan: pintu panel/ganda/lipat & jendela lipat/jalusi 'half'; sisanya tertutup)
        let currentOpenState = null;
        function openAngle(style, isDoor) {
            const dflt = isDoor ? ((style === 'single' || style === 'double' || style === 'folding') ? 'half' : 'closed') : ((style === 'folding' || style === 'louver') ? 'half' : 'closed');
            const st = currentOpenState || dflt;
            return { st, a: st === 'closed' ? 0.001 : st === 'open' ? (isDoor ? 1.45 : 1.2) : 0.6 };
        }
        // Pintu lengkung / kaca dalam keadaan terbuka: bangun tertutup di grup sementara lalu putar pada engsel
        function addDoorStyle(group, style, cx, W, H, T, fillMat, frameMat, flip, mirror) {
            const { st, a } = openAngle(style, true);
            if (st !== 'closed' && (style === 'glass' || style === 'arch' || style === 'archdouble')) {
                const hs = mirror ? -1 : 1, swingA = flip ? a : -a;
                if (style === 'archdouble') {
                    [-1, 1].forEach(side => { // dua daun: tiap daun berputar pada engsel di sisi luarnya
                        const tmp = new THREE.Group(); addDoorStyleCore(tmp, 'archdouble', 0, W, H, T, fillMat, frameMat, flip, mirror);
                        const keep = new THREE.Group();
                        tmp.children.slice().forEach(ch => { const gx = ch.position.x; if ((side < 0 && gx <= 0.07) || (side > 0 && gx >= -0.07)) { ch.parent.remove(ch); keep.add(ch); } });
                        const pivot = new THREE.Group(); pivot.position.set(cx + side * W / 2, 0, 0); keep.position.x = -side * W / 2; pivot.add(keep);
                        pivot.rotation.y = side > 0 ? -swingA : swingA; group.add(pivot);
                    });
                    return;
                }
                const tmp = new THREE.Group(); addDoorStyleCore(tmp, style, 0, W, H, T, fillMat, frameMat, flip, mirror);
                const pivot = new THREE.Group(); pivot.position.set(cx - hs * W / 2, 0, 0); tmp.position.x = hs * W / 2; pivot.add(tmp);
                pivot.rotation.y = hs > 0 ? swingA : -swingA; group.add(pivot);
                return;
            }
            return addDoorStyleCore(group, style, cx, W, H, T, fillMat, frameMat, flip, mirror);
        }
        // flip = ayunan ke sisi lain dinding (dalam/luar); mirror = engsel di sisi kanan (bukan kiri)
        function addDoorStyleCore(group, style, cx, W, H, T, fillMat, frameMat, flip, mirror) {
            const oa = openAngle(style, true).a;
            const swing = flip ? oa : -oa;
            const hs = mirror ? -1 : 1; // arah horizontal dari engsel ke daun
            if (style === 'arch' || style === 'archdouble') {
                // Daun lengkung tertutup dengan panel timbul (seperti pintu kayu ganda berlengkung)
                const lw = W - 0.04, panelMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(fillMat.color).lerp(new THREE.Color('#ffffff'), 0.16), roughness: 0.55 });
                const handleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.3 });
                if (style === 'arch') {
                    extrudeShapeMesh(group, archShape(lw, H - 0.02), 0.05, fillMat, cx, 0.01, 0);
                    const inset = archShape(lw - 0.3, H - 0.02 - 0.28);
                    extrudeShapeMesh(group, inset, 0.07, panelMat, cx, 0.14, 0);
                    boxMesh(group, 0.03, 0.12, 0.05, cx + hs * (lw / 2 - 0.14), H * 0.46, 0.05, handleMat); // gagang di sisi berlawanan engsel
                } else {
                    [-1, 1].forEach(side => {
                        const gap = 0.006;
                        const half = archHalfShape(lw, H - 0.02, side);
                        extrudeShapeMesh(group, half, 0.05, fillMat, cx + side * gap, 0.01, 0);
                        // panel timbul setengah (dibangun dari setengah lengkung yang lebih kecil)
                        const insetW = lw - 0.3;
                        extrudeShapeMesh(group, archHalfShape(insetW, H - 0.02 - 0.28, side), 0.07, panelMat, cx + side * (gap + 0.0), 0.14, 0);
                        boxMesh(group, 0.03, 0.14, 0.05, cx - side * 0.05, H * 0.46, 0.05, handleMat);
                    });
                }
            } else if (style === 'folding') {
                // Pintu lipat (bi-fold): panel zig-zag di dalam bukaan, setengah terbuka
                const fst = openAngle(style, true).st, n = W < 1.3 ? 2 : 4, a = fst === 'half' ? 0.9 : fst === 'open' ? 1.3 : 0.06;
                const L = W / (n * Math.cos(a));
                for (let i = 0; i < n; i++) {
                    const x = cx - W / 2 + (i + 0.5) * L * Math.cos(a);
                    const sgn = i % 2 === 0 ? 1 : -1;
                    const leaf = boxMesh(group, L - 0.01, H - 0.04, 0.04, x, H / 2, 0, fillMat, sgn * a);
                    leaf.position.z = sgn * 0.0;
                    boxMesh(group, L * 0.7, H * 0.38, 0.055, x, H * 0.7, 0, frameMat, sgn * a);
                    boxMesh(group, L * 0.7, H * 0.38, 0.055, x, H * 0.27, 0, frameMat, sgn * a);
                }
                boxMesh(group, W, 0.04, 0.08, cx, H - 0.02, 0, frameMat); // rel atas
            } else if (style === 'double') {
                const len = (W - 0.04) / 2;
                swungLeaf(group, cx - W / 2, len, H, fillMat, swing, +1);
                swungLeaf(group, cx + W / 2, len, H, fillMat, swing, -1);
            } else if (style === 'glass') {
                // Daun kaca tertutup: bingkai + kaca
                const lw = W - 0.06, bar = 0.06;
                addFrame(group, cx, H / 2, lw, H - 0.04, bar, 0.06, fillMat);
                glassPane(group, lw - 2 * bar, H - 0.04 - 2 * bar, cx, H / 2, 0);
                boxMesh(group, 0.03, 0.03, 0.1, cx + hs * (lw / 2 - 0.12), H * 0.48, 0.03, frameMat); // gagang
            } else if (style === 'sliding') {
                // Dua daun kaca bertumpuk di rel (depan-belakang), menyisakan bukaan sebagian
                const pw = W / 2 + 0.03, bar = 0.05, slide = ({ closed: 0, half: W * 0.22, open: W * 0.46 })[openAngle(style, true).st] || 0;
                [[-W / 2 + pw / 2 + slide, 0.035], [W / 2 - pw / 2, -0.035]].forEach(([x, z]) => {
                    const n0 = group.children.length;
                    addFrame(group, cx + x, H / 2, pw, H - 0.04, bar, 0.04, fillMat);
                    for (let i = n0; i < group.children.length; i++) group.children[i].position.z += z; // jalur rel depan/belakang
                    glassPane(group, pw - 2 * bar, H - 0.04 - 2 * bar, cx + x, H / 2, z);
                });
                boxMesh(group, W, 0.04, 0.12, cx, H - 0.02, 0, frameMat); // rel atas
            } else {
                // panel tunggal (bawaan)
                swungLeaf(group, cx - hs * W / 2, W - 0.06, H, fillMat, swing, hs);
            }
        }

        function addWindowStyle(group, style, cx, sillH, W, Hh, T, glassMatUnused, frameMat) {
            const cy = sillH + Hh / 2;
            const bar = style === 'fixed' ? 0.07 : 0.045;
            const { st: wst, a: wa } = openAngle(style, false);
            if (wst !== 'closed' && (style === 'single' || style === 'double')) { // daun jendela berengsel yang terbuka
                addFrame(group, cx, cy, W, Hh, bar, 0.08, frameMat);
                const iw0 = W - 2 * bar, ih0 = Hh - 2 * bar, sashes = style === 'double' ? 2 : 1, sw0 = iw0 / sashes;
                for (let s = 0; s < sashes; s++) {
                    const hinge = style === 'double' ? (s === 0 ? -1 : 1) : -1, hx = cx + hinge * iw0 / 2;
                    const pivot = new THREE.Group(); pivot.position.set(hx, cy, 0);
                    const sash = new THREE.Group(); addFrame(sash, 0, 0, sw0 - 0.01, ih0 - 0.01, 0.035, 0.04, frameMat); glassPane(sash, sw0 - 0.09, ih0 - 0.09, 0, 0, 0);
                    sash.position.x = -hinge * (sw0 / 2); pivot.add(sash); pivot.rotation.y = hinge < 0 ? -wa : wa; group.add(pivot);
                }
                return;
            }
            if (style === 'arch') {
                // Jendela lengkung: bingkai berlubang berbentuk lengkung + kaca lengkung
                const outer = archShape(W, Hh);
                const hole = new THREE.Path();
                const iw = W - 2 * bar, ih = Hh - 2 * bar, r = archRadius(iw, ih), y0 = ih - r;
                hole.moveTo(-iw / 2, bar); hole.lineTo(iw / 2, bar); hole.lineTo(iw / 2, bar + y0);
                hole.absellipse(0, bar + y0, iw / 2, r, 0, Math.PI, false, 0);
                hole.lineTo(-iw / 2, bar);
                outer.holes.push(hole);
                extrudeShapeMesh(group, outer, 0.08, frameMat, cx, sillH, 0);
                const innerGlass = archShape(iw, ih);
                const gm = extrudeShapeMesh(group, innerGlass, 0.02, new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.4, roughness: 0.1 }), cx, sillH + bar, 0);
                gm.castShadow = false;
                boxMesh(group, 0.035, ih - r, 0.06, cx, sillH + bar + (ih - r) / 2, 0, frameMat); // sirip tengah
                return;
            }
            if (style === 'folding') {
                // Jendela lipat: beberapa panel kaca berbingkai zig-zag
                const n = W < 1.3 ? 2 : 4, a = wst === 'open' ? 1.2 : wst === 'closed' ? 0.06 : 0.85, L = W / (n * Math.cos(a));
                for (let i = 0; i < n; i++) {
                    const x = cx - W / 2 + (i + 0.5) * L * Math.cos(a), sgn = i % 2 === 0 ? 1 : -1;
                    const p = new THREE.Group();
                    addFrame(p, 0, 0, L - 0.01, Hh - 0.02, 0.04, 0.04, frameMat);
                    glassPane(p, L - 0.01 - 0.08, Hh - 0.02 - 0.08, 0, 0, 0);
                    p.position.set(x, cy, 0);
                    p.rotation.y = sgn * a;
                    group.add(p);
                }
                boxMesh(group, W, 0.04, 0.08, cx, sillH + Hh - 0.02, 0, frameMat);
                boxMesh(group, W, 0.04, 0.08, cx, sillH + 0.02, 0, frameMat);
                return;
            }
            addFrame(group, cx, cy, W, Hh, bar, 0.08, frameMat);
            const iw = W - 2 * bar, ih = Hh - 2 * bar;
            if (style === 'double') {
                boxMesh(group, 0.04, ih, 0.07, cx, cy, 0, frameMat);
                glassPane(group, iw / 2 - 0.03, ih, cx - iw / 4 - 0.01, cy, 0);
                glassPane(group, iw / 2 - 0.03, ih, cx + iw / 4 + 0.01, cy, 0);
            } else if (style === 'sliding') {
                const sl = wst === 'open' ? iw * 0.46 : wst === 'half' ? iw * 0.22 : 0;
                glassPane(group, iw / 2 + 0.05, ih, cx - iw / 4 + 0.025 + sl, cy, 0.03);
                glassPane(group, iw / 2 + 0.05, ih, cx + iw / 4 - 0.025, cy, -0.03);
                boxMesh(group, 0.04, ih, 0.1, cx, cy, 0, frameMat);
            } else if (style === 'louver') {
                // Bilah horizontal miring (jalusi)
                const n = Math.max(3, Math.floor(ih / 0.085));
                for (let i = 0; i < n; i++) {
                    boxMesh(group, iw, 0.014, 0.075, cx, sillH + bar + (i + 0.5) * (ih / n), 0, frameMat, 0, wst === 'open' ? -0.12 : wst === 'closed' ? -1.35 : -0.65);
                }
            } else {
                glassPane(group, iw, ih, cx, cy, 0); // standar & mati: satu kaca
            }
        }

        // -------------------- KATALOG KONSTRUKSI (UI) --------------------
        const CONSTRUCTION_CATS = [
            { id: 'door', name: 'Pintu', icon: '🚪', variants: Object.entries(OPENING_STYLES.door).map(([k, n]) => ({ name: n, open: ['door', k] })) },
            { id: 'window', name: 'Jendela', icon: '🪟', variants: Object.entries(OPENING_STYLES.window).map(([k, n]) => ({ name: n, open: ['window', k] })) },
            {
                id: 'roof', name: 'Atap', icon: '🏠',
                variants: Object.entries(CONSTRUCTION_ITEMS).filter(([k]) => k.startsWith('roof_'))
                    .map(([k, s]) => ({ name: s.name, item: k, hint: (k === 'roof_asym' || k === 'roof_L' || k === 'roof_shed') ? 'bisa dicermin' : k === 'roof_canopy' ? 'berdiri di tanah (teras/carport)' : (k === 'roof_dome' || k === 'roof_cone') ? 'cocok untuk bangunan bulat' : 'menutupi denah' }))
            },
            {
                id: 'skylight', name: 'Kaca Atap', icon: '🔳',
                variants: Object.entries(CONSTRUCTION_ITEMS).filter(([k]) => k.startsWith('skyl_'))
                    .map(([k, s]) => ({ name: s.name, item: k, hint: `${s.width} × ${s.depth} m` }))
            },
            {
                id: 'stairs', name: 'Tangga', icon: '🪜',
                variants: Object.entries(CONSTRUCTION_ITEMS).filter(([k]) => k.startsWith('stairs_'))
                    .map(([k, s]) => ({ name: s.name, item: k, hint: 'naik satu lantai' }))
            },
            {
                id: 'partition', name: 'Partisi', icon: '🪞',
                variants: Object.entries(CONSTRUCTION_ITEMS).filter(([k]) => k.startsWith('part_'))
                    .map(([k, s]) => ({ name: s.name, item: k, hint: `${s.width} m × ${Math.round(s.height * 100)} cm` }))
            },
            {
                id: 'fence', name: 'Pagar', icon: '🚧',
                variants: Object.entries(CONSTRUCTION_ITEMS).filter(([k]) => k.startsWith('fence_'))
                    .map(([k, s]) => ({ name: s.name, item: k, hint: `${s.width} m × ${Math.round(s.height * 100)} cm` }))
            }
        ];
        // Kamar mandi, dapur, listrik, utilitas
        (() => {
            const of = (keys, hint) => keys.map(k => ({ name: CONSTRUCTION_ITEMS[k].name, item: k, hint: typeof hint === 'function' ? hint(k) : hint }));
            const dim = k => `${CONSTRUCTION_ITEMS[k].width} × ${CONSTRUCTION_ITEMS[k].depth} m`;
            CONSTRUCTION_CATS.push(
                { id: 'toilet', name: 'Toilet', icon: '🚽', variants: of(['san_toilet', 'san_toilet_wall', 'san_bidet', 'san_urinal'], dim) },
                { id: 'basin', name: 'Wastafel', icon: '🚰', variants: of(['san_basin_pedestal', 'san_basin_vanity', 'san_basin_wall'], dim) },
                { id: 'bath', name: 'Bak Mandi & Shower', icon: '🛁', variants: of(['san_bath_oval', 'san_bath_rect', 'san_shower_box', 'san_shower_open'], dim) },
                { id: 'bathstore', name: 'Kabinet & Rak', icon: '🗄️', variants: of(['san_cabinet', 'san_shelf', 'san_mirror'], dim) },
                { id: 'kitchen', name: 'Kabinet Dapur', icon: '🍳', variants: of(['kit_base', 'kit_sink', 'kit_hang', 'kit_tall', 'kit_island'], dim) },
                { id: 'appliance', name: 'Peralatan Dapur', icon: '🧊', variants: of(['kit_hob', 'kit_fridge', 'kit_hood'], dim) },
                { id: 'power', name: 'Listrik', icon: '🔌', variants: of(['elec_outlet', 'elec_outlet2', 'elec_outlet3', 'elec_switch', 'elec_panel'], 'menempel di dinding') },
                { id: 'water', name: 'Toren Air', icon: '💧', variants: of(['util_tank', 'util_tank_roof'], k => `tinggi ${CONSTRUCTION_ITEMS[k].height} m`) },
                { id: 'lampceil', name: 'Lampu Plafon', icon: '💡', variants: of(['lamp_downlight', 'lamp_panel', 'lamp_tube', 'lamp_round'], 'pilih ruangan → dipasang merata') },
                { id: 'lamphang', name: 'Lampu Gantung & Hias', icon: '🪔', variants: of(['lamp_pendant', 'lamp_chandelier'], 'menggantung dari plafon') },
                { id: 'lampwall', name: 'Lampu Dinding & Meja', icon: '🕯️', variants: of(['lamp_wall', 'lamp_floor', 'lamp_table'], k => k === 'lamp_wall' ? 'menempel di dinding' : `tinggi ${CONSTRUCTION_ITEMS[k].height} m`) },
                { id: 'ac', name: 'AC', icon: '❄️', variants: of(['app_ac_split', 'app_ac_cassette', 'app_ac_standing', 'app_ac_outdoor'], k => k === 'app_ac_split' ? 'menempel di dinding • bisa nyala/mati' : k === 'app_ac_cassette' ? 'menempel di plafon • bisa nyala/mati' : 'bisa nyala/mati') },
                { id: 'fan', name: 'Kipas Angin', icon: '🌀', variants: of(['app_fan_stand', 'app_fan_desk', 'app_fan_wall', 'app_fan_ceiling'], k => k === 'app_fan_wall' ? 'menempel di dinding • berputar saat nyala' : k === 'app_fan_ceiling' ? 'menggantung di plafon • berputar saat nyala' : 'berputar saat nyala') },
                { id: 'tv', name: 'TV & Meja TV', icon: '📺', variants: of(['app_tv_wall', 'app_tv_stand', 'fur_tvset', 'fur_tvcab'], k => k === 'fur_tvcab' ? 'rak saja (tanpa TV)' : k === 'app_tv_wall' ? 'menempel di dinding • layar nyala/mati' : 'layar nyala/mati') },
                { id: 'bed', name: 'Kasur & Tempat Tidur', icon: '🛏️', variants: [{ name: 'Tempat Tidur King (kayu)', item: 'bed', hint: '1.8 × 2.0 m' }, ...of(['fur_bed_single', 'fur_bed_queen', 'fur_bed_divan', 'fur_bed_bunk', 'fur_bed_baby', 'fur_nightstand'], dim)] },
                { id: 'wardrobe', name: 'Lemari & Rak', icon: '🧥', variants: [{ name: 'Lemari 3 Pintu', item: 'wardrobe', hint: '1.5 × 0.6 m' }, ...of(['fur_ward_2door', 'fur_ward_sliding', 'fur_ward_open', 'fur_dresser', 'fur_shelf_book', 'fur_shoe'], dim)] },
                { id: 'trees', name: 'Pohon (Taman)', icon: '🌳', variants: of(['gdn_tree_round', 'gdn_tree_flower', 'gdn_tree_palm', 'gdn_tree_pine', 'gdn_banana', 'gdn_bamboo'], k => `tinggi ${CONSTRUCTION_ITEMS[k].height} m`) },
                { id: 'plants', name: 'Semak & Bunga', icon: '🌷', variants: of(['gdn_bush', 'gdn_hedge', 'gdn_flowerbed', 'gdn_pot', 'gdn_planter'], dim) },
                { id: 'ground', name: 'Rumput & Jalan Taman', icon: '🌱', variants: of(['gdn_lawn', 'gdn_lawn_round', 'gdn_path', 'gdn_paving'], dim) },
                { id: 'water2', name: 'Kolam & Air Mancur', icon: '⛲', variants: of(['gdn_pond', 'gdn_fountain', 'gdn_pool', 'gdn_rock'], dim) },
                { id: 'gardenfurn', name: 'Gazebo & Perabot Taman', icon: '⛱️', variants: of(['gdn_gazebo', 'gdn_pergola', 'gdn_umbrella', 'gdn_bench', 'gdn_swing', 'lamp_garden'], dim) }
            );
        })();
        let constructionOpen = null;
        let constructionQuery = '';

        function onConstructionSearch(q) {
            constructionQuery = String(q || '').trim().toLowerCase();
            renderConstructionPanel();
        }

        function renderConstructionPanel() {
            const cats = document.getElementById('construction-cats');
            const vars = document.getElementById('construction-variants');
            if (!cats || !vars) return;
            cats.replaceChildren();
            if (constructionQuery) {
                // Mode pencarian: tampilkan semua varian (dari semua kategori) yang namanya cocok
                cats.classList.add('hidden');
                vars.replaceChildren();
                vars.classList.remove('hidden');
                const hits = [];
                CONSTRUCTION_CATS.forEach(cat => cat.variants.forEach(v => {
                    if ((v.name + ' ' + cat.name).toLowerCase().includes(constructionQuery)) hits.push({ v, cat });
                }));
                if (!hits.length) {
                    const p = document.createElement('p');
                    p.className = 'text-[11px] text-slate-500 px-1 py-2';
                    p.textContent = 'Tidak ditemukan. Coba kata lain, misalnya "toilet", "kompor", atau "tangga".';
                    vars.appendChild(p);
                    return;
                }
                const grid = document.createElement('div');
                grid.className = 'grid grid-cols-2 gap-2';
                hits.forEach(({ v, cat }) => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'flex flex-col items-center p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/70 hover:border-emerald-500/60 transition text-center';
                    const nm = document.createElement('span'); nm.className = 'text-[11px] font-medium text-slate-200'; nm.textContent = v.name;
                    const ct = document.createElement('span'); ct.className = 'text-[10px] text-slate-400'; ct.textContent = cat.name;
                    b.append(nm, ct);
                    b.onclick = () => v.open ? startOpeningStyle(v.open[0], v.open[1]) : addFurniture(v.item);
                    grid.appendChild(b);
                });
                vars.appendChild(grid);
                return;
            }
            cats.classList.remove('hidden');
            vars.replaceChildren();
            vars.classList.add('hidden'); // mode normal: pilihan tampil langsung di bawah baris kategori yang dipilih

            // Panel pilihan untuk kategori yang terbuka (membentang selebar 2 kolom)
            const optionsPanel = cat => {
                const box = document.createElement('div');
                box.className = 'col-span-2 rounded-xl bg-slate-800/40 border border-emerald-500/30 p-2';
                box.id = 'construction-options';
                const title = document.createElement('p');
                title.className = 'px-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300';
                title.textContent = cat.name;
                const grid = document.createElement('div');
                grid.className = 'grid grid-cols-2 gap-2';
                cat.variants.forEach(v => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'flex flex-col items-center p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/70 hover:border-emerald-500/60 transition text-center';
                    const nm = document.createElement('span'); nm.className = 'text-[11px] font-medium text-slate-200'; nm.textContent = v.name;
                    b.appendChild(nm);
                    if (v.hint) { const h = document.createElement('span'); h.className = 'text-[10px] text-slate-400'; h.textContent = v.hint; b.appendChild(h); }
                    b.onclick = () => v.open ? startOpeningStyle(v.open[0], v.open[1]) : addFurniture(v.item);
                    grid.appendChild(b);
                });
                box.append(title, grid);
                return box;
            };

            let panelToShow = null;
            CONSTRUCTION_CATS.forEach((cat, i) => {
                const b = document.createElement('button');
                b.type = 'button';
                const on = constructionOpen === cat.id;
                b.className = 'flex flex-col items-center p-2.5 rounded-xl border transition text-center ' +
                    (on ? 'bg-emerald-500/15 border-emerald-500/60' : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/70 hover:border-cyan-500/50');
                const ic = document.createElement('span'); ic.className = 'text-xl mb-1'; ic.textContent = cat.icon;
                const nm = document.createElement('span'); nm.className = 'text-xs font-medium text-slate-200'; nm.textContent = cat.name;
                b.append(ic, nm);
                b.onclick = () => { constructionOpen = on ? null : cat.id; constructionScrollPending = !on; renderConstructionPanel(); };
                cats.appendChild(b);
                // grid 2 kolom: sisipkan panel setelah baris yang memuat kategori terbuka (kolom ke-2, atau item terakhir)
                const rowStart = i - (i % 2);
                const rowEnd = Math.min(rowStart + 1, CONSTRUCTION_CATS.length - 1);
                if (i === rowEnd) {
                    const open = CONSTRUCTION_CATS.slice(rowStart, rowEnd + 1).find(c => c.id === constructionOpen);
                    if (open) { panelToShow = optionsPanel(open); cats.appendChild(panelToShow); }
                }
            });
            if (panelToShow && constructionScrollPending) {
                constructionScrollPending = false;
                setTimeout(() => panelToShow.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
            }
        }
        let constructionScrollPending = false;

        // Pilih model pintu/jendela: ganti model bukaan terpilih, atau pasang yang baru dengan model ini
        function startOpeningStyle(type, style) {
            const sel = state.selectedItem?.category === 'opening' ? state.openings.find(o => o.id === state.selectedItem.id) : null;
            if (sel && sel.type === type) { setSelectedOpeningStyle(style); showToast(`${OPENING_STYLES[type][style]} dipakai pada ${type === 'door' ? 'pintu' : 'jendela'} terpilih`); return; }
            setTool(type, true);
            state.pendingOpeningAsset = null;
            state.pendingOpeningStyle = style;
            showToast(`Klik dinding untuk memasang ${OPENING_STYLES[type][style]}`);
        }

        // Bangun ulang seluruh adegan 3D: semua lantai dari bawah sampai lantai aktif (lantai di atasnya disembunyikan
        // agar lantai yang sedang dikerjakan terlihat dari atas).
        function sync3DScene() {
            if (!roomGroup) return;
            billboards = [];
            fanSpinners = [];
            chooseLitLamps();
            while (roomGroup.children.length > 0) {
                const child = roomGroup.children[0];
                roomGroup.remove(child);
                disposeObject(child); // bebaskan geometri & material lama (tekstur lantai di-cache)
            }

            for (let li = 0; li <= state.activeLevel; li++) {
                const levelGroup = new THREE.Group();
                levelGroup.position.y = levelBaseY(li);
                roomGroup.add(levelGroup);
                withLevel(li, () => buildLevel3D(levelGroup, li, li === state.activeLevel));
            }

            updateBillboards();
            roomGroup.updateMatrixWorld(true); // supaya raycast langsung akurat setelah rebuild
            scheduleAutosave();
        }

        // Isi satu lantai (dipanggil di dalam withLevel, jadi state.walls dst. = lantai ini).
        // Koordinat lokal: y = 0 adalah dasar lantai ini; dinding selalu 0..tinggi, lantai ruangan naik ke atas dari 0.
        function buildLevel3D(levelGroup, levelIndex, interactive) {
            const tag = (obj, pick) => { if (interactive) obj.userData.pick = pick; };

            // 1. Lantai per ruangan (poligon tertutup); permukaan atas di y = tinggi lantai ruangan (naik ke atas)
            const floorMats = {};
            const slabBelow = levelIndex > 0 ? SLAB_THICKNESS : 0.04;
            const ceilMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 });
            // Lubang tangga: pelat lantai ini dilubangi di bawah tangga dari lantai di bawahnya; plafon lantai ini dilubangi oleh tangganya sendiri
            const holesBelow = levelIndex > 0 ? stairFootprints(levelIndex - 1) : [];
            const holesOwn = stairFootprints(levelIndex);
            const shapeWithHoles = (room, holePolys) => {
                const s = new THREE.Shape(room.pts.map(p => new THREE.Vector2(p.x, p.y)));
                holePolys.filter(poly => poly.every(p => pointInPolygon(p.x, p.y, room.pts)))
                    .forEach(poly => s.holes.push(new THREE.Path(poly.map(p => new THREE.Vector2(p.x, p.y)))));
                return s;
            };
            getRooms().forEach(room => {
                const shape = shapeWithHoles(room, holesBelow);
                const ceilShape = shapeWithHoles(room, holesOwn);
                const fh = roomFloorHeight(room);
                if (!roomHideFloor(room)) {
                    const ftex = roomFloorTex(room);
                    const ft = ftex ? 'tex:' + ftex : roomFloorType(room);
                    if (!floorMats[ft]) {
                        floorMats[ft] = ftex
                            ? new THREE.MeshStandardMaterial({ map: getTilingTexture(ftex), roughness: 0.7 })
                            : new THREE.MeshStandardMaterial({
                                map: getFloorTexture(ft),
                                roughness: FLOOR_ROUGH[ft] ?? 0.75
                            });
                    }
                    const geo = new THREE.ExtrudeGeometry(shape, { depth: fh + slabBelow, bevelEnabled: false });
                    geo.rotateX(Math.PI / 2); // bentuk (x,y) -> dunia (x,z); ekstrusi mengarah ke bawah
                    const floorMesh = new THREE.Mesh(geo, floorMats[ft]);
                    floorMesh.position.y = fh;
                    floorMesh.receiveShadow = true;
                    tag(floorMesh, { category: 'room', id: roomKey(room) });
                    levelGroup.add(floorMesh);
                }
                if (!roomHideCeiling(room)) {
                    // Plafon menghadap ke bawah: terlihat dari dalam, tembus pandang dari atas
                    const cgeo = new THREE.ShapeGeometry(ceilShape);
                    cgeo.rotateX(Math.PI / 2);
                    const ceil = new THREE.Mesh(cgeo, ceilMat);
                    ceil.position.y = state.wallHeight - 0.002; // sedikit di bawah pelat lantai atas (hindari z-fighting)
                    tag(ceil, { category: 'room', id: roomKey(room) });
                    levelGroup.add(ceil);
                }
            });

            // 2. Dinding & Bukaan Pintu/Jendela
            const baseWallMat = new THREE.MeshStandardMaterial({ color: state.wallColor, roughness: 0.85 });

            state.walls.forEach(wall => {
                const dx = wall.x2 - wall.x1;
                const dz = wall.y2 - wall.y1;
                const totalLen = Math.hypot(dx, dz);
                if (totalLen < 0.05) return;
                if (wall.hidden) return; // dinding disembunyikan (beserta pintu/jendelanya) agar isi ruangan terlihat

                const angle = Math.atan2(dz, dx);
                const wallGroup = new THREE.Group();
                wallGroup.position.set(wall.x1, 0, wall.y1);
                wallGroup.rotation.y = -angle;
                tag(wallGroup, { category: 'wall', id: wall.id });
                const isSelWall = state.selectedItem?.category === 'wall' && state.selectedItem.id === wall.id;
                const wallTexKey = wall.texKey && CUSTOM_TEXTURES[wall.texKey] ? wall.texKey : null;
                let wallMat = baseWallMat;
                if (wallTexKey) wallMat = new THREE.MeshStandardMaterial({ map: getTilingTexture(wallTexKey), color: wall.color || '#ffffff', roughness: 0.85 }); // wallpaper
                else if (wall.color) wallMat = new THREE.MeshStandardMaterial({ color: wall.color, roughness: 0.85 }); // cat khusus dinding
                // Kotak dinding dengan UV dalam meter bila memakai wallpaper
                const wBox = (bw, bh, bd) => { const g = new THREE.BoxGeometry(bw, bh, bd); if (wallTexKey) scaleBoxUV(g, bw, bh, bd); return g; };
                if (isSelWall) { // sorot dinding terpilih
                    wallMat = wallMat.clone();
                    wallMat.emissive.set('#0e7490');
                    wallMat.emissiveIntensity = 0.45;
                }

                const wallOpenings = state.openings
                    .filter(o => o.wallId === wall.id)
                    .sort((a, b) => a.t - b.t);

                const H = wallHeightOf(wall);
                const T = wallThick(wall);
                // Perpanjang ujung yang bertemu dinding lain supaya sudut tertutup rapat
                const extStart = wallEndTouched(wall, wall.x1, wall.y1) ? T / 2 : 0;
                const extEnd = wallEndTouched(wall, wall.x2, wall.y2) ? T / 2 : 0;
                let cursor = -extStart;

                wallOpenings.forEach(op => {
                    const centerDist = op.t * totalLen;
                    const startDist = Math.max(cursor, centerDist - op.width / 2);
                    const endDist = Math.min(totalLen, centerDist + op.width / 2);
                    const segLen = startDist - cursor;

                    if (segLen > 0.02) {
                        const segMesh = new THREE.Mesh(wBox(segLen, H, T), wallMat);
                        segMesh.position.set(cursor + segLen / 2, H / 2, 0);
                        segMesh.castShadow = segMesh.receiveShadow = true;
                        wallGroup.add(segMesh);
                    }

                    const actualOpW = endDist - startDist;
                    const opCenter = startDist + actualOpW / 2;
                    const partsBefore = wallGroup.children.length;
                    const svgA = op.svgAssetId ? CUSTOM_SVG_ASSETS[op.svgAssetId] : null;
                    const frontTex = svgA && svgKindView(svgA.kind) === 'front' ? getOpeningTexture(op.svgAssetId) : null;
                    const frameMat = new THREE.MeshStandardMaterial({ color: op.frameColor || '#475569', roughness: 0.5 });
                    const fillMat = op.type === 'door'
                        ? new THREE.MeshStandardMaterial({ color: op.fillColor || '#92400e', roughness: 0.6 })
                        : new THREE.MeshStandardMaterial({ color: op.fillColor || '#7dd3fc', transparent: true, opacity: 0.45, roughness: 0.1 });

                    if (op.type === 'door') {
                        const doorH = Math.min(H - 0.1, op.height || 2.15);
                        if (isArchStyle(op.style) && !frontTex) {
                            // Dinding di atas pintu mengikuti lengkungan
                            extrudeShapeMesh(wallGroup, archSpandrelShape(actualOpW, doorH, H), T, wallMat, opCenter, 0, 0).receiveShadow = true;
                        } else if (H - doorH > 0.02) {
                            const topWall = new THREE.Mesh(wBox(actualOpW, H - doorH, T), wallMat);
                            topWall.position.set(opCenter, doorH + (H - doorH) / 2, 0);
                            topWall.castShadow = topWall.receiveShadow = true;
                            wallGroup.add(topWall);
                        }

                        if (frontTex) {
                            // SVG tampak depan: panel tertutup di bidang dinding
                            const panel = new THREE.Mesh(new THREE.PlaneGeometry(actualOpW, doorH), svgPanelMat(frontTex));
                            panel.position.set(opCenter, doorH / 2, 0);
                            wallGroup.add(panel);
                        } else {
                            currentOpenState = op.state || null; addDoorStyle(wallGroup, op.style || 'single', opCenter, actualOpW, doorH, T, fillMat, frameMat, op.flip, op.mirror); currentOpenState = null;
                        }

                    } else if (op.type === 'window') {
                        const sillH = Math.max(0, Math.min(H - 0.3, op.sillHeight ?? 0.95));
                        const winH = Math.max(0.25, Math.min(H - sillH - 0.05, op.height || 1.25));

                        if (sillH > 0.02) {
                            const bottomWall = new THREE.Mesh(wBox(actualOpW, sillH, T), wallMat);
                            bottomWall.position.set(opCenter, sillH / 2, 0);
                            bottomWall.castShadow = bottomWall.receiveShadow = true;
                            wallGroup.add(bottomWall);
                        }

                        if (op.style === 'arch' && !frontTex) {
                            extrudeShapeMesh(wallGroup, archSpandrelShape(actualOpW, winH, H - sillH), T, wallMat, opCenter, sillH, 0).receiveShadow = true;
                        } else if (H - (sillH + winH) > 0.02) {
                            const topWall = new THREE.Mesh(wBox(actualOpW, H - (sillH + winH), T), wallMat);
                            topWall.position.set(opCenter, sillH + winH + (H - (sillH + winH)) / 2, 0);
                            topWall.castShadow = topWall.receiveShadow = true;
                            wallGroup.add(topWall);
                        }

                        if (frontTex) {
                            const panel = new THREE.Mesh(new THREE.PlaneGeometry(actualOpW, winH), svgPanelMat(frontTex));
                            panel.position.set(opCenter, sillH + winH / 2, 0);
                            wallGroup.add(panel);
                        } else {
                            currentOpenState = op.state || null; addWindowStyle(wallGroup, op.style || 'single', opCenter, sillH, actualOpW, winH, T, fillMat, frameMat); currentOpenState = null;
                        }

                        const sill = new THREE.Mesh(new THREE.BoxGeometry(actualOpW + 0.04, 0.05, T + 0.04), frameMat);
                        sill.position.set(opCenter, sillH, 0);
                        wallGroup.add(sill);
                    }

                    // Tandai bagian daun pintu/kaca/ambang sebagai milik bukaan (bukan dinding) agar bisa diklik
                    const opPick = { category: 'opening', id: op.id };
                    for (let i = partsBefore; i < wallGroup.children.length; i++) {
                        const part = wallGroup.children[i];
                        if (part.material !== wallMat) tag(part, opPick);
                    }

                    if (state.selectedItem?.category === 'opening' && state.selectedItem.id === op.id) {
                        const oh = op.type === 'door' ? Math.min(H - 0.1, op.height || 2.15) : Math.max(0.25, Math.min(H - (op.sillHeight ?? 0.95) - 0.05, op.height || 1.25));
                        const oy = op.type === 'door' ? 0 : Math.max(0, Math.min(H - 0.3, op.sillHeight ?? 0.95));
                        const box = new THREE.LineSegments(
                            new THREE.EdgesGeometry(new THREE.BoxGeometry(actualOpW + 0.06, oh + 0.06, T + 0.08)),
                            new THREE.LineBasicMaterial({ color: 0x22d3ee })
                        );
                        box.position.set(opCenter, oy + oh / 2, 0);
                        wallGroup.add(box);
                    }

                    cursor = endDist;
                });

                if (totalLen + extEnd - cursor > 0.02) {
                    const remLen = totalLen + extEnd - cursor;
                    const endSeg = new THREE.Mesh(wBox(remLen, H, T), wallMat);
                    endSeg.position.set(cursor + remLen / 2, H / 2, 0);
                    endSeg.castShadow = endSeg.receiveShadow = true;
                    wallGroup.add(endSeg);
                }

                levelGroup.add(wallGroup);
            });

            // 3. Furnitur 3D: berdiri di atas permukaan lantai ruangannya (atap/pagar mengikuti dasar lantai)
            state.furniture.forEach(item => {
                const isSelected = state.selectedItem?.category === 'furniture' && state.selectedItem?.id === item.id;
                const mesh3D = buildFurnitureMesh3D(item, isSelected, isBaseLevelItem(item) ? 0 : floorHeightAt(item.x, item.y));
                tag(mesh3D, { category: 'furniture', id: item.id });
                levelGroup.add(mesh3D);
            });
        }

        // Jejak tangga (4 titik dunia, sedikit diperlebar) dari lantai ke-i, untuk melubangi pelat di atasnya
        function stairFootprints(levelIdx) {
            const lv = state.levels[levelIdx];
            if (!lv) return [];
            return lv.furniture.filter(f => typeof f.type === 'string' && f.type.startsWith('stairs_') && f.type !== 'stairs_ladder').map(f => {
                const th = (f.rotation * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
                const hw = f.width / 2 + 0.05, hd = f.depth / 2 + 0.05;
                return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, ly]) => ({
                    x: f.x + (f.mirror ? -lx : lx) * c - ly * s,
                    y: f.y + (f.mirror ? -lx : lx) * s + ly * c
                }));
            });
        }

        // Atap berpatokan pada dasar lantai (bukan permukaan lantai ruangan); pagar ikut permukaan tanah/lantai
        function isRoofItem(item) { return typeof item.type === 'string' && (item.type.startsWith('roof_') || item.type.startsWith('skyl_')); }
        // Pagar & partisi sama-sama objek garis tipis (panjang x tebal)
        function isFenceItem(item) { return typeof item.type === 'string' && (item.type.startsWith('fence_') || item.type.startsWith('part_')); }
        function isBaseLevelItem(item) { return isRoofItem(item) || isCeilingMounted(item); }
        // Penutup tanah taman (rumput, jalan, paving): digambar paling bawah di denah agar benda lain tetap bisa diklik
        const GROUND_COVER_TYPES = ['gdn_lawn', 'gdn_lawn_round', 'gdn_path', 'gdn_paving'];
        function isGroundCover(item) { return GROUND_COVER_TYPES.includes(item.type); }

        // Simbol denah atap: area semi-transparan + garis bubungan/rusuk sesuai jenis (sudah dalam sistem koordinat furnitur)
        function drawRoof2D(item, pw, pd, sel) {
            ctx.save();
            const c = item.color || '#9a3412';
            ctx.fillStyle = c + '47';
            ctx.strokeStyle = sel ? '#22d3ee' : '#fbbf24';
            ctx.lineWidth = sel ? 2.5 : 1.6;
            const rect = (x, y, w, h) => { ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); };
            const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
            const t = item.type;
            if (t === 'roof_L') {
                rect(-pw / 2, 0, pw, pd / 2);       // sayap A (depan)
                rect(-pw / 2, -pd / 2, pw / 2, pd);  // sayap B (kiri)
                ctx.setLineDash([5, 4]);
                line(-pw / 2, pd / 4, pw / 2, pd / 4);
                line(-pw / 4, -pd / 2, -pw / 4, pd / 2);
            } else {
                rect(-pw / 2, -pd / 2, pw, pd);
                ctx.setLineDash([5, 4]);
                if (t === 'roof_gable' || t === 'roof_barrel') {
                    line(-pw / 2, 0, pw / 2, 0);
                } else if (t === 'roof_truss') {
                    line(-pw / 2, 0, pw / 2, 0);
                    const n = Math.max(2, Math.round(item.width / 1.0) + 1);
                    ctx.setLineDash([]);
                    for (let i = 0; i < n; i++) { const x = -pw / 2 + (pw * i) / (n - 1); line(x, -pd / 2, x, pd / 2); }
                } else if (t === 'roof_gambrel') {
                    line(-pw / 2, 0, pw / 2, 0);
                    line(-pw / 2, -pd * 0.14, pw / 2, -pd * 0.14); line(-pw / 2, pd * 0.14, pw / 2, pd * 0.14);
                } else if (t === 'roof_flat') {
                    ctx.setLineDash([]);
                    ctx.strokeRect(-pw / 2 + 5, -pd / 2 + 5, pw - 10, pd - 10);
                } else if (t === 'roof_dome' || t === 'roof_cone') {
                    ctx.setLineDash([]);
                    [1, 0.66, 0.33].forEach(k => { ctx.beginPath(); ctx.ellipse(0, 0, Math.max(2, pw / 2 * k), Math.max(2, pd / 2 * k), 0, 0, Math.PI * 2); ctx.stroke(); });
                    if (t === 'roof_cone') for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; line(0, 0, Math.cos(a) * pw / 2, Math.sin(a) * pd / 2); }
                } else if (t === 'roof_joglo' || t === 'roof_pagoda') {
                    ctx.setLineDash([]);
                    [0.62, 0.34].forEach(k => ctx.strokeRect(-pw / 2 * k, -pd / 2 * k, pw * k, pd * k));
                    line(-pw / 2, -pd / 2, -pw * 0.17, -pd * 0.17); line(pw / 2, -pd / 2, pw * 0.17, -pd * 0.17);
                    line(-pw / 2, pd / 2, -pw * 0.17, pd * 0.17); line(pw / 2, pd / 2, pw * 0.17, pd * 0.17);
                } else if (t === 'roof_dutch') {
                    ctx.setLineDash([]);
                    ctx.strokeRect(-pw * 0.28, -pd * 0.2, pw * 0.56, pd * 0.4);
                    line(-pw / 2, -pd / 2, -pw * 0.28, -pd * 0.2); line(pw / 2, -pd / 2, pw * 0.28, -pd * 0.2);
                    line(-pw / 2, pd / 2, -pw * 0.28, pd * 0.2); line(pw / 2, pd / 2, pw * 0.28, pd * 0.2);
                    ctx.setLineDash([5, 4]); line(-pw * 0.28, 0, pw * 0.28, 0);
                } else if (t === 'roof_cross') {
                    line(-pw / 2, 0, pw / 2, 0); line(0, -pd / 2, 0, pd / 2);
                    ctx.setLineDash([]);
                    ctx.strokeRect(-pw * 0.31, -pd / 2, pw * 0.62, pd); ctx.strokeRect(-pw / 2, -pd * 0.31, pw, pd * 0.62);
                } else if (t === 'roof_butterfly') {
                    ctx.setLineDash([]);
                    line(-pw / 2, 0, pw / 2, 0);
                    [-1, 1].forEach(s => { line(0, s * pd / 4, -5, s * pd / 4 - s * 7); line(0, s * pd / 4, 5, s * pd / 4 - s * 7); line(0, s * pd / 4, 0, 0); });
                } else if (t === 'roof_sawtooth') {
                    const n = Math.max(2, Math.round(item.depth / 2));
                    for (let i = 1; i <= n; i++) line(-pw / 2, -pd / 2 + (pd * i) / n, pw / 2, -pd / 2 + (pd * i) / n);
                } else if (t === 'roof_canopy') {
                    ctx.setLineDash([]);
                    line(-pw / 2, -pd / 2, pw / 2, pd / 2); line(-pw / 2, pd / 2, pw / 2, -pd / 2);
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { ctx.fillStyle = '#e2e8f0'; ctx.fillRect(sx * (pw / 2 - 6) - 3, sz * (pd / 2 - 6) - 3, 6, 6); });
                } else if (t === 'roof_gableend') {
                    line(-pw / 2, 0, pw / 2, 0);
                } else if (t.startsWith('skyl_')) {
                    ctx.setLineDash([]);
                    line(-pw / 2, -pd / 2, pw / 2, pd / 2); line(-pw / 2, pd / 2, pw / 2, -pd / 2);
                } else if (t === 'roof_asym') {
                    line(-pw / 2, pd * 0.18, pw / 2, pd * 0.18);
                } else if (t === 'roof_shed') {
                    line(-pw / 2, -pd / 2 + 3, pw / 2, -pd / 2 + 3); // sisi tinggi
                    ctx.setLineDash([]);
                    line(0, -pd / 4, 0, pd / 4); // panah ke sisi rendah
                    line(0, pd / 4, -5, pd / 4 - 7); line(0, pd / 4, 5, pd / 4 - 7);
                } else { // perisai / limas
                    const alongX = pw >= pd;
                    const r = Math.abs(pw - pd) / 2;
                    const R1 = alongX ? [-r, 0] : [0, -r], R2 = alongX ? [r, 0] : [0, r];
                    line(R1[0], R1[1], R2[0], R2[1]);
                    line(-pw / 2, -pd / 2, R1[0], R1[1]); line(-pw / 2, pd / 2, alongX ? R1[0] : R2[0], alongX ? R1[1] : R2[1]);
                    line(pw / 2, -pd / 2, alongX ? R2[0] : R1[0], alongX ? R2[1] : R1[1]); line(pw / 2, pd / 2, R2[0], R2[1]);
                }
            }
            ctx.restore();
        }

        // Simbol denah kamar mandi / dapur / listrik / utilitas (koordinat furnitur: depan = +y)
        function drawFixture2D(item, pw, pd, sel) {
            ctx.save();
            const t = item.type;
            ctx.lineWidth = sel ? 2.5 : 1.3;
            ctx.strokeStyle = sel ? '#22d3ee' : '#e2e8f0';
            ctx.fillStyle = (item.color && /^#[0-9a-fA-F]{6}$/.test(item.color) ? item.color : '#94a3b8') + 'bb';
            const rect = (x, y, w, h, r = 0) => { ctx.beginPath(); if (r) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke(); };
            const ring = (x, y, rx, ry, fill = false) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2); if (fill) ctx.fill(); ctx.stroke(); };
            const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
            const plain = () => { ctx.setLineDash([]); };
            if (window.RK && RK.draw2D(t, item, pw, pd, sel, { rect, ring, line, plain })) { ctx.restore(); return; }

            if (t.startsWith('elec_')) { // penanda kecil yang selalu terbaca di layar
                const r = Math.max(8, Math.max(pw, pd) * 0.7);
                ctx.fillStyle = t === 'elec_switch' ? '#a7f3d0' : t === 'elec_panel' ? '#fca5a5' : '#fde68a';
                ctx.strokeStyle = sel ? '#22d3ee' : '#0f172a';
                ctx.lineWidth = sel ? 2.5 : 1.5;
                ring(0, 0, r, r, true);
                ctx.fillStyle = '#0f172a';
                if (t === 'elec_switch') line(-r * 0.45, r * 0.35, r * 0.45, -r * 0.35);
                else if (t === 'elec_panel') { ctx.fillRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8); }
                else {
                    [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * r * 0.32, 0, 1.8, 0, Math.PI * 2); ctx.fill(); });
                    if (t !== 'elec_outlet') { ctx.beginPath(); ctx.arc(0, r * 0.45, 1.8, 0, Math.PI * 2); ctx.fill(); }
                }
                ctx.restore();
                return;
            }
            if (t.startsWith('lamp_')) { // simbol denah pencahayaan; selalu terbaca walau benda kecil
                const MIN = 8;
                ctx.fillStyle = item.on === false ? '#9ca3af' : '#fde68a'; // lampu mati = abu-abu
                ctx.strokeStyle = sel ? '#22d3ee' : '#78350f';
                ctx.lineWidth = sel ? 2.4 : 1.4;
                const rr = Math.max(MIN, Math.max(pw, pd) / 2);
                if (t === 'lamp_downlight') {
                    ring(0, 0, rr, rr, true); line(-rr * 0.6, 0, rr * 0.6, 0); line(0, -rr * 0.6, 0, rr * 0.6);
                } else if (t === 'lamp_panel') {
                    const s = Math.max(14, pw); rect(-s / 2, -s / 2, s, s, 2); line(-s / 2, -s / 2, s / 2, s / 2); line(s / 2, -s / 2, -s / 2, s / 2);
                } else if (t === 'lamp_tube') {
                    const L = Math.max(16, pw), T = Math.max(7, pd); rect(-L / 2, -T / 2, L, T, 2); line(-L / 2 + 3, 0, L / 2 - 3, 0);
                } else if (t === 'lamp_round') {
                    ring(0, 0, rr, rr, true); ring(0, 0, rr * 0.55, rr * 0.55);
                } else if (t === 'lamp_pendant') {
                    ring(0, 0, rr, rr, true); ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
                } else if (t === 'lamp_chandelier') {
                    ring(0, 0, rr, rr, true);
                    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; line(Math.cos(a) * rr * 0.3, Math.sin(a) * rr * 0.3, Math.cos(a) * rr * 0.9, Math.sin(a) * rr * 0.9); }
                } else if (t === 'lamp_wall') {
                    ctx.beginPath(); ctx.arc(0, -pd / 2, Math.max(8, pw * 0.5), 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
                } else if (t === 'lamp_floor') {
                    ring(0, 0, rr, rr, true); ring(0, 0, rr * 0.4, rr * 0.4);
                } else { // lampu meja
                    ring(0, 0, rr * 0.9, rr * 0.9, true); ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
                return;
            }
            if (/^(app_|fur_|gdn_)/.test(t)) { // AC, kipas, TV, kasur, lemari, taman
                drawExtra2D(item, pw, pd, sel, { rect, ring, line, plain });
                ctx.restore();
                return;
            }
            switch (t) {
                case 'san_toilet': case 'san_toilet_wall':
                    rect(-pw * 0.46, -pd / 2, pw * 0.92, pd * 0.26, 3);
                    ring(0, pd * 0.12, pw * 0.5, pd * 0.38);
                    break;
                case 'san_bidet':
                    ring(0, pd * 0.05, pw * 0.5, pd * 0.45); ring(0, -pd * 0.3, 2.5, 2.5, true);
                    break;
                case 'san_urinal':
                    rect(-pw / 2, -pd / 2, pw, pd, pw * 0.4); ring(0, 0, pw * 0.2, pd * 0.25);
                    break;
                case 'san_basin_pedestal': case 'san_basin_vanity': case 'san_basin_wall':
                    rect(-pw / 2, -pd / 2, pw, pd, 4);
                    ring(0, pd * 0.05, pw * 0.36, pd * 0.32); ring(0, -pd * 0.36, 2.5, 2.5, true);
                    break;
                case 'san_bath_oval':
                    ring(0, 0, pw / 2, pd / 2, true); ring(0, 0, pw * 0.44, pd * 0.4); ring(-pw * 0.36, 0, 2.5, 2.5, true);
                    break;
                case 'san_bath_rect':
                    rect(-pw / 2, -pd / 2, pw, pd, 4); rect(-pw / 2 + 5, -pd / 2 + 5, pw - 10, pd - 10, pd * 0.3); ring(-pw * 0.36, 0, 2.5, 2.5, true);
                    break;
                case 'san_shower_box': case 'san_shower_open':
                    rect(-pw / 2, -pd / 2, pw, pd);
                    ctx.setLineDash([4, 3]); line(-pw / 2, -pd / 2, pw / 2, pd / 2); line(pw / 2, -pd / 2, -pw / 2, pd / 2); plain();
                    ring(0, 0, 3, 3, true);
                    ctx.strokeStyle = sel ? '#22d3ee' : '#7dd3fc'; ctx.lineWidth = 3; line(pw / 2, -pd / 2, pw / 2, pd / 2);
                    break;
                case 'san_cabinet': case 'san_shelf': case 'san_mirror':
                    rect(-pw / 2, -pd / 2, pw, pd, 2);
                    if (t === 'san_shelf') { for (let i = 1; i < 4; i++) line(-pw / 2, -pd / 2 + (pd * i) / 4, pw / 2, -pd / 2 + (pd * i) / 4); }
                    break;
                case 'kit_base': case 'kit_tall':
                    rect(-pw / 2, -pd / 2, pw, pd, 2);
                    for (let i = 1; i < Math.max(1, Math.round(item.width / 0.45)); i++) line(-pw / 2 + (pw * i) / Math.round(item.width / 0.45), pd * 0.2, -pw / 2 + (pw * i) / Math.round(item.width / 0.45), pd / 2);
                    break;
                case 'kit_sink':
                    rect(-pw / 2, -pd / 2, pw, pd, 2); rect(-pw * 0.34, -pd * 0.34, pw * 0.4, pd * 0.68, 3); ring(-pw * 0.14, -pd * 0.4, 2.5, 2.5, true);
                    break;
                case 'kit_hob':
                    rect(-pw / 2, -pd / 2, pw, pd, 2);
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => ring(sx * pw * 0.22, sz * pd * 0.22, pw * 0.13, pd * 0.13));
                    break;
                case 'kit_hang': case 'kit_hood':
                    ctx.setLineDash([5, 3]); rect(-pw / 2, -pd / 2, pw, pd, 2); plain();
                    break;
                case 'kit_fridge':
                    rect(-pw / 2, -pd / 2, pw, pd, 3); line(-pw / 2, pd * 0.1, pw / 2, pd * 0.1);
                    break;
                case 'kit_island':
                    rect(-pw / 2, -pd / 2, pw, pd, 3);
                    for (let i = -1; i <= 1; i++) ring(i * pw * 0.28, pd / 2 + Math.min(14, pd * 0.4), 6, 6);
                    ring(-pw * 0.2, -pd * 0.1, pw * 0.1, pd * 0.12);
                    break;
                case 'util_tank': case 'util_tank_roof':
                    ring(0, 0, pw / 2, pd / 2, true);
                    if (t === 'util_tank') { line(-pw * 0.35, -pd * 0.35, pw * 0.35, pd * 0.35); line(pw * 0.35, -pd * 0.35, -pw * 0.35, pd * 0.35); }
                    break;
                default:
                    rect(-pw / 2, -pd / 2, pw, pd, 3);
            }
            ctx.restore();
        }

        // Simbol denah: AC, kipas, TV, kasur, lemari, rak, dan taman (koordinat furnitur: depan = +y)
        function drawExtra2D(item, pw, pd, sel, h) {
            const { rect, ring, line, plain } = h;
            const t = item.type, isOn = item.on !== false;
            const base = (item.color && /^#[0-9a-fA-F]{6}$/.test(item.color)) ? item.color : '#94a3b8';
            const tint = a => base + Math.round(a * 255).toString(16).padStart(2, '0');
            const dot = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
            const power = (x, y) => dot(x, y, 3.2, isOn ? '#22c55e' : '#94a3b8');
            const label = (txt, y = 0, size = 9) => { ctx.fillStyle = '#0f172a'; ctx.font = `700 ${size}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, y); };
            const R = Math.max(8, Math.min(pw, pd) / 2);
            const blades = (n, r, off = 0.4) => { for (let i = 0; i < n; i++) { const a = off + (i / n) * Math.PI * 2; line(0, 0, Math.cos(a) * r, Math.sin(a) * r); } };
            plain();

            if (t === 'app_ac_split' || t === 'app_ac_standing') {
                ctx.fillStyle = '#e0f2fe'; rect(-pw / 2, -pd / 2, pw, Math.max(pd, 7), 2);
                if (isOn) { ctx.strokeStyle = '#38bdf8'; [-0.3, 0, 0.3].forEach(k => line(pw * k, pd / 2 + 2, pw * k, pd / 2 + 8)); }
                label('AC', 0, Math.max(7, Math.min(10, pd * 0.8))); power(pw / 2 - 5, -pd / 2 + 4);
            } else if (t === 'app_ac_cassette') {
                ctx.fillStyle = '#e0f2fe'; rect(-pw / 2, -pd / 2, pw, pd, 3);
                line(-pw / 2, -pd / 2, pw / 2, pd / 2); line(pw / 2, -pd / 2, -pw / 2, pd / 2); power(pw / 2 - 6, -pd / 2 + 6);
            } else if (t === 'app_ac_outdoor') {
                ctx.fillStyle = '#e2e8f0'; rect(-pw / 2, -pd / 2, pw, pd, 2); ring(-pw * 0.08, 0, Math.min(pw, pd) * 0.36, Math.min(pw, pd) * 0.36); label('AC', 0, 7); power(pw / 2 - 5, -pd / 2 + 4);
            } else if (t.startsWith('app_fan_')) {
                ctx.fillStyle = '#e2e8f0cc'; ring(0, 0, R, R, true); blades(t === 'app_fan_ceiling' ? 4 : 3, R * 0.85); dot(0, 0, 2.5, '#475569'); power(R * 0.7, -R * 0.7);
            } else if (t === 'app_tv_wall' || t === 'app_tv_stand') {
                ctx.fillStyle = '#111827'; rect(-pw / 2, -Math.max(pd, 5) / 2, pw, Math.max(pd, 5), 1); ctx.fillStyle = isOn ? '#38bdf8' : '#475569'; ctx.fillRect(-pw / 2 + 2, -Math.max(pd, 5) / 2 + 1.5, pw - 4, Math.max(2, Math.max(pd, 5) - 3));
                ctx.fillStyle = '#0f172a'; ctx.font = '700 8px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TV', 0, -Math.max(pd, 5) / 2 - 7);
            } else if (t === 'fur_bed_single' || t === 'fur_bed_queen' || t === 'fur_bed_divan') {
                ctx.fillStyle = tint(0.55); rect(-pw / 2, -pd / 2, pw, pd, 4);
                ctx.fillStyle = '#f8fafc'; const np = pw / view2D.scale > 1.3 ? 2 : 1;
                for (let i = 0; i < np; i++) { const cw = (pw * 0.86) / np - 3; rect(-pw * 0.43 + (i * pw * 0.86) / np + 1.5, -pd / 2 + 4, cw, pd * 0.16, 3); }
                line(-pw / 2 + 3, -pd * 0.1, pw / 2 - 3, -pd * 0.1);
            } else if (t === 'fur_bed_bunk') {
                ctx.fillStyle = tint(0.55); rect(-pw / 2, -pd / 2, pw, pd, 3);
                ctx.fillStyle = '#f8fafc'; rect(-pw * 0.38, -pd / 2 + 4, pw * 0.76, pd * 0.14, 3);
                line(-pw / 2, -pd / 2, pw / 2, pd / 2); line(pw / 2, -pd / 2, -pw / 2, pd / 2);
            } else if (t === 'fur_bed_baby') {
                ctx.fillStyle = tint(0.5); rect(-pw / 2, -pd / 2, pw, pd, 3);
                for (let i = 1; i < 6; i++) { line(-pw / 2 + (pw * i) / 6, -pd / 2, -pw / 2 + (pw * i) / 6, pd / 2); }
            } else if (t === 'fur_nightstand') {
                ctx.fillStyle = tint(0.7); rect(-pw / 2, -pd / 2, pw, pd, 2); line(-pw / 2, 0, pw / 2, 0); dot(0, -pd * 0.25, 1.5, '#0f172a'); dot(0, pd * 0.25, 1.5, '#0f172a');
            } else if (t === 'fur_ward_2door' || t === 'fur_ward_sliding') {
                ctx.fillStyle = tint(0.65); rect(-pw / 2, -pd / 2, pw, pd, 2);
                if (t === 'fur_ward_2door') { line(0, -pd / 2, 0, pd / 2); } else { ctx.strokeRect(-pw / 2 + 1, -pd * 0.1, pw * 0.54, pd * 0.35); ctx.strokeRect(-pw * 0.04, -pd * 0.3, pw * 0.54, pd * 0.35); }
                line(-pw / 2, -pd / 2, pw / 2, pd / 2);
            } else if (t === 'fur_ward_open') {
                ctx.fillStyle = tint(0.5); rect(-pw / 2, -pd / 2, pw, pd, 2); line(0, -pd / 2, 0, pd / 2);
                for (let i = 0; i < 6; i++) { line(-pw * 0.45 + i * pw * 0.07, -pd * 0.2, -pw * 0.45 + i * pw * 0.07, pd * 0.2); line(pw * 0.05 + i * pw * 0.07, -pd * 0.2, pw * 0.05 + i * pw * 0.07, pd * 0.2); }
            } else if (t === 'fur_dresser') {
                ctx.fillStyle = tint(0.7); rect(-pw / 2, -pd / 2, pw, pd, 2); line(-pw / 2, -pd / 6, pw / 2, -pd / 6); line(-pw / 2, pd / 6, pw / 2, pd / 6);
            } else if (t === 'fur_shelf_book' || t === 'fur_shoe') {
                ctx.fillStyle = tint(0.65); rect(-pw / 2, -pd / 2, pw, pd, 1); const n = t === 'fur_shoe' ? 4 : 6;
                for (let i = 0; i < n; i++) line(-pw / 2 + (pw * (i + 0.5)) / n, -pd / 2, -pw / 2 + (pw * (i + 0.5)) / n, pd / 2);
            } else if (t === 'fur_tvcab' || t === 'fur_tvset') {
                ctx.fillStyle = tint(0.7); rect(-pw / 2, -pd / 2, pw, pd, 2); line(-pw * 0.17, -pd / 2, -pw * 0.17, pd / 2); line(pw * 0.17, -pd / 2, pw * 0.17, pd / 2);
                if (t === 'fur_tvset') { ctx.fillStyle = isOn ? '#38bdf8' : '#111827'; rect(-pw * 0.3, -pd * 0.18, pw * 0.6, Math.max(4, pd * 0.16), 1); power(pw / 2 - 5, -pd / 2 + 4); }
            } else if (t === 'gdn_tree_round' || t === 'gdn_tree_flower') {
                ctx.fillStyle = '#16a34a88'; ring(0, 0, pw / 2, pd / 2, true); ctx.fillStyle = '#15803d66'; ring(-pw * 0.12, -pd * 0.1, pw * 0.26, pd * 0.26, true);
                dot(0, 0, 3, '#6b4423'); if (t === 'gdn_tree_flower') for (let i = 0; i < 9; i++) { const a = i * 2.4, r = pw * (0.12 + (i % 4) * 0.08); dot(Math.cos(a) * r, Math.sin(a) * r, 2.2, '#f9a8d4'); }
            } else if (t === 'gdn_tree_palm' || t === 'gdn_banana') {
                ctx.strokeStyle = '#15803d'; ctx.lineWidth = 3; blades(t === 'gdn_banana' ? 7 : 9, Math.min(pw, pd) / 2, 0.2); ctx.lineWidth = sel ? 2.5 : 1.3; ctx.strokeStyle = sel ? '#22d3ee' : '#e2e8f0'; dot(0, 0, 3.5, '#6b4423');
            } else if (t === 'gdn_tree_pine') {
                [1, 0.72, 0.46].forEach((k, i) => { ctx.fillStyle = i % 2 ? '#15803d99' : '#16a34a99'; ring(0, 0, pw / 2 * k, pd / 2 * k, true); }); dot(0, 0, 2.5, '#6b4423');
            } else if (t === 'gdn_bamboo') {
                const Rn = seeded(13); ctx.fillStyle = '#84a93b99';
                for (let i = 0; i < 9; i++) { const a = Rn() * Math.PI * 2, r = Rn() * pw * 0.32; ring(Math.cos(a) * r, Math.sin(a) * r, 5, 5, true); }
            } else if (t === 'gdn_bush' || t === 'gdn_pot') {
                ctx.fillStyle = tint(0.65); ring(0, 0, pw / 2, pd / 2, true); if (t === 'gdn_pot') { ctx.fillStyle = '#c2410c'; ring(0, 0, pw * 0.3, pd * 0.3, true); } else { ring(-pw * 0.12, -pd * 0.1, pw * 0.22, pd * 0.22); }
            } else if (t === 'gdn_hedge' || t === 'gdn_planter') {
                ctx.fillStyle = tint(0.65); rect(-pw / 2, -pd / 2, pw, pd, Math.min(pd / 2, 8));
                const n = Math.max(2, Math.round(pw / (pd * 1.2))); for (let i = 0; i < n; i++) ring(-pw / 2 + (pw * (i + 0.5)) / n, 0, Math.min(pd * 0.32, 8), Math.min(pd * 0.32, 8));
            } else if (t === 'gdn_flowerbed') {
                ctx.fillStyle = '#5b3a2988'; rect(-pw / 2, -pd / 2, pw, pd, 3); const Rn = seeded(21);
                for (let i = 0; i < 18; i++) dot((Rn() - 0.5) * (pw - 8), (Rn() - 0.5) * (pd - 8), 2.4, ['#f472b6', '#fbbf24', '#f87171', '#c084fc', '#fb923c'][i % 5]);
            } else if (t === 'gdn_lawn' || t === 'gdn_lawn_round') {
                ctx.fillStyle = tint(0.45); if (t === 'gdn_lawn') rect(-pw / 2, -pd / 2, pw, pd, 3); else ring(0, 0, pw / 2, pd / 2, true);
                ctx.save(); ctx.strokeStyle = '#3f8f3a66'; ctx.lineWidth = 1; const stepPx = 10; for (let x = -pw / 2 + 6; x < pw / 2; x += stepPx) for (let y = -pd / 2 + 6; y < pd / 2; y += stepPx * 1.4) { if (t === 'gdn_lawn_round' && (x * x) / ((pw / 2) ** 2) + (y * y) / ((pd / 2) ** 2) > 0.85) continue; line(x, y, x - 2, y - 4); line(x, y, x + 2, y - 4); } ctx.restore();
            } else if (t === 'gdn_path') {
                const n = Math.max(3, Math.floor(item.depth / 0.6)); ctx.fillStyle = tint(0.7);
                for (let i = 0; i < n; i++) ring((i % 2 ? 1 : -1) * pw * 0.1, -pd / 2 + ((i + 0.5) * pd) / n, pw * 0.36, (pd / n) * 0.36, true);
            } else if (t === 'gdn_paving') {
                ctx.fillStyle = tint(0.6); rect(-pw / 2, -pd / 2, pw, pd, 1);
                const nx = Math.min(14, Math.floor(item.width / 0.5)), nz = Math.min(14, Math.floor(item.depth / 0.5));
                for (let i = 1; i < nx; i++) line(-pw / 2 + (pw * i) / nx, -pd / 2, -pw / 2 + (pw * i) / nx, pd / 2);
                for (let i = 1; i < nz; i++) line(-pw / 2, -pd / 2 + (pd * i) / nz, pw / 2, -pd / 2 + (pd * i) / nz);
            } else if (t === 'gdn_pond' || t === 'gdn_fountain') {
                ctx.fillStyle = '#9ca3afaa'; ring(0, 0, pw / 2, pd / 2, true); ctx.fillStyle = '#38bdf8bb'; ring(0, 0, pw * 0.43, pd * 0.43, true);
                if (t === 'gdn_fountain') { ring(0, 0, pw * 0.25, pd * 0.25); dot(0, 0, 3, '#e0f2fe'); } else { ctx.fillStyle = '#3f9142'; ring(-pw * 0.2, pd * 0.1, 5, 5, true); ring(pw * 0.2, -pd * 0.15, 5, 5, true); ctx.fillStyle = '#fb923c'; ring(0, -pd * 0.1, 4, 2, true); }
            } else if (t === 'gdn_pool') {
                ctx.fillStyle = '#e5e7ebcc'; rect(-pw / 2, -pd / 2, pw, pd, 3); ctx.fillStyle = '#22b8d9aa'; rect(-pw / 2 + 7, -pd / 2 + 7, pw - 14, pd - 14, 2);
                ctx.strokeStyle = '#ffffff88'; for (let i = 1; i < 4; i++) line(-pw / 2 + 12, -pd / 2 + 7 + ((pd - 14) * i) / 4, pw / 2 - 12, -pd / 2 + 7 + ((pd - 14) * i) / 4);
            } else if (t === 'gdn_rock') {
                ctx.fillStyle = '#8b8f98cc'; ring(0, 0, pw * 0.42, pd * 0.42, true); ring(pw * 0.3, pd * 0.12, pw * 0.2, pd * 0.2, true); ring(-pw * 0.28, -pd * 0.12, pw * 0.16, pd * 0.16, true);
            } else if (t === 'gdn_bench') {
                ctx.fillStyle = tint(0.7); rect(-pw / 2, -pd / 2, pw, pd, 2); for (let i = 1; i < 4; i++) line(-pw / 2, -pd / 2 + (pd * i) / 4, pw / 2, -pd / 2 + (pd * i) / 4);
            } else if (t === 'gdn_gazebo') {
                ctx.fillStyle = tint(0.3); rect(-pw / 2, -pd / 2, pw, pd, 2); ctx.setLineDash([5, 4]); line(-pw / 2, -pd / 2, pw / 2, pd / 2); line(pw / 2, -pd / 2, -pw / 2, pd / 2); plain();
                [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => dot(sx * (pw / 2 - 5), sz * (pd / 2 - 5), 3.5, '#8b5a2b'));
            } else if (t === 'gdn_pergola') {
                ctx.fillStyle = tint(0.25); rect(-pw / 2, -pd / 2, pw, pd, 1); const n = Math.max(4, Math.round(item.width / 0.4)); for (let i = 0; i < n; i++) line(-pw / 2 + (pw * i) / (n - 1), -pd / 2, -pw / 2 + (pw * i) / (n - 1), pd / 2);
                [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => dot(sx * (pw / 2 - 4), sz * (pd / 2 - 4), 3.5, '#8b5a2b'));
            } else if (t === 'gdn_umbrella') {
                ctx.fillStyle = tint(0.5); ring(0, 0, pw / 2, pd / 2, true); blades(8, Math.min(pw, pd) / 2, 0); ctx.fillStyle = '#8b5a2b'; ring(0, 0, pw * 0.2, pd * 0.2, true);
            } else if (t === 'gdn_swing') {
                ctx.fillStyle = tint(0.3); rect(-pw / 2, -pd / 2, pw, pd, 1); line(-pw / 2, 0, pw / 2, 0); ctx.fillStyle = '#ef4444'; rect(-pw * 0.2, -pd * 0.08, pw * 0.4, pd * 0.16, 1);
            } else {
                ctx.fillStyle = tint(0.6); rect(-pw / 2, -pd / 2, pw, pd, 3);
            }
        }

        // Simbol denah tangga: kotak + garis anak tangga + panah arah naik (sudah dalam koordinat furnitur)
        function drawStairs2D(item, pw, pd, sel) {
            ctx.save();
            ctx.fillStyle = (item.color || '#b08968') + '55';
            ctx.strokeStyle = sel ? '#22d3ee' : '#e2e8f0';
            ctx.lineWidth = sel ? 2.5 : 1.4;
            const t = item.type;
            const n = Math.max(3, Math.round(item.height / 0.18));
            const arrow = (x1, y1, x2, y2) => {
                ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                const a = Math.atan2(y2 - y1, x2 - x1);
                ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 8 * Math.cos(a - 0.45), y2 - 8 * Math.sin(a - 0.45));
                ctx.moveTo(x2, y2); ctx.lineTo(x2 - 8 * Math.cos(a + 0.45), y2 - 8 * Math.sin(a + 0.45)); ctx.stroke();
            };
            const treads = (x, y, w, h, count, alongY) => {
                ctx.beginPath();
                for (let i = 1; i < count; i++) {
                    if (alongY) { ctx.moveTo(x, y + (h * i) / count); ctx.lineTo(x + w, y + (h * i) / count); }
                    else { ctx.moveTo(x + (w * i) / count, y); ctx.lineTo(x + (w * i) / count, y + h); }
                }
                ctx.stroke();
            };
            if (t === 'stairs_spiral') {
                const R = Math.min(pw, pd) / 2;
                ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath();
                for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
                ctx.stroke();
                ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.stroke();
            } else if (t === 'stairs_curved') {
                const R = Math.min(pw, pd), r = R * 0.38, cx0 = -pw / 2, cy0 = -pd / 2;
                ctx.beginPath(); ctx.arc(cx0, cy0, R, 0, Math.PI / 2); ctx.arc(cx0, cy0, r, Math.PI / 2, 0, true); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); for (let i = 1; i < n; i++) { const a = (i / n) * Math.PI / 2; ctx.moveTo(cx0 + Math.cos(a) * r, cy0 + Math.sin(a) * r); ctx.lineTo(cx0 + Math.cos(a) * R, cy0 + Math.sin(a) * R); } ctx.stroke();
                arrow(cx0 + (R + r) / 2, cy0 + 6, cx0 + 6, cy0 + (R + r) / 2);
            } else if (t === 'stairs_L' || t === 'stairs_winder') {
                const sw = Math.min(1.1, item.width * 0.45, item.depth * 0.45) * view2D.scale;
                ctx.fillRect(-pw / 2, -pd / 2, sw, pd - 0); ctx.strokeRect(-pw / 2, -pd / 2, sw, pd);
                ctx.fillRect(-pw / 2 + sw, pd / 2 - sw, pw - sw, sw); ctx.strokeRect(-pw / 2 + sw, pd / 2 - sw, pw - sw, sw);
                treads(-pw / 2, -pd / 2, sw, pd - sw, Math.round(n / 2), true);
                treads(-pw / 2 + sw, pd / 2 - sw, pw - sw, sw, Math.round(n / 2), false);
                arrow(-pw / 2 + sw / 2, -pd / 2 + 6, -pw / 2 + sw / 2, pd / 2 - sw - 4);
            } else if (t === 'stairs_U') {
                const sw = (item.width - 0.1) / 2 * view2D.scale;
                ctx.fillRect(-pw / 2, -pd / 2, pw, pd); ctx.strokeRect(-pw / 2, -pd / 2, pw, pd);
                treads(-pw / 2, -pd / 2, sw, pd - sw, Math.round(n / 2), true);
                treads(pw / 2 - sw, -pd / 2, sw, pd - sw, Math.round(n / 2), true);
                ctx.beginPath(); ctx.moveTo(-pw / 2, pd / 2 - sw); ctx.lineTo(pw / 2, pd / 2 - sw); ctx.stroke();
                arrow(-pw / 2 + sw / 2, -pd / 2 + 6, -pw / 2 + sw / 2, pd / 2 - sw - 4);
            } else { // lurus / melayang / ladder
                ctx.fillRect(-pw / 2, -pd / 2, pw, pd); ctx.strokeRect(-pw / 2, -pd / 2, pw, pd);
                treads(-pw / 2, -pd / 2, pw, pd, t === 'stairs_ladder' ? Math.max(4, Math.round(item.depth / 0.28)) : n, true);
                arrow(0, -pd / 2 + 6, 0, pd / 2 - 6);
            }
            ctx.restore();
        }

        // Simbol denah pagar: garis tebal dengan tiang di ujung dan tiap ~1 m
        function drawFence2D(item, pw, pd, sel) {
            ctx.save();
            const th = Math.max(3, pd);
            ctx.fillStyle = item.type === 'fence_gate' ? '#475569' : (item.color || '#94a3b8');
            ctx.strokeStyle = sel ? '#22d3ee' : '#0f172a';
            ctx.lineWidth = sel ? 2 : 1;
            ctx.fillRect(-pw / 2, -th / 2, pw, th);
            ctx.strokeRect(-pw / 2, -th / 2, pw, th);
            const n = Math.max(1, Math.round(item.width));
            ctx.fillStyle = sel ? '#22d3ee' : '#e2e8f0';
            for (let i = 0; i <= n; i++) {
                const x = -pw / 2 + (pw * i) / n;
                ctx.fillRect(x - 2.5, -th / 2 - 1.5, 5, th + 3);
            }
            if (item.type === 'fence_gate') { // ayunan gerbang
                ctx.strokeStyle = '#94a3b8';
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.arc(-pw / 2, 0, pw, 0, Math.PI / 2);
                ctx.stroke();
            }
            ctx.restore();
        }

        function resize3D() {
            if (!renderer || !camera) return;
            const w = container3d.clientWidth;
            const h = container3d.clientHeight;
            if (w === 0 || h === 0) return;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        }

        function resetCamera3D() {
            camera.position.set(6.5, 6.5, 7.5);
            controls.target.set(0, 0.8, 0);
            controls.update();
        }

        // -------------------- FOKUS KAMERA 3D --------------------
        let camAnim = null;

        // Pindahkan kamera dengan halus agar objek/area (pusat c, radius r) memenuhi layar; arah pandang dipertahankan
        function flyCameraTo(center, radius, dirOverride) {
            if (!camera || !controls) return;
            const dir = (dirOverride || camera.position.clone().sub(controls.target)).normalize();
            if (dir.lengthSq() < 1e-6) dir.set(0.6, 0.5, 0.6).normalize();
            if (!dirOverride && Math.abs(dir.y) > 0.97) dir.set(dir.x + 0.3, dir.y * 0.8, dir.z + 0.3).normalize(); // hindari tepat dari atas
            const dist = Math.max(1.0, radius / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1);
            camAnim = {
                t0: performance.now(), dur: 650,
                fromPos: camera.position.clone(), fromTarget: controls.target.clone(),
                toPos: center.clone().add(dir.multiplyScalar(dist)), toTarget: center.clone()
            };
            controls.minDistance = 0.4;
        }

        function stepCamAnim(now) {
            if (!camAnim) return;
            const k = Math.min(1, (now - camAnim.t0) / camAnim.dur);
            const e = 1 - Math.pow(1 - k, 3); // ease-out
            camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
            controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, e);
            controls.update();
            if (k >= 1) camAnim = null;
        }

        // Pusat & ukuran (radius) objek terpilih di dunia 3D
        function getSelectionBounds3D() {
            if (!state.selectedItem) return null;
            const base = levelBaseY(state.activeLevel);
            const { category, id } = state.selectedItem;
            if (category === 'furniture') {
                const f = state.furniture.find(i => i.id === id);
                if (!f) return null;
                const fh = isBaseLevelItem(f) ? 0 : floorHeightAt(f.x, f.y);
                const y0 = base + fh + (f.elevation || 0);
                return { center: new THREE.Vector3(f.x, y0 + f.height / 2, f.y), radius: Math.max(0.45, Math.max(f.width, f.depth, f.height) * 0.65) };
            }
            if (category === 'opening') {
                const op = state.openings.find(o => o.id === id);
                const wall = op ? state.walls.find(w => w.id === op.wallId) : null;
                if (!op || !wall) return null;
                const h = op.height || 1.2, y0 = op.type === 'door' ? 0 : (op.sillHeight ?? 0.95);
                return {
                    center: new THREE.Vector3(wall.x1 + (wall.x2 - wall.x1) * op.t, base + y0 + h / 2, wall.y1 + (wall.y2 - wall.y1) * op.t),
                    radius: Math.max(op.width, h) * 0.9 + 0.3
                };
            }
            if (category === 'wall') {
                const wall = state.walls.find(w => w.id === id);
                if (!wall) return null;
                return {
                    center: new THREE.Vector3((wall.x1 + wall.x2) / 2, base + state.wallHeight / 2, (wall.y1 + wall.y2) / 2),
                    radius: Math.max(wallLength(wall), state.wallHeight) * 0.6
                };
            }
            if (category === 'room') {
                const room = selectedRoom();
                if (!room) return null;
                const xs = room.pts.map(p => p.x), ys = room.pts.map(p => p.y);
                const w = Math.max(...xs) - Math.min(...xs), d = Math.max(...ys) - Math.min(...ys);
                return { center: new THREE.Vector3(room.cx, base + state.wallHeight / 2, room.cy), radius: Math.max(w, d, state.wallHeight) * 0.62 };
            }
            return null;
        }

        // Zoom kamera 3D ke objek terpilih (dinding, pintu/jendela, furnitur, ruangan) untuk memeriksa celah / kesalahan
        function focusSelected3D() {
            const b = getSelectionBounds3D();
            if (!b) { showToast('Pilih objek dulu untuk difokuskan'); return; }
            if (state.viewMode === '2d') { setViewMode('split'); }
            flyCameraTo(b.center, b.radius);
            showToast('Fokus ke objek terpilih. Putar & zoom untuk memeriksa.');
        }

        // Tampilkan seluruh bangunan (semua lantai sampai lantai aktif)
        function fitAll3D() {
            const box = new THREE.Box3();
            roomGroup.children.forEach(g => box.expandByObject(g));
            if (box.isEmpty()) { resetCamera3D(); return; }
            const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
            flyCameraTo(c, Math.max(s.x, s.y, s.z) * 0.62, new THREE.Vector3(0.7, 0.65, 0.9));
        }

        function animate3D() {
            requestAnimationFrame(animate3D);
            stepCamAnim(performance.now());
            if (controls) controls.update();
            updateBillboards();
            for (const s of fanSpinners) { if (s.obj.parent) s.obj.rotation[s.axis] += s.speed; } // kipas menyala: baling-baling berputar
            if (renderer && scene && camera && state.viewMode !== '2d') {
                renderer.render(scene, camera);
            }
            updateRadial3D();
        }

        // -------------------- UI & STATE CONTROLLERS --------------------
        function setViewMode(mode) {
            state.viewMode = mode;
            const pane2d = document.getElementById('pane-2d');
            const pane3d = document.getElementById('pane-3d');

            ['2d', 'split', '3d'].forEach(m => {
                const btn = document.getElementById('btn-mode-' + m);
                if (m === mode) {
                    btn.className = 'px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all bg-indigo-600 text-white shadow';
                } else {
                    btn.className = 'px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all text-slate-400 hover:text-white';
                }
            });

            if (mode === '2d') {
                pane2d.classList.remove('hidden');
                pane3d.classList.add('hidden');
            } else if (mode === '3d') {
                pane2d.classList.add('hidden');
                pane3d.classList.remove('hidden');
            } else {
                pane2d.classList.remove('hidden');
                pane3d.classList.remove('hidden');
            }

            updateRadialPopupPosition();
            setTimeout(() => {
                resizeCanvas2D();
                resize3D();
            }, 30);
        }

        function setTool(tool, keepOpeningAsset = false) {
            state.activeTool = tool;
            closeSidebarOnMobile(); // di ponsel, tutup katalog setelah memilih alat
            state.chainPts = null;
            state.shapePts = null;
            if (!keepOpeningAsset) { state.pendingOpeningAsset = null; state.pendingOpeningStyle = null; }
            state.drawingWallStart = null;
            document.getElementById('wall-drawing-badge').classList.add('hidden');

            const hints = {
                select: 'Klik objek atau titik sudut dinding untuk menggeser. Scroll untuk zoom.',
                wall: 'Pilih bentuk di bawah: Lurus, Lengkung, Lingkaran, atau Persegi bulat. Lalu klik titik pada grid.',
                door: 'Klik pada garis dinding mana saja untuk memasang pintu otomatis.',
                window: 'Klik pada garis dinding mana saja untuk memasang jendela kaca.'
            };
            document.getElementById('tool-hint').textContent = hints[tool];

            ['select', 'wall', 'door', 'window'].forEach(t => {
                const btn = document.getElementById('tool-' + t);
                if (t === tool) {
                    btn.className = 'tool-btn flex flex-col items-center justify-center p-2.5 rounded-xl border border-indigo-500 bg-indigo-500/15 text-indigo-300 transition';
                } else {
                    btn.className = 'tool-btn flex flex-col items-center justify-center p-2.5 rounded-xl border border-slate-800 bg-slate-800/60 hover:bg-slate-800 text-slate-300 transition';
                }
            });
            syncShapeUI();
            render2D();
        }

        // Penempatan lampu plafon: bila satu ruangan terpilih, lampu disebar rata dalam ruangan itu (grid), lalu bisa digeser satu per satu
        function addLampGrid(type, spec, room, elev) {
            const xs = room.pts.map(p => p.x), ys = room.pts.map(p => p.y);
            const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
            const spacing = type === 'lamp_downlight' ? 1.6 : 2.0;
            const nx = Math.max(1, Math.round((x1 - x0) / spacing)), ny = Math.max(1, Math.round((y1 - y0) / spacing));
            const spots = [];
            for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
                const px = x0 + ((i + 0.5) * (x1 - x0)) / nx, py = y0 + ((j + 0.5) * (y1 - y0)) / ny;
                if (pointInPolygon(px, py, room.pts)) spots.push([Math.round(px * 20) / 20, Math.round(py * 20) / 20]);
            }
            if (!spots.length) spots.push([Math.round(room.cx * 20) / 20, Math.round(room.cy * 20) / 20]);
            pushHistory();
            const capped = spots.slice(0, 24);
            capped.forEach(([px, py]) => {
                state.furniture.push({
                    id: uid(), type, name: spec.name, x: px, y: py,
                    width: spec.width, depth: spec.depth, height: spec.height, elevation: elev,
                    mirror: false, rotation: 0, color: spec.color, svgAssetId: null
                });
            });
            render2D(); sync3DScene();
            showToast(`${capped.length} ${spec.name} dipasang merata di ruangan. Geser satu per satu untuk menyesuaikan.`);
        }

        function addFurniture(type) {
            const spec = FURNITURE_CATALOG[type];
            if (!spec) return;
            pushHistory();
            // Letakkan di tengah ruangan terpilih (atau ruangan pertama / tengah layar), agar langsung terlihat di 2D & 3D
            const room = selectedRoom() || getRooms()[0];
            let px = 0, py = 0;
            if (room) { px = room.cx; py = room.cy; }
            else { const c = screenToWorld(canvas2d.width / 2, canvas2d.height / 2); px = c.x; py = c.y; }
            const n = state.furniture.length;
            px += ((n % 5) - 2) * 0.3;
            py += ((Math.floor(n / 5) % 3) - 1) * 0.3;
            const isRoof = type.startsWith('roof_') && type !== 'roof_canopy'; // kanopi berdiri di tanah, tidak menutupi seluruh denah
            let rw = spec.width, rd = spec.depth, elev = spec.elevation || 0, rh = spec.height;
            if (type.startsWith('skyl_')) elev = state.wallHeight; // kaca atap duduk di ketinggian atap
            if (CEILING_MOUNTED_TYPES.includes(type)) { // lampu plafon: otomatis menempel di plafon lantai ini
                elev = Math.max(0, Math.round((state.wallHeight - spec.height) * 100) / 100);
                const lampRoom = selectedRoom();
                if (lampRoom && (type === 'lamp_downlight' || type === 'lamp_panel' || type === 'lamp_round' || type === 'lamp_tube')) {
                    addLampGrid(type, spec, lampRoom, elev);
                    return;
                }
            }
            if (type.startsWith('stairs_')) rh = Math.round((state.wallHeight + SLAB_THICKNESS) * 100) / 100; // naik satu lantai penuh
            if (isRoof) {
                // Atap: otomatis menutupi denah lantai ini (kotak pembatas dinding + tritisan) dan duduk di atas dinding
                if (state.walls.length) {
                    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
                    state.walls.forEach(w => { x0 = Math.min(x0, w.x1, w.x2); x1 = Math.max(x1, w.x1, w.x2); y0 = Math.min(y0, w.y1, w.y2); y1 = Math.max(y1, w.y1, w.y2); });
                    px = (x0 + x1) / 2; py = (y0 + y1) / 2;
                    rw = Math.max(2, Math.round((x1 - x0 + 0.8) * 10) / 10);
                    if (type !== 'roof_gableend') rd = Math.max(2, Math.round((y1 - y0 + 0.8) * 10) / 10);
                    else py = y0; // dinding pelana di sisi atas denah
                }
                elev = state.wallHeight;
            }
            const newItem = {
                id: uid(),
                type,
                name: spec.name,
                x: Math.round(px * 10) / 10,
                y: Math.round(py * 10) / 10,
                width: rw,
                depth: rd,
                height: rh,
                elevation: elev,
                mirror: false,
                rotation: 0,
                color: spec.color,
                svgAssetId: spec.svgAssetId || null
            };
            if (isWallMounted(newItem)) {
                // Benda dinding: jika ada dinding terpilih, taruh di tengahnya (sisi yang menghadap pusat bangunan)
                const sw = selectedWallObj();
                if (sw) {
                    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
                    state.walls.forEach(w => { x0 = Math.min(x0, w.x1, w.x2); x1 = Math.max(x1, w.x1, w.x2); y0 = Math.min(y0, w.y1, w.y2); y1 = Math.max(y1, w.y1, w.y2); });
                    const mx = (sw.x1 + sw.x2) / 2, my = (sw.y1 + sw.y2) / 2, L = wallLength(sw) || 1;
                    let nx = -(sw.y2 - sw.y1) / L, ny = (sw.x2 - sw.x1) / L;
                    if ((((x0 + x1) / 2 - mx) * nx + ((y0 + y1) / 2 - my) * ny) < 0) { nx = -nx; ny = -ny; }
                    newItem.x = mx + nx * 0.2; newItem.y = my + ny * 0.2;
                }
                mountToWall(newItem, sw || undefined);
            }
            state.furniture.push(newItem);
            setTool('select');
            selectItem('furniture', newItem.id);
            sync3DScene();
            render2D();
            showToast(`${spec.name} ditambahkan ke ruangan`);
        }

        // -------------------- BAR PROPERTI RUANGAN --------------------
        const ROOM_TYPES = {
            room: 'Ruangan', living: 'Ruang Tamu', bedroom: 'Kamar Tidur', kitchen: 'Dapur',
            dining: 'Ruang Makan', bathroom: 'Kamar Mandi', office: 'Ruang Kerja', hallway: 'Lorong', balcony: 'Balkon'
        };
        const ROOM_DEFAULT_FLOOR = { kitchen: 'tile', bathroom: 'tile', balcony: 'concrete', hallway: 'tile' };

        // Menu ruangan melayang: hanya tampil saat satu ruangan dipilih (jenis, tinggi dinding, ketebalan,
        // tinggi lantai, sembunyikan plafon/lantai). Tinggi lantai & sembunyikan berlaku per ruangan.
        function syncSettingsUI() {
            const room = selectedRoom();
            const popup = document.getElementById('room-popup');
            if (popup) popup.classList.toggle('hidden', !room);
            const set = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; };
            set('set-wall-height', Math.round(state.wallHeight * 100));
            const rw = room ? wallsOfRoom(room) : [];
            set('set-wall-thick', Math.round((rw.length ? wallThick(rw[0]) : state.wallThickness) * 100));
            set('set-floor-h', room ? Math.round(roomFloorHeight(room) * 100) : 0);
            const hc = document.getElementById('set-hide-ceil'); if (hc) hc.checked = room ? roomHideCeiling(room) : false;
            const hf = document.getElementById('set-hide-floor'); if (hf) hf.checked = room ? roomHideFloor(room) : false;
            const sel = document.getElementById('set-room-type');
            if (sel) sel.value = room ? roomType(room) : 'room';
            const hint = document.getElementById('floor-scope-hint');
            if (hint) hint.textContent = room ? '(ruangan terpilih)' : '(semua ruangan)';
        }

        function setWallHeightCm(v) {
            const cm = Math.max(200, Math.min(500, parseFloat(v) || 280));
            if (Math.abs(cm / 100 - state.wallHeight) < 1e-6) { syncSettingsUI(); return; }
            pushHistory();
            state.wallHeight = cm / 100;
            syncSettingsUI(); render2D(); sync3DScene();
        }

        // Dinding yang membentuk keliling sebuah ruangan (dinding yang melewati titik tengah tiap sisi poligon)
        function wallsOfRoom(room) {
            const found = new Set();
            const distToSeg = (px, py, w) => {
                const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy;
                if (L2 < 1e-9) return Math.hypot(px - w.x1, py - w.y1);
                const t = Math.max(0, Math.min(1, ((px - w.x1) * dx + (py - w.y1) * dy) / L2));
                return Math.hypot(px - (w.x1 + t * dx), py - (w.y1 + t * dy));
            };
            for (let i = 0; i < room.pts.length; i++) {
                const p = room.pts[i], q = room.pts[(i + 1) % room.pts.length];
                const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
                state.walls.forEach(w => { if (distToSeg(mx, my, w) < WALL_TOL) found.add(w); });
            }
            return [...found];
        }

        // Ketebalan berlaku untuk semua dinding yang mengelilingi ruangan terpilih
        // (tanpa ruangan terpilih: mengubah ketebalan bawaan lantai ini)
        function setWallThicknessCm(v) {
            const cm = Math.max(5, Math.min(60, parseFloat(v) || 18));
            const room = selectedRoom();
            const targets = room ? wallsOfRoom(room) : [];
            const cur = targets.length ? wallThick(targets[0]) : state.wallThickness;
            if (Math.abs(cm / 100 - cur) < 1e-6) { syncSettingsUI(); return; }
            pushHistory();
            if (targets.length) targets.forEach(w => { w.thickness = cm / 100; });
            else state.wallThickness = cm / 100;
            syncSettingsUI(); render2D(); sync3DScene();
        }

        // Tinggi lantai NAIK ke atas (lantai ruangan terangkat); tinggi & posisi dinding tidak berubah
        function setFlooringHeightCm(v) {
            const room = selectedRoom();
            if (!room) return;
            const cm = Math.max(0, Math.min(120, parseFloat(v) || 0));
            if (Math.abs(cm / 100 - roomFloorHeight(room)) < 1e-6) { syncSettingsUI(); return; }
            pushHistory();
            getOrCreateRoomMeta(room).floorHeight = cm / 100;
            syncSettingsUI(); sync3DScene();
        }

        function setHideCeiling(on) {
            const room = selectedRoom();
            if (!room) return;
            pushHistory();
            getOrCreateRoomMeta(room).hideCeiling = !!on;
            sync3DScene();
        }
        function setHideFloor(on) {
            const room = selectedRoom();
            if (!room) return;
            pushHistory();
            getOrCreateRoomMeta(room).hideFloor = !!on;
            sync3DScene();
        }

        // ----- Menu lantai (bangun ke lantai berikutnya, maks. 6) -----
        let levelRenaming = -1;
        let levelDeleteArmed = -1;

        function toggleLevelMenu(force) {
            const menu = document.getElementById('level-menu');
            const open = force !== undefined ? force : menu.classList.contains('hidden');
            menu.classList.toggle('hidden', !open);
            document.getElementById('level-caret').style.transform = open ? 'rotate(180deg)' : '';
            if (open) renderLevelMenu();
            else { levelRenaming = -1; levelDeleteArmed = -1; }
        }

        function renderLevelMenu() {
            const label = document.getElementById('level-label');
            if (label) label.textContent = activeLevelObj().name;
            const list = document.getElementById('level-list');
            if (!list) return;
            list.replaceChildren();
            const mkBtn = (cls, title, text, fn) => {
                const b = document.createElement('button');
                b.type = 'button'; b.className = cls; b.title = title; b.textContent = text;
                b.onclick = e => { e.stopPropagation(); fn(); };
                return b;
            };
            // Tampilkan dari lantai tertinggi di atas (seperti gedung)
            for (let i = state.levels.length - 1; i >= 0; i--) {
                const lv = state.levels[i];
                const row = document.createElement('div');
                row.className = 'flex items-center gap-1 px-1.5 py-1 rounded-xl ' + (i === state.activeLevel ? 'bg-slate-800' : 'hover:bg-slate-800/60');
                if (levelRenaming === i) {
                    const inp = document.createElement('input');
                    inp.type = 'text'; inp.maxLength = 24; inp.value = lv.name;
                    inp.className = 'flex-1 min-w-0 bg-slate-950 border border-cyan-500/60 rounded-lg px-2 py-1 text-xs text-white focus:outline-none';
                    const commit = () => { renameLevel(i, inp.value); };
                    inp.onkeydown = e => { if (e.key === 'Enter') commit(); else if (e.key === 'Escape') { levelRenaming = -1; renderLevelMenu(); } };
                    inp.onblur = commit;
                    row.appendChild(inp);
                    list.appendChild(row);
                    setTimeout(() => { inp.focus(); inp.select(); }, 0);
                    continue;
                }
                const name = document.createElement('button');
                name.type = 'button';
                name.className = 'flex-1 min-w-0 text-left px-2 py-1.5 text-xs truncate ' + (i === state.activeLevel ? 'font-bold text-white' : 'text-slate-300');
                name.textContent = lv.name;
                name.onclick = () => switchLevel(i);
                row.appendChild(name);
                row.appendChild(mkBtn('px-1.5 py-1 rounded-md text-[11px] text-slate-400 hover:text-white hover:bg-slate-700', 'Ganti nama', '✎', () => { levelRenaming = i; renderLevelMenu(); }));
                if (state.levels.length > 1) {
                    const armed = levelDeleteArmed === i;
                    row.appendChild(mkBtn(
                        'px-1.5 py-1 rounded-md text-[11px] ' + (armed ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-rose-300 hover:bg-slate-700'),
                        armed ? 'Klik lagi untuk menghapus lantai ini' : 'Hapus lantai',
                        armed ? 'Yakin?' : '🗑',
                        () => { if (armed) deleteLevel(i); else { levelDeleteArmed = i; renderLevelMenu(); } }
                    ));
                }
                list.appendChild(row);
            }
            const add = document.getElementById('level-add-btn');
            if (add) add.classList.toggle('opacity-40', state.levels.length >= MAX_LEVELS);
        }

        function switchLevel(i) {
            if (i < 0 || i >= state.levels.length) return;
            state.activeLevel = i;
            state.selectedItem = null;
            state.drawingWallStart = null;
            document.getElementById('wall-drawing-badge').classList.add('hidden');
            levelRenaming = -1; levelDeleteArmed = -1;
            toggleLevelMenu(false);
            renderLevelMenu();
            syncSettingsUI();
            setFloorTypeUI(state.floorType);
            updateInspectorUI();
            updateRadialPopupPosition();
            render2D();
            sync3DScene();
        }

        function addLevel() {
            if (state.levels.length >= MAX_LEVELS) { showToast(`Maksimal ${MAX_LEVELS} lantai`); return; }
            pushHistory();
            const lv = makeLevel(`Lantai ${state.levels.length + 1}`);
            lv.wallHeight = state.wallHeight;
            lv.wallThickness = state.wallThickness;
            state.levels.push(lv);
            switchLevel(state.levels.length - 1);
            showToast(`${lv.name} ditambahkan. Gambar dinding di atas bayangan lantai bawah.`);
        }

        function renameLevel(i, name) {
            levelRenaming = -1;
            const clean = String(name || '').trim().slice(0, 24);
            if (clean && clean !== state.levels[i].name) { pushHistory(); state.levels[i].name = clean; }
            renderLevelMenu();
        }

        function deleteLevel(i) {
            if (state.levels.length <= 1) return;
            pushHistory();
            state.levels.splice(i, 1);
            levelDeleteArmed = -1;
            state.activeLevel = Math.min(state.activeLevel > i ? state.activeLevel - 1 : state.activeLevel, state.levels.length - 1);
            switchLevel(state.activeLevel);
            showToast('Lantai dihapus');
        }

        document.addEventListener('click', e => {
            const menu = document.getElementById('level-menu');
            if (menu && !menu.classList.contains('hidden') && !e.target.closest('#level-btn') && !e.target.closest('#level-menu')) toggleLevelMenu(false);
        });

        // ----- Ruangan: pencocokan data (jenis, motif) ke ruangan terdeteksi -----
        function roomKey(room) { return `${room.cx.toFixed(2)},${room.cy.toFixed(2)}`; }

        function findRoomMeta(room) {
            let best = null, bd = 1.5;
            for (const m of state.roomMeta) {
                const d = Math.hypot(m.cx - room.cx, m.cy - room.cy);
                if (d < bd) { bd = d; best = m; }
            }
            return best;
        }
        function getOrCreateRoomMeta(room) {
            let m = findRoomMeta(room);
            if (!m) {
                m = { cx: room.cx, cy: room.cy, type: 'room', floorType: null, floorTex: null, floorHeight: 0, hideCeiling: false, hideFloor: false };
                state.roomMeta.push(m);
            }
            m.cx = room.cx; m.cy = room.cy;
            return m;
        }
        function roomType(room) { const m = findRoomMeta(room); return m ? m.type : 'room'; }
        function roomFloorTex(room) { const m = findRoomMeta(room); return (m && m.floorTex && CUSTOM_TEXTURES[m.floorTex]) ? m.floorTex : null; }
        function roomFloorHeight(room) { const m = findRoomMeta(room); return (m && m.floorHeight) || 0; }
        function roomHideCeiling(room) { const m = findRoomMeta(room); return !!(m && m.hideCeiling); }
        function roomHideFloor(room) { const m = findRoomMeta(room); return !!(m && m.hideFloor); }

        // Tinggi permukaan lantai (m, relatif dasar lantai ini) pada titik (x, y): ruangan terangkat -> furnitur ikut naik
        function floorHeightAt(x, y) {
            for (const r of getRooms()) {
                if (pointInPolygon(x, y, r.pts)) return roomFloorHeight(r);
            }
            return 0;
        }
        function roomFloorType(room) { const m = findRoomMeta(room); return (m && m.floorType) || state.floorType; }

        function resolveRoomById(id) {
            const [x, y] = String(id).split(',').map(Number);
            let best = null, bd = 1.5;
            for (const r of getRooms()) {
                const d = Math.hypot(r.cx - x, r.cy - y);
                if (d < bd) { bd = d; best = r; }
            }
            return best;
        }
        function selectedRoom() {
            return state.selectedItem?.category === 'room' ? resolveRoomById(state.selectedItem.id) : null;
        }

        function pointInPolygon(x, y, pts) {
            let inside = false;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                const a = pts[i], b = pts[j];
                if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
            }
            return inside;
        }

        function setSelectedRoomType(type) {
            const room = selectedRoom();
            if (!room || !ROOM_TYPES[type]) return;
            pushHistory();
            const m = getOrCreateRoomMeta(room);
            m.type = type;
            if (ROOM_DEFAULT_FLOOR[type]) m.floorType = ROOM_DEFAULT_FLOOR[type];
            setFloorTypeUI(roomFloorType(room));
            syncSettingsUI(); render2D(); sync3DScene();
            showToast(`Jenis ruangan: ${ROOM_TYPES[type]}`);
        }

        function setWallColor(hex, label, btnEl) {
            pushHistory();
            state.wallColor = hex;
            document.querySelectorAll('.wall-color-btn').forEach(btn => {
                btn.classList.remove('border-cyan-400');
                btn.classList.add('border-transparent');
            });
            if (btnEl) {
                btnEl.classList.remove('border-transparent');
                btnEl.classList.add('border-cyan-400');
            }
            sync3DScene();
            showToast(`Warna cat dinding: ${label}`);
        }

        function setFloorTypeUI(type) {
            FLOOR_TYPES.forEach(t => {
                const btn = document.getElementById('floor-' + t);
                if (!btn) return;
                if (t === type) {
                    btn.className = 'floor-btn py-1.5 px-2 rounded-lg text-[11px] font-medium bg-indigo-600 text-white border border-indigo-400';
                } else {
                    btn.className = 'floor-btn py-1.5 px-2 rounded-lg text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700';
                }
            });
        }

        function setFloorType(type) {
            pushHistory();
            const room = selectedRoom();
            if (room) {
                getOrCreateRoomMeta(room).floorType = type; // hanya ruangan terpilih
            } else {
                state.floorType = type; // semua ruangan
                state.roomMeta.forEach(m => { m.floorType = null; });
            }
            setFloorTypeUI(type);
            render2D();
            sync3DScene();
        }

        // -------------------- INSPECTOR & QUICK ACTIONS --------------------
        function selectItem(category, id) {
            state.selectedItem = { category, id };
            syncSettingsUI();
            const room = selectedRoom();
            setFloorTypeUI(room ? roomFloorType(room) : state.floorType);
            updateInspectorUI();
            updateRadialPopupPosition();
            sync3DScene();
        }

        function deselectAll() {
            state.selectedItem = null;
            syncSettingsUI();
            setFloorTypeUI(state.floorType);
            document.getElementById('inspector-panel').classList.add('hidden');
            updateRadialPopupPosition();
            sync3DScene();
            render2D();
        }

        function updateInspectorUI() {
            const panel = document.getElementById('inspector-panel');
            if (!state.selectedItem) {
                panel.classList.add('hidden');
                return;
            }
            if (state.selectedItem.category === 'room') { // ruangan diatur lewat bar properti di atas
                panel.classList.add('hidden');
                return;
            }
            panel.classList.remove('hidden');
            const furnGroup = document.getElementById('insp-furniture-group');
            const opGroup = document.getElementById('insp-opening-group');
            furnGroup.classList.add('hidden');
            opGroup.classList.add('hidden');
            document.getElementById('insp-wall-group').classList.add('hidden');

            if (state.selectedItem.category === 'furniture') {
                const item = state.furniture.find(f => f.id === state.selectedItem.id);
                if (!item) return;
                document.getElementById('insp-name').textContent = item.name;
                document.getElementById('insp-dim').textContent = `${item.width.toFixed(2)}m × ${item.depth.toFixed(2)}m × ${item.height.toFixed(2)}m`;
                document.getElementById('insp-furn-w').value = Math.round(item.width * 100);
                document.getElementById('insp-furn-d').value = Math.round(item.depth * 100);
                document.getElementById('insp-furn-h').value = Math.round(item.height * 100);
                const elevCm = Math.round((item.elevation || 0) * 100);
                document.getElementById('insp-lev-val').textContent = `${elevCm} cm`;
                const levSlider = document.getElementById('insp-lev-slider');
                levSlider.max = (isRoofItem(item) || isCeilingMounted(item)) ? 1500 : 200; // atap duduk di atas dinding -> butuh rentang tinggi lebih besar
                levSlider.value = elevCm;
                document.getElementById('insp-furn-color').value = item.color || '#475569';
                const powerWrap = document.getElementById('insp-power-wrap');
                if (powerWrap) {
                    powerWrap.classList.toggle('hidden', !isPowered(item));
                    const on = item.on !== false, isLamp = item.type.startsWith('lamp_');
                    const pb = document.getElementById('insp-power-btn');
                    pb.className = 'w-full py-2 rounded-xl border font-semibold flex items-center justify-center gap-2 transition ' +
                        (on ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/30' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700');
                    pb.textContent = (on ? '● NYALA' : '○ MATI') + ' — ketuk untuk ' + (on ? 'mematikan' : 'menyalakan');
                    document.getElementById('insp-all-lamps').classList.toggle('hidden', !isLamp);
                }
                document.getElementById('insp-rot-val').textContent = `${item.rotation}°`;
                document.getElementById('insp-rot-slider').value = item.rotation;
                furnGroup.classList.remove('hidden');
            } else if (state.selectedItem.category === 'opening') {
                const op = state.openings.find(o => o.id === state.selectedItem.id);
                if (!op) return;
                const isDoor = op.type === 'door';
                document.getElementById('insp-name').textContent = isDoor ? 'Pintu' : 'Jendela Kaca';
                document.getElementById('insp-dim').textContent = `Lebar ${(op.width || 0.9).toFixed(2)}m • Tinggi ${(op.height || (isDoor ? 2.15 : 1.25)).toFixed(2)}m`;
                document.getElementById('insp-op-w').value = Math.round((op.width || 0.9) * 100);
                document.getElementById('insp-op-h').value = Math.round((op.height || (isDoor ? 2.15 : 1.25)) * 100);
                const posPct = Math.round((op.t ?? 0.5) * 100);
                document.getElementById('insp-op-pos').value = posPct;
                document.getElementById('insp-op-pos-val').textContent = `${posPct}%`;
                const sillWrap = document.getElementById('insp-op-sill-wrap');
                if (isDoor) {
                    sillWrap.classList.add('hidden');
                } else {
                    sillWrap.classList.remove('hidden');
                    const sillCm = Math.round((op.sillHeight ?? 0.95) * 100);
                    document.getElementById('insp-op-sill').value = sillCm;
                    document.getElementById('insp-op-sill-val').textContent = `${sillCm} cm`;
                }
                document.getElementById('insp-op-door-flips').classList.toggle('hidden', !isDoor); // balik ayunan/engsel hanya untuk pintu
                const styleSel = document.getElementById('insp-op-style');
                styleSel.replaceChildren();
                Object.entries(OPENING_STYLES[op.type]).forEach(([key, label]) => {
                    const o = document.createElement('option');
                    o.value = key; o.textContent = label; o.className = 'bg-slate-800';
                    styleSel.appendChild(o);
                });
                styleSel.value = op.style || 'single';
                // Pilihan gaya SVG hanya muncul jika ada aset SVG yang cocok (pintu/jendela)
                const svgSel = document.getElementById('insp-op-svg');
                const matching = Object.entries(CUSTOM_SVG_ASSETS).filter(([, a]) => svgKindOpeningType(a.kind) === op.type);
                document.getElementById('insp-op-svg-wrap').classList.toggle('hidden', matching.length === 0);
                svgSel.replaceChildren();
                const optDefault = document.createElement('option');
                optDefault.value = ''; optDefault.textContent = 'Bawaan'; optDefault.className = 'bg-slate-800';
                svgSel.appendChild(optDefault);
                matching.forEach(([key, a]) => {
                    const o = document.createElement('option');
                    o.value = key; o.textContent = a.name; o.className = 'bg-slate-800';
                    svgSel.appendChild(o);
                });
                svgSel.value = op.svgAssetId || '';
                document.getElementById('insp-op-frame-color').value = op.frameColor || (isDoor ? '#475569' : '#e2e8f0');
                document.getElementById('insp-op-fill-color').value = op.fillColor || (isDoor ? '#92400e' : '#7dd3fc');
                opGroup.classList.remove('hidden');
            } else if (state.selectedItem.category === 'wall') {
                const wall = state.walls.find(w => w.id === state.selectedItem.id);
                if (!wall) return;
                const len = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
                document.getElementById('insp-name').textContent = 'Segmen Dinding';
                document.getElementById('insp-dim').textContent = `Panjang ${len.toFixed(2)}m • Tinggi ${wallHeightOf(wall).toFixed(2)}m`;
                const lenInput = document.getElementById('insp-wall-len');
                if (document.activeElement !== lenInput) lenInput.value = Math.round(len * 100);
                const hInput = document.getElementById('insp-wall-height');
                if (hInput && document.activeElement !== hInput) hInput.value = Math.round(wallHeightOf(wall) * 100);
                const thInput = document.getElementById('insp-wall-thick');
                if (document.activeElement !== thInput) thInput.value = Math.round(wallThick(wall) * 100);
                document.getElementById('insp-wall-color').value = wall.color || state.wallColor;
                document.getElementById('insp-wall-hidden').checked = !!wall.hidden;
                document.getElementById('insp-wall-group').classList.remove('hidden');
            }
        }

        function selectedWallObj() {
            return state.selectedItem?.category === 'wall' ? state.walls.find(w => w.id === state.selectedItem.id) : null;
        }

        function updateSelectedWallThickness() {
            const wall = selectedWallObj();
            if (!wall) return;
            const cm = Math.max(5, Math.min(60, parseFloat(document.getElementById('insp-wall-thick').value) || wallThick(wall) * 100));
            if (Math.abs(cm / 100 - wallThick(wall)) < 1e-6) return;
            pushHistory();
            wall.thickness = cm / 100;
            updateInspectorUI(); render2D(); sync3DScene();
        }

        // Tinggi dinding terpilih (cm). Dinding lengkung ikut berubah seluruh potongannya. Sama dengan tinggi lantai = kembali ke bawaan.
        function updateSelectedWallHeight() {
            const wall = selectedWallObj();
            if (!wall) return;
            const cm = Math.max(20, Math.min(1000, parseFloat(document.getElementById('insp-wall-height').value) || wallHeightOf(wall) * 100));
            const m = cm / 100;
            if (Math.abs(m - wallHeightOf(wall)) < 1e-6) return;
            pushHistory();
            const targets = wall.grp ? state.walls.filter(w => w.grp === wall.grp) : [wall];
            targets.forEach(w => { w.height = Math.abs(m - state.wallHeight) < 1e-6 ? undefined : m; });
            updateInspectorUI(); render2D(); sync3DScene();
        }

        function setSelectedWallColor(hex) {
            const wall = selectedWallObj();
            if (!wall || !/^#[0-9a-fA-F]{6}$/.test(hex)) return;
            pushHistory();
            wall.color = hex;
            render2D(); sync3DScene();
        }

        // Ganti warna cat dinding terpilih berurutan (dipakai tombol ikon kuas di menu radial)
        function cycleSelectedWallColor() {
            const wall = selectedWallObj();
            if (!wall) return;
            const palette = ['#f8fafc', '#cbd5e1', '#a3b899', '#334155', '#e9d5b8', '#bfdbfe', '#fecaca'];
            const cur = (wall.color || state.wallColor).toLowerCase();
            const next = palette[(Math.max(0, palette.indexOf(cur)) + 1) % palette.length];
            setSelectedWallColor(next);
            updateInspectorUI();
        }

        function toggleSelectedWallHidden() {
            const wall = selectedWallObj();
            if (!wall) return;
            pushHistory();
            wall.hidden = !wall.hidden;
            updateInspectorUI(); render2D(); sync3DScene();
            showToast(wall.hidden ? 'Dinding disembunyikan di 3D' : 'Dinding ditampilkan kembali');
        }

        // "Tambah sudut": bagi dinding terpilih menjadi dua di titik tempat Anda mengklik dinding (atau di tengah);
        // titik sudut baru bisa langsung diseret untuk membentuk dinding. Pintu/jendela dibagi sesuai posisinya.
        function splitSelectedWall() {
            const wall = selectedWallObj();
            const len = wall ? wallLength(wall) : 0;
            if (!wall || len < 0.6) { showToast('Dinding terlalu pendek untuk ditambah sudut'); return; }
            let t = 0.5;
            if (state.lastClickWorld) {
                const pr = projectPointOnWall(state.lastClickWorld.x, state.lastClickWorld.y, wall);
                if (pr.dist < 1.0) t = pr.t;
            }
            const tmin = Math.min(0.5, 0.25 / len);
            t = Math.max(tmin, Math.min(1 - tmin, t));
            pushHistory();
            const mx = Math.round((wall.x1 + (wall.x2 - wall.x1) * t) * 20) / 20;
            const my = Math.round((wall.y1 + (wall.y2 - wall.y1) * t) * 20) / 20;
            const second = { ...wall, id: uid(), x1: mx, y1: my };
            const oldEndX = wall.x2, oldEndY = wall.y2;
            wall.x2 = mx; wall.y2 = my;
            second.x2 = oldEndX; second.y2 = oldEndY;
            state.walls.push(second);
            state.openings.forEach(o => {
                if (o.wallId !== wall.id) return;
                if (o.t <= t) { o.t = o.t / t; }
                else { o.wallId = second.id; o.t = (o.t - t) / (1 - t); }
            });
            state.openings.forEach(o => { if (o.wallId === wall.id || o.wallId === second.id) o.t = clampOpeningT(o, o.t); });
            updateInspectorUI(); updateRadialPopupPosition(); render2D(); sync3DScene();
            showToast('Sudut ditambahkan. Seret titik sudutnya untuk membentuk dinding.');
        }

        // ----- Aksi untuk seluruh dinding sebuah ruangan -----
        function paintSelectedRoomWalls() {
            const room = selectedRoom();
            if (!room) return;
            const walls = wallsOfRoom(room);
            if (!walls.length) return;
            const palette = ['#f8fafc', '#cbd5e1', '#a3b899', '#334155', '#e9d5b8', '#bfdbfe', '#fecaca'];
            const cur = (walls[0].color || state.wallColor).toLowerCase();
            const next = palette[(Math.max(0, palette.indexOf(cur)) + 1) % palette.length];
            pushHistory();
            walls.forEach(w => { w.color = next; });
            render2D(); sync3DScene();
            showToast('Warna cat semua dinding ruangan diganti');
        }

        function toggleSelectedRoomWalls() {
            const room = selectedRoom();
            if (!room) return;
            const walls = wallsOfRoom(room);
            if (!walls.length) return;
            pushHistory();
            const hide = !walls.every(w => w.hidden);
            walls.forEach(w => { w.hidden = hide; });
            render2D(); sync3DScene();
            showToast(hide ? 'Semua dinding ruangan disembunyikan di 3D' : 'Dinding ruangan ditampilkan kembali');
        }

        // Ubah panjang dinding terpilih (titik awal tetap, ujung digeser searah dinding)
        function updateSelectedWallLength() {
            if (state.selectedItem?.category !== 'wall') return;
            const wall = state.walls.find(w => w.id === state.selectedItem.id);
            if (!wall) return;
            const oldLen = wallLength(wall);
            const newLen = Math.max(0.25, Math.min(30, (parseFloat(document.getElementById('insp-wall-len').value) || oldLen * 100) / 100));
            if (oldLen < 1e-6 || Math.abs(newLen - oldLen) < 1e-6) { updateInspectorUI(); return; }
            pushHistory();
            const k = newLen / oldLen;
            wall.x2 = Math.round((wall.x1 + (wall.x2 - wall.x1) * k) * 1000) / 1000;
            wall.y2 = Math.round((wall.y1 + (wall.y2 - wall.y1) * k) * 1000) / 1000;
            reclampOpeningsOnWall(wall.id);
            updateInspectorUI();
            updateRadialPopupPosition();
            render2D();
            sync3DScene();
        }

        function updateSelectedFurnitureDims() {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            pushHistory();
            const wCm = Math.max(5, Math.min(3000, parseFloat(document.getElementById('insp-furn-w').value) || 100));
            const dCm = Math.max(1, Math.min(3000, parseFloat(document.getElementById('insp-furn-d').value) || 100));
            const hCm = Math.max(2, Math.min(800, parseFloat(document.getElementById('insp-furn-h').value) || 50));
            item.width = wCm / 100;
            item.depth = dCm / 100;
            item.height = hCm / 100;
            updateInspectorUI();
            render2D();
            sync3DScene();
        }

        function updateSelectedLevitation(cmVal) {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            const elevCm = Math.max(0, Math.min((isRoofItem(item) || isCeilingMounted(item)) ? 1500 : 200, parseFloat(cmVal) || 0));
            item.elevation = elevCm / 100;
            document.getElementById('insp-lev-val').textContent = `${Math.round(elevCm)} cm`;
            sync3DScene();
        }

        function setSelectedFurnitureColor(hex) {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            pushHistory();
            item.color = hex;
            updateInspectorUI();
            render2D();
            sync3DScene();
        }

        function updateSelectedRotation(deg) {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            item.rotation = ((parseInt(deg, 10) % 360) + 360) % 360;
            document.getElementById('insp-rot-val').textContent = `${item.rotation}°`;
            document.getElementById('insp-rot-slider').value = item.rotation;
            render2D();
            sync3DScene();
        }

        function rotateSelectedBy(delta) {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            pushHistory();
            updateSelectedRotation(item.rotation + delta);
        }

        // Cermin kiri-kanan (mirror) objek terpilih: atap asimetris/L, aset ilustrasi, dll.
        function mirrorSelectedFurniture() {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            pushHistory();
            item.mirror = !item.mirror;
            render2D();
            sync3DScene();
            showToast(item.mirror ? 'Objek dicerminkan' : 'Cermin dibatalkan');
        }

        function flipSelectedFurniture() {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            pushHistory();
            item.rotation = (item.rotation + 180) % 360;
            updateInspectorUI();
            render2D();
            sync3DScene();
        }

        function duplicateSelectedFurniture() {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            pushHistory();
            const copy = {
                ...item,
                id: uid(),
                x: Math.round((item.x + 0.4) * 20) / 20,
                y: Math.round((item.y + 0.4) * 20) / 20
            };
            state.furniture.push(copy);
            selectItem('furniture', copy.id);
            render2D();
            sync3DScene();
            showToast(`${item.name} diduplikasi`);
        }

        function cycleSelectedFurnitureColor() {
            if (state.selectedItem?.category !== 'furniture') return;
            const item = state.furniture.find(f => f.id === state.selectedItem.id);
            if (!item) return;
            const palette = ['#475569', '#b45309', '#0284c7', '#15803d', '#7c3aed', '#e2e8f0'];
            const idx = palette.indexOf(item.color);
            setSelectedFurnitureColor(palette[(idx + 1) % palette.length]);
        }

        function updateSelectedOpeningProps() {
            if (state.selectedItem?.category !== 'opening') return;
            const op = state.openings.find(o => o.id === state.selectedItem.id);
            if (!op) return;
            const wCm = Math.max(40, Math.min(360, parseFloat(document.getElementById('insp-op-w').value) || 90));
            const hCm = Math.max(40, Math.min(260, parseFloat(document.getElementById('insp-op-h').value) || 215));
            const newT = checkOpeningResize(op, wCm / 100);
            if (newT === null) {
                updateInspectorUI();
                return;
            }
            pushHistory();
            op.width = wCm / 100;
            op.t = newT;
            op.height = hCm / 100;
            op.frameColor = document.getElementById('insp-op-frame-color').value;
            op.fillColor = document.getElementById('insp-op-fill-color').value;
            updateInspectorUI();
            render2D();
            sync3DScene();
        }

        function updateSelectedOpeningPos(pctVal) {
            if (state.selectedItem?.category !== 'opening') return;
            const op = state.openings.find(o => o.id === state.selectedItem.id);
            if (!op) return;
            const wanted = (parseFloat(pctVal) || 50) / 100;
            const t = clampOpeningT(op, wanted);
            if (!openingOverlaps(op, t)) op.t = t; // tolak jika menabrak bukaan lain
            const pct = op.t * 100;
            document.getElementById('insp-op-pos').value = Math.round(pct);
            document.getElementById('insp-op-pos-val').textContent = `${Math.round(pct)}%`;
            render2D();
            sync3DScene();
        }

        function updateSelectedOpeningSill(cmVal) {
            if (state.selectedItem?.category !== 'opening') return;
            const op = state.openings.find(o => o.id === state.selectedItem.id);
            if (!op || op.type !== 'window') return;
            const sillCm = Math.max(0, Math.min(180, parseFloat(cmVal) || 95));
            op.sillHeight = sillCm / 100;
            document.getElementById('insp-op-sill-val').textContent = `${Math.round(sillCm)} cm`;
            sync3DScene();
        }

        // Balik arah ayunan: ke dalam <-> ke luar ruangan
        function flipSelectedOpening() {
            if (state.selectedItem?.category !== 'opening') return;
            const op = state.openings.find(o => o.id === state.selectedItem.id);
            if (!op) return;
            pushHistory();
            op.flip = !op.flip;
            render2D();
            sync3DScene();
            showToast(op.flip ? 'Pintu mengayun ke sisi sebaliknya' : 'Arah ayunan dikembalikan');
        }

        // Balik engsel: kiri <-> kanan (pintu yang sama, arah ayunan tetap)
        function flipSelectedOpeningHinge() {
            if (state.selectedItem?.category !== 'opening') return;
            const op = state.openings.find(o => o.id === state.selectedItem.id);
            if (!op || op.type !== 'door') return;
            pushHistory();
            op.mirror = !op.mirror;
            render2D();
            sync3DScene();
            showToast(op.mirror ? 'Engsel pindah ke sisi kanan' : 'Engsel pindah ke sisi kiri');
        }

        function nudgeOpeningWidth(deltaCm) {
            if (state.selectedItem?.category !== 'opening') return;
            const op = state.openings.find(o => o.id === state.selectedItem.id);
            if (!op) return;
            const newW = Math.max(0.4, Math.min(3.6, Math.round(((op.width || 0.9) + deltaCm / 100) * 100) / 100));
            const newT = checkOpeningResize(op, newW);
            if (newT === null) return;
            pushHistory();
            op.width = newW;
            op.t = newT;
            updateInspectorUI();
            render2D();
            sync3DScene();
        }

        function duplicateSelectedOpening() {
            if (state.selectedItem?.category !== 'opening') return;
            const op = state.openings.find(o => o.id === state.selectedItem.id);
            if (!op) return;
            const copy = { ...op, id: uid() };
            const freeT = findFreeOpeningT(copy, op.t > 0.65 ? op.t - 0.2 : op.t + 0.2);
            if (freeT === null) { showToast('Tidak ada ruang kosong di dinding ini'); return; }
            pushHistory();
            copy.t = freeT;
            state.openings.push(copy);
            selectItem('opening', copy.id);
            render2D();
            sync3DScene();
            showToast('Bukaan diduplikasi');
        }

        function addOpeningToSelectedWall(type) {
            if (state.selectedItem?.category !== 'wall') return;
            const wall = state.walls.find(w => w.id === state.selectedItem.id);
            if (!wall) return;
            const isDoor = type === 'door';
            const newOp = {
                id: uid(),
                wallId: wall.id,
                type,
                t: 0.5,
                width: isDoor ? 0.9 : 1.2,
                height: isDoor ? 2.15 : 1.25,
                sillHeight: isDoor ? 0 : 0.95,
                frameColor: isDoor ? '#475569' : '#e2e8f0',
                fillColor: isDoor ? '#92400e' : '#7dd3fc',
                flip: false
            };
            const freeT = findFreeOpeningT(newOp, 0.5);
            if (freeT === null) { showToast('Dinding terlalu pendek atau sudah penuh'); return; }
            pushHistory();
            newOp.t = freeT;
            state.openings.push(newOp);
            selectItem('opening', newOp.id);
            render2D();
            sync3DScene();
            showToast(isDoor ? 'Pintu ditambahkan pada dinding' : 'Jendela ditambahkan pada dinding');
        }

        // Nyalakan / matikan benda terpilih (lampu, AC, kipas, TV). Lampu yang dinyalakan otomatis mengaktifkan mode malam agar cahayanya terlihat.
        function toggleItemPower() {
            const item = state.selectedItem && state.selectedItem.category === 'furniture' ? state.furniture.find(f => f.id === state.selectedItem.id) : null;
            if (!item || !isPowered(item)) return;
            pushHistory();
            item.on = item.on === false ? true : false;
            if (item.on && item.type.startsWith('lamp_') && !state.nightMode) {
                setNightMode(true);
                showToast('Lampu dinyalakan. Mode malam diaktifkan agar cahayanya terlihat.');
            } else {
                sync3DScene();
                showToast(`${item.name}: ${item.on ? 'nyala' : 'mati'}`);
            }
            render2D(); updateInspectorUI();
        }
        // Semua lampu di seluruh lantai sekaligus
        function setAllLamps(on) {
            let n = 0;
            pushHistory();
            state.levels.forEach(lv => lv.furniture.forEach(f => { if (String(f.type).startsWith('lamp_')) { f.on = on ? true : false; n++; } }));
            if (!n) { showToast('Belum ada lampu di denah'); return; }
            if (on && !state.nightMode) setNightMode(true); else sync3DScene();
            render2D(); updateInspectorUI();
            showToast(`${n} lampu ${on ? 'dinyalakan' : 'dimatikan'}`);
        }

        function deleteSelected() {
            if (!state.selectedItem || state.selectedItem.category === 'room') return;
            pushHistory();
            const { category, id } = state.selectedItem;
            if (category === 'furniture') {
                state.furniture = state.furniture.filter(f => f.id !== id);
            } else if (category === 'wall') {
                const target = state.walls.find(w => w.id === id);
                const gone = new Set(target && target.grp ? state.walls.filter(w => w.grp === target.grp).map(w => w.id) : [id]);
                state.walls = state.walls.filter(w => !gone.has(w.id));
                state.openings = state.openings.filter(o => !gone.has(o.wallId));
            } else if (category === 'opening') {
                state.openings = state.openings.filter(o => o.id !== id);
            }
            deselectAll();
            render2D();
            sync3DScene();
            showToast('Objek berhasil dihapus');
        }

        // -------------------- PRESET TEMPLATES --------------------
        function loadPreset(presetName) {
            pushHistory();
            deselectAll();
            state.drawingWallStart = null;
            // Template = proyek baru: satu lantai kosong (tinggi/ketebalan dinding dipertahankan)
            const keepH = state.wallHeight, keepT = state.wallThickness;
            state.levels = [makeLevel('Lantai 1')];
            state.activeLevel = 0;
            state.wallHeight = keepH;
            state.wallThickness = keepT;
            renderLevelMenu();
            syncSettingsUI();

            if (presetName === 'empty') {
                state.walls = [];
                state.openings = [];
                state.furniture = [];
                showToast('Denah dikosongkan. Pilih alat "Gambar Dinding" untuk mulai.');
            } else if (presetName === 'living') {
                const w1 = uid(), w2 = uid(), w3 = uid(), w4 = uid();
                state.walls = [
                    { id: w1, x1: -2.5, y1: -2.0, x2: 2.5, y2: -2.0 },
                    { id: w2, x1: 2.5, y1: -2.0, x2: 2.5, y2: 2.0 },
                    { id: w3, x1: 2.5, y1: 2.0, x2: -2.5, y2: 2.0 },
                    { id: w4, x1: -2.5, y1: 2.0, x2: -2.5, y2: -2.0 }
                ];
                state.openings = [
                    { id: uid(), wallId: w3, type: 'door', t: 0.25, width: 0.9, height: 2.15, sillHeight: 0, frameColor: '#475569', fillColor: '#92400e', flip: false },
                    { id: uid(), wallId: w1, type: 'window', t: 0.5, width: 1.6, height: 1.25, sillHeight: 0.95, frameColor: '#e2e8f0', fillColor: '#7dd3fc', flip: false }
                ];
                state.furniture = [
                    { id: uid(), type: 'rug',   name: 'Karpet Ruang',   x: 0.2,  y: 0.1,  ...FURNITURE_CATALOG.rug,   rotation: 0 },
                    { id: uid(), type: 'sofa',  name: 'Sofa Minimalis', x: 0.2,  y: -1.1, ...FURNITURE_CATALOG.sofa,  rotation: 0 },
                    { id: uid(), type: 'table', name: 'Meja Tamu',      x: 0.2,  y: 0.1,  ...FURNITURE_CATALOG.table, rotation: 0 },
                    { id: uid(), type: 'plant', name: 'Tanaman Hias',   x: 1.9,  y: -1.4, ...FURNITURE_CATALOG.plant, rotation: 0 },
                    { id: uid(), type: 'desk',  name: 'Meja & Kursi',   x: -1.5, y: 0.3,  ...FURNITURE_CATALOG.desk,  rotation: 90 }
                ];
                state.floorType = 'wood';
                setFloorTypeUI('wood');
                showToast('Template Ruang Tamu dimuat');
            } else if (presetName === 'bedroom') {
                const w1 = uid(), w2 = uid(), w3 = uid(), w4 = uid();
                state.walls = [
                    { id: w1, x1: -2.0, y1: -2.0, x2: 2.0, y2: -2.0 },
                    { id: w2, x1: 2.0, y1: -2.0, x2: 2.0, y2: 2.0 },
                    { id: w3, x1: 2.0, y1: 2.0, x2: -2.0, y2: 2.0 },
                    { id: w4, x1: -2.0, y1: 2.0, x2: -2.0, y2: -2.0 }
                ];
                state.openings = [
                    { id: uid(), wallId: w3, type: 'door', t: 0.75, width: 0.9, height: 2.15, sillHeight: 0, frameColor: '#475569', fillColor: '#92400e', flip: false },
                    { id: uid(), wallId: w2, type: 'window', t: 0.5, width: 1.2, height: 1.25, sillHeight: 0.95, frameColor: '#e2e8f0', fillColor: '#7dd3fc', flip: false }
                ];
                state.furniture = [
                    { id: uid(), type: 'bed',      name: 'Tempat Tidur',   x: -0.6, y: -0.8, ...FURNITURE_CATALOG.bed,      rotation: 0 },
                    { id: uid(), type: 'wardrobe', name: 'Lemari Pakaian', x: -1.5, y: 1.1,  ...FURNITURE_CATALOG.wardrobe, rotation: 90 },
                    { id: uid(), type: 'plant',    name: 'Tanaman Hias',   x: 1.4,  y: -1.4, ...FURNITURE_CATALOG.plant,    rotation: 0 }
                ];
                state.floorType = 'wood';
                setFloorTypeUI('wood');
                showToast('Template Kamar Tidur dimuat');
            } else if (presetName === 'studio') {
                const w1 = uid(), w2 = uid(), w3 = uid(), w4 = uid(), w5 = uid();
                state.walls = [
                    { id: w1, x1: -3.0, y1: -2.5, x2: 3.0, y2: -2.5 },
                    { id: w2, x1: 3.0, y1: -2.5, x2: 3.0, y2: 2.5 },
                    { id: w3, x1: 3.0, y1: 2.5, x2: -3.0, y2: 2.5 },
                    { id: w4, x1: -3.0, y1: 2.5, x2: -3.0, y2: -2.5 },
                    { id: w5, x1: 0.0, y1: -2.5, x2: 0.0, y2: 0.0 }
                ];
                state.openings = [
                    { id: uid(), wallId: w3, type: 'door', t: 0.2, width: 0.9, height: 2.15, sillHeight: 0, frameColor: '#475569', fillColor: '#92400e', flip: false },
                    { id: uid(), wallId: w1, type: 'window', t: 0.25, width: 1.4, height: 1.25, sillHeight: 0.95, frameColor: '#e2e8f0', fillColor: '#7dd3fc', flip: false },
                    { id: uid(), wallId: w1, type: 'window', t: 0.75, width: 1.4, height: 1.25, sillHeight: 0.95, frameColor: '#e2e8f0', fillColor: '#7dd3fc', flip: false }
                ];
                state.furniture = [
                    { id: uid(), type: 'bed',      name: 'Tempat Tidur',   x: -1.6, y: -1.3, ...FURNITURE_CATALOG.bed,      rotation: 0 },
                    { id: uid(), type: 'wardrobe', name: 'Lemari Pakaian', x: -2.5, y: 0.6,  ...FURNITURE_CATALOG.wardrobe, rotation: 90 },
                    { id: uid(), type: 'sofa',     name: 'Sofa Minimalis', x: 1.5,  y: -1.6, ...FURNITURE_CATALOG.sofa,     rotation: 0 },
                    { id: uid(), type: 'table',    name: 'Meja Tamu',      x: 1.5,  y: -0.5, ...FURNITURE_CATALOG.table,    rotation: 0 },
                    { id: uid(), type: 'desk',     name: 'Meja & Kursi',   x: 1.8,  y: 1.6,  ...FURNITURE_CATALOG.desk,     rotation: 180 },
                    { id: uid(), type: 'plant',    name: 'Tanaman Hias',   x: 2.5,  y: -2.0, ...FURNITURE_CATALOG.plant,    rotation: 0 }
                ];
                state.floorType = 'tile';
                setFloorTypeUI('tile');
                showToast('Template Apartemen Studio dimuat');
            }

            render2D();
            sync3DScene();
        }

        function exportJSON() {
            const payload = buildPayload();
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'ruangku-denah.json';
            a.click();
            URL.revokeObjectURL(url);
            showToast('Data denah 2D/3D berhasil diekspor ke JSON');
        }

        // Keyboard Shortcuts (Undo/Redo, ESC, Delete)
        window.addEventListener('keydown', e => {
            const isMod = e.ctrlKey || e.metaKey;
            if (isMod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
                return;
            }
            if ((isMod && e.key.toLowerCase() === 'y') || (isMod && e.key.toLowerCase() === 'z' && e.shiftKey)) {
                e.preventDefault();
                redo();
                return;
            }
            if (e.key === 'Escape') {
                if (state.shapePts) {
                    state.shapePts = null; updateShapeBadge(); render2D();
                } else if (state.drawingWallStart) {
                    finishWallChain(false);
                    render2D();
                } else {
                    deselectAll();
                }
            } else if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedItem && document.activeElement.tagName !== 'INPUT') {
                deleteSelected();
            }
        });

        window.addEventListener('resize', () => {
            resizeCanvas2D();
            resize3D();
        });

        window.onload = function () {
            renderConstructionPanel();
            syncShapeUI();
            init3D();
            let restored = false;
            try {
                const saved = localStorage.getItem(AUTOSAVE_KEY);
                if (saved) { applyPayload(JSON.parse(saved)); restored = true; }
            } catch (_e) { restored = false; }
            if (restored) showToast('Denah terakhir dipulihkan otomatis');
            else loadPreset('living');
            if (isMobileView() && state.viewMode === 'split') setViewMode('2d'); // ponsel: satu panel sekali tampil
            historyStack.past = [];
            historyStack.future = [];
            syncHistoryButtons();
            resizeCanvas2D();
            resize3D();
            animate3D();
        };
    