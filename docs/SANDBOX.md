# Sandbox

Kode mahasiswa dijalankan di peramban, tidak pernah di server. Halaman ini menjelaskan pagar di sekelilingnya, dan apa
yang tidak bisa dijaga oleh pagar itu.

## Susunannya

```text
Halaman aplikasi            CSP ketat, memegang sesi dan kasus uji lengkap
└── iframe sandbox          origin buram, CSP sendiri, tanpa jaringan
    ├── Worker kasus 1      kode mahasiswa + masukan kasus 1
    ├── Worker kasus 2      kode mahasiswa + masukan kasus 2
    └── ...                 paling banyak empat berjalan bersamaan
```

1. Aplikasi membuat iframe baru dari `/sandbox` dan mengirimkan kode, nama fungsi, dan masukan tiap kasus.
2. `sandbox/runner.js` membuat satu Web Worker untuk tiap kasus. Kode mahasiswa menjadi naskah Worker itu.
3. Worker memanggil fungsinya, menulis hasilnya menjadi teks baku, lalu mengirimkannya. Yang belum selesai dalam 2 detik
   dihentikan dari luar.
4. Aplikasi membandingkan teks itu dengan hasil yang diharapkan, lalu membuang iframenya.

Langkah keempat penting: **hasil yang diharapkan tidak pernah masuk ke sandbox.** Kode mahasiswa bisa merusak ruangnya
sendiri, mengganti `JSON.stringify`, atau mengirim pesan palsu, tetapi yang sampai tetap hanya sebuah jawaban. Ia tidak
bisa mengirim kelulusan.

## Empat pagar

| Pagar | Yang dicegah |
|---|---|
| `sandbox="allow-scripts"` tanpa `allow-same-origin` | Origin-nya buram, jadi cookie, penyimpanan, dan DOM halaman induk tidak terjangkau |
| CSP halaman sandbox | `default-src 'none'` menutup semua jaringan. Skripnya hanya boleh yang sidiknya cocok, dan `eval` ditolak |
| Web Worker | Tidak punya DOM, dan putaran tak berujung tidak membekukan halaman |
| Batas waktu dan iframe sekali pakai | Worker dihentikan paksa, dan tidak ada yang tertinggal untuk jawaban berikutnya |

CSP itu hanya dipasang pada `/sandbox`:

```text
default-src 'none'; script-src 'sha256-…'; worker-src blob:; sandbox allow-scripts;
frame-ancestors 'self'; base-uri 'none'; form-action 'none'
```

Direktif `sandbox` di dalamnya membuat halaman itu tetap terasing walau alamatnya dibuka langsung. Worker dari `blob:`
mewarisi CSP pembuatnya, termasuk larangan jaringannya. Halaman lain tidak mengizinkan `blob:` atau skrip sisipan.

`server/src/sandbox.js` menyusun halaman itu sekali saat aplikasi dinyalakan. Naskah dari folder `sandbox/` ditempel
langsung ke halamannya, karena dokumen berorigin buram tidak bisa memuat berkas dari aplikasi.

## Yang sudah dicoba

`e2e/sandbox.test.js` menulis kode jahat di editor lalu menjalankannya di Chromium. Semuanya harus gagal:

- Membaca `document`, `parent`, `localStorage`, `cookieStore`, IndexedDB, Cache, dan penyimpanan berkas.
- Keluar lewat `fetch`, `XMLHttpRequest`, WebSocket, EventSource, `importScripts`, `import()`, FontFace, WebTransport, dan
  Worker di dalam Worker. Sebuah server penyerang dinyalakan untuk memastikan tidak ada permintaan yang sampai.
- `eval`, `new Function`, dan `setTimeout` dengan teks.
- Putaran tak berujung di dalam fungsi maupun di luarnya, rekursi tanpa akhir, dan Promise yang tidak pernah selesai.
- Memalsukan pesan hasil, dan mencari jawaban yang benar di dalam Worker.

## Aturan bagi kode yang dijalankan

- Jawabannya adalah fungsi biasa dengan nama yang ditentukan soal. Fungsi `async` boleh.
- Semua kode berjalan dalam mode ketat (`'use strict'`), jadi variabel harus dideklarasikan.
- `import` dan pustaka luar tidak tersedia. `console.log` ditangkap dan ditampilkan.
- Tiap kasus dimulai dari keadaan bersih. Variabel dari kasus sebelumnya tidak terbawa.

Hasil dibandingkan lewat teks baku di `sandbox/values.js`. Urutan kunci objek tidak berpengaruh. Pecahan dibulatkan ke
12 angka penting, jadi `0.1 + 0.2` dianggap sama dengan `0.3`. `NaN` dan `undefined` tidak disamakan dengan `null`.

## Yang tidak dijaga

- **Memori tidak bisa dibatasi dari JavaScript.** Kode yang rakus memori bisa memperlambat atau menutup tabnya. Jawaban
  yang sudah tersimpan di server tidak hilang. Keadaan ini belum punya pengujian otomatis.
- **Batas 2 detik bergantung pada komputernya.** Kode yang hampir habis waktunya bisa lulus di satu komputer dan gagal di
  komputer lain. Buat batas soalnya longgar.
- **Peramban memperlambat pengatur waktu di tab yang tersembunyi,** jadi biarkan tab penilaian terbuka.
- **Pagar ini sekuat perambannya.** Celah di peramban adalah celah di sini. Pakai peramban yang diperbarui.
- **Baru diuji di Chromium.** Belum ada pengujian di Firefox dan Safari.
- **Mahasiswa bisa mengubah semua yang terjadi di perambannya sendiri.** Karena itu hasil di sana tidak dipakai untuk
  nilai. Lihat [`PENILAIAN.md`](PENILAIAN.md).

## Mengubahnya

Fungsi di `sandbox/worker.js`, `sandbox/runner.js`, dan `writeValue` ditempel sebagai teks. Karena itu masing-masing
hanya boleh memakai argumennya sendiri dan hal bawaan peramban, tidak boleh mengimpor apa pun. Setelah mengubahnya,
jalankan `./scripts/uji-alur.sh e2e/sandbox.test.js`.
