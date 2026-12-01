// Hanya aktif di dalam aplikasi Android (Capacitor)
(function () {
  function native() { var C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform()); }
  function plug(n) { var C = window.Capacitor; return (C.Plugins && C.Plugins[n]) || C.registerPlugin(n); }
  function toBase64(href) {
    return fetch(href).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (ok, no) {
        var fr = new FileReader();
        fr.onload = function () { ok(String(fr.result).split(',')[1]); };
        fr.onerror = no; fr.readAsDataURL(b);
      });
    });
  }
  var orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!native() || !this.hasAttribute('download')) return orig.call(this);
    var name = this.getAttribute('download') || 'ruangku.dat';
    toBase64(this.href).then(function (data) {
      return plug('Filesystem').writeFile({ path: name, data: data, directory: 'CACHE' });
    }).then(function (r) {
      return plug('Share').share({ title: name, url: r.uri, dialogTitle: 'Simpan atau bagikan berkas' });
    }).catch(function (e) {
      var m = (e && e.message) || String(e);
      if (/cancel|dismiss/i.test(m)) return;
      alert('Gagal menyimpan berkas: ' + m);
    });
  };
})();
