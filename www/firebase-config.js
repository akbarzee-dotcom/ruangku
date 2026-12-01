// ===================================================================================
//  Konfigurasi Firebase untuk RuangKu (login + simpan proyek ke akun)
//
//  Cara mengisi (lihat juga README.md):
//   1. Buka https://console.firebase.google.com  ->  pilih proyek Anda
//   2. Project settings (ikon roda gigi)  ->  "Your apps"  ->  tambahkan aplikasi Web (</>)
//   3. Salin nilai "firebaseConfig" ke bawah ini
//
//  Kunci ini BUKAN rahasia: memang dirancang berada di kode web. Yang menjaga data Anda
//  adalah "Firestore Rules" dan "Authorized domains" di Firebase (dijelaskan di README).
//
//  Dibiarkan kosong = fitur login disembunyikan dan RuangKu berjalan sebagai mode tamu.
// ===================================================================================
window.RUANGKU_FIREBASE = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};
