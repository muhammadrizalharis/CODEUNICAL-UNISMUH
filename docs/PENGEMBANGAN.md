# Pengembangan

Butuh Node.js 22.18 atau lebih baru, Python 3 untuk memeriksa contoh klien, serta Docker dan curl untuk uji alur.

```bash
./scripts/kembangkan.sh   # server di port 8000, tampilan di http://localhost:5173
./scripts/periksa.sh      # pemeriksaan sebelum mengirim perubahan
./scripts/uji-alur.sh     # percobaan serangan, alur lengkap, dan isolasi sandbox, di container sementara
```

Bila port itu sudah dipakai, isi `PORT` untuk server dan `PORT_TAMPILAN` untuk tampilan.

Uji alur butuh Chromium. Pasang dengan `npx playwright-core install chromium`, atau tunjuk yang sudah ada:

```bash
PERAMBAN=/usr/bin/chromium ./scripts/uji-alur.sh
```

## Letak perubahan

| Ingin mengubah | Mulai dari |
|---|---|
| Sandbox | [`SANDBOX.md`](SANDBOX.md), lalu `sandbox/` |
| Cara hasil dibandingkan | `sandbox/values.js` dan `web/src/sandbox/judge.js` |
| Editor | `web/src/editor/`. Aturan mengetiknya di `edit.js`. |
| Penyimpanan otomatis | `web/src/exam/autosave.js` |
| Kemiripan | `server/src/similarity/`, lalu jalankan `npm run ukur` |
| Bank soal | `bank/`. Kunci dan kasusnya diperiksa oleh `bank/bank.test.js`. |
| Jalur API dan isiannya | `routes.ts` di folder fiturnya, lalu `npm run api` |
| Halaman | `web/src/`, lalu daftarkan di `App.tsx` |
| Akun, sesi, dan komponen dasar | `server/src/base/` dan `web/src/base/` |

## Kebiasaan di kode ini

- TypeScript dijalankan langsung oleh Node, jadi hanya sintaks yang bisa dihapus yang dipakai: tanpa `enum`, dan impor
  menyebut akhiran `.ts`.
- Berkas JavaScript aplikasi memakai JSDoc, jadi tetap diperiksa oleh TypeScript.
- `base/` tidak boleh mengimpor dari folder fitur.
- Semua jalur API baru wajib masuk. Pengujian gagal bila ada jalur terbuka yang tidak terdaftar.
- **Jangan pernah menjalankan kode mahasiswa di server,** termasuk di pengujian dan data contoh. Yang boleh dijalankan
  Node hanya kunci bank soal, karena itu kode milik repositori ini.
- Data untuk mahasiswa diambil lewat `examples()`, bukan `allCases()`.
- Pesan kesalahan untuk pengguna ditulis dalam bahasa Indonesia.

## Mengubah tabel

Edisi ini belum memakai migrasi. Tabel baru dibuat otomatis dari `schema.sql`, tetapi perubahan pada tabel yang sudah
ada tidak. Saat mengembangkan, hapus `codeunical.db` agar dibuat ulang. Bila datanya sudah dipakai orang, tambahkan
migrasi lebih dulu.

## Mencadangkan dan memulihkan

```bash
./scripts/cadangkan.sh                              # ke folder cadangan/
./scripts/pulihkan.sh cadangan/codeunical-....db    # data sekarang dicadangkan dulu
```

Jangan meng-commit folder `cadangan/`. Isinya data pengguna.
