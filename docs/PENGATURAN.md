# Pengaturan

Semua pengaturan dibaca dari variabel lingkungan saat aplikasi dinyalakan. Nilai yang salah membuat aplikasi berhenti
dengan pesan yang menyebut nama variabelnya.

```bash
PORT=8080 ALLOW_REGISTRATION=false ./scripts/mulai.sh
```

| Variabel | Bawaan | Arti |
|---|---|---|
| `PORT` | `8000` | Port di komputer Anda. Hanya dibuka di `127.0.0.1`. |
| `LISTEN_ADDRESS` | `127.0.0.1` | Alamat yang didengarkan bila dijalankan tanpa Docker. Di container selalu `0.0.0.0`, dan yang membatasinya adalah `compose.yaml`. |
| `SESSION_HOURS` | `12` | Lama sesi sebelum harus masuk lagi (1–168). |
| `COOKIE_SECURE` | `false` | Isi `true` bila dibuka lewat HTTPS. |
| `ALLOW_REGISTRATION` | `true` | Apakah orang boleh mendaftar sendiri. Yang mendaftar selalu menjadi mahasiswa. |
| `REGISTRATIONS_PER_HOUR` | `60` | Batas pendaftaran dari satu alamat (1–1000). |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Nama yang dilayani, dipisah koma, tanpa port. |
| `TRUSTED_PROXIES` | kosong | Alamat proksi yang header `X-Forwarded-For`-nya dipercaya. |
| `DATABASE_PATH` | `codeunical.db` | Letak berkas basis data. Di container selalu `/data/codeunical.db`. |

Peran, kelas, dan jadwal ujian diatur di dalam aplikasi, bukan di sini.

## Batas yang ditulis di kode

| Batas | Nilai | Letak |
|---|---|---|
| Waktu tiap kasus uji | 2 detik | `web/src/sandbox/run.js` |
| Kasus uji berjalan bersamaan | 4 | `sandbox/runner.js` |
| Panjang hasil sebuah kasus | 10.000 huruf | `sandbox/values.js` |
| Panjang jawaban | 10.000 huruf | `server/src/problems/fields.ts` |
| Kasus uji tiap soal | 30 | `server/src/problems/fields.ts` |
| Soal tiap ujian | 20 | `server/src/exams/routes.ts` |
| Penyimpanan jawaban per menit per orang | 120 | `server/src/exams/routes.ts` |
| Anggota tiap kelas | 300 | `server/src/courses/courses.ts` |
| Percobaan kode gabung dalam 15 menit | 10 per orang, 100 per alamat | `server/src/courses/routes.ts` |
| Jeda penyimpanan otomatis | 1,5 detik setelah berhenti mengetik, paling lama 5 detik | `web/src/exam/autosave.js` |
| Token paling sedikit untuk kemiripan | 30 | `server/src/similarity/winnowing.js` |
| Ukuran permintaan | 128 KB | `server/src/base/guard.ts` |
