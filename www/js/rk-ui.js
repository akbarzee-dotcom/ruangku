/* RuangKu - komponen antarmuka bersama (gaya, jendela dialog). Dimuat lebih dulu dari rk-*.js lain. */
(function () {
    'use strict';
    const css = `
.rk-chip{padding:6px 12px;border-radius:8px;background:rgba(15,23,42,.9);border:1px solid #334155;color:#e2e8f0;font-size:12px;font-weight:500;cursor:pointer;backdrop-filter:blur(4px);box-shadow:0 2px 8px rgba(0,0,0,.3);white-space:nowrap}
.rk-chip:hover{background:#1e293b}
.rk-pop-wrap{position:relative;display:inline-block}
.rk-pop{position:absolute;bottom:calc(100% + 8px);right:0;width:250px;padding:12px;border-radius:14px;background:rgba(15,23,42,.97);border:1px solid #334155;box-shadow:0 12px 32px rgba(0,0,0,.5);z-index:40;color:#e2e8f0;font-size:12px}
.rk-pop.hidden{display:none}
.rk-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0}
.rk-row b{color:#22d3ee;font-weight:600}
.rk-pop select,.rk-modal select,.rk-modal input[type=text],.rk-modal input[type=number]{background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:4px 6px;font-size:12px}
.rk-sl input[type=range]{width:100%;accent-color:#22d3ee}
.rk-note{margin:8px 0 0;color:#94a3b8;font-size:10.5px;line-height:1.4}
.rk-back{position:fixed;inset:0;z-index:70;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:14px}
.rk-modal{width:100%;max-width:760px;max-height:92vh;display:flex;flex-direction:column;background:#0f172a;border:1px solid #334155;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.6);color:#e2e8f0;font-size:13px;overflow:hidden}
.rk-modal.wide{max-width:980px}
.rk-mh{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #1e293b}
.rk-mh h3{margin:0;font-size:15px;font-weight:700;color:#fff}
.rk-mh button{background:none;border:0;color:#94a3b8;font-size:20px;cursor:pointer;line-height:1}
.rk-mb{padding:14px 16px;overflow:auto;flex:1}
.rk-mf{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:10px 16px;border-top:1px solid #1e293b}
.rk-btn{padding:7px 14px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;font-size:12px;font-weight:600;cursor:pointer}
.rk-btn:hover{background:#273449}
.rk-btn.pri{background:#0891b2;border-color:#22d3ee;color:#fff}
.rk-btn.pri:hover{background:#0e7490}
.rk-btn.warn{background:rgba(244,63,94,.15);border-color:rgba(244,63,94,.5);color:#fda4af}
.rk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.rk-card{padding:12px;border-radius:12px;background:#111c33;border:1px solid #243049;cursor:pointer;text-align:left;color:#e2e8f0}
.rk-card:hover{border-color:#22d3ee;background:#14223d}
.rk-card h4{margin:6px 0 2px;font-size:13px;color:#fff}
.rk-card p{margin:0;color:#94a3b8;font-size:11px;line-height:1.4}
.rk-card svg{width:100%;height:84px;display:block;background:#0b1220;border-radius:8px}
table.rk-t{width:100%;border-collapse:collapse;font-size:12px}
table.rk-t th{position:sticky;top:0;background:#0f172a;text-align:left;color:#94a3b8;font-weight:600;padding:6px 8px;border-bottom:1px solid #243049}
table.rk-t td{padding:5px 8px;border-bottom:1px solid #1a2438;vertical-align:middle}
table.rk-t td.n{text-align:right;white-space:nowrap}
table.rk-t tr.grp td{background:#111c33;color:#22d3ee;font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:.04em}
table.rk-t tr.tot td{font-weight:700;color:#fff;background:#14223d}
table.rk-t input{width:104px;text-align:right}
.rk-warn{background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.35);color:#fde68a;border-radius:10px;padding:8px 10px;font-size:11.5px;line-height:1.45;margin-bottom:10px}
.rk-menu{position:absolute;top:calc(100% + 8px);right:0;min-width:240px;padding:6px;border-radius:12px;background:#0f172a;border:1px solid #334155;box-shadow:0 14px 34px rgba(0,0,0,.55);z-index:60}
.rk-menu.hidden{display:none}
.rk-menu button{display:block;width:100%;text-align:left;padding:8px 10px;border-radius:8px;border:0;background:none;color:#e2e8f0;font-size:12px;font-weight:500;cursor:pointer}
.rk-menu button:hover{background:#1e293b}
.rk-menu button small{display:block;color:#94a3b8;font-size:10.5px;font-weight:400}
.rk-bar{position:absolute;left:50%;transform:translateX(-50%);bottom:56px;z-index:30;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;padding:8px 12px;border-radius:14px;background:rgba(15,23,42,.96);border:1px solid #334155;color:#e2e8f0;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:94%}
.rk-bar input[type=range]{accent-color:#22d3ee}
.rk-hint{color:#fde68a}
@media (max-width:767px){#rk-tools-wrap{display:none!important}}
@media (max-width:640px){.rk-pop{right:-40px}.rk-grid{grid-template-columns:1fr 1fr}}`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // Jendela dialog: kembalikan { el, body, footer, close }
    function modal(title, opts) {
        opts = opts || {};
        const back = document.createElement('div'); back.className = 'rk-back';
        back.innerHTML = `<div class="rk-modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-label="${esc(title)}"><div class="rk-mh"><h3>${esc(title)}</h3><button type="button" aria-label="Tutup">×</button></div><div class="rk-mb"></div><div class="rk-mf"></div></div>`;
        const close = () => { back.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); };
        const onKey = e => { if (e.key === 'Escape') close(); };
        back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
        back.querySelector('.rk-mh button').onclick = close;
        document.addEventListener('keydown', onKey);
        document.body.appendChild(back);
        return { el: back, body: back.querySelector('.rk-mb'), footer: back.querySelector('.rk-mf'), close };
    }
    const btn = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rk-btn ' + (cls || ''); b.textContent = label; b.onclick = fn; return b; };
    const fmtRp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
    const fmtN = (n, d = 2) => (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString('id-ID', { maximumFractionDigits: d });
    window.RKUI = { modal, btn, esc, fmtRp, fmtN, chipCss() { /* gaya sudah disuntik */ } };
})();
