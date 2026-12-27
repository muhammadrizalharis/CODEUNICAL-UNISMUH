# Keamanan

Cara melaporkan celah ada di [`SECURITY.md`](../SECURITY.md). Halaman ini menjelaskan apa yang sudah dilindungi,
bagaimana caranya, dan apa yang belum.

## Yang dilindungi

Letak ditulis relatif terhadap `server/src/`.

| Ancaman | Perlindungan | Letak |
|---|---|---|
| Kode mahasiswa merusak server | Server tidak pernah menjalankannya. Ia hanya menyimpan dan mengirim teks. | `sandbox.js` |
| Kode mahasiswa menyerang peramban pengajar | Sandbox berorigin buram, tanpa jaringan, dengan batas waktu. Lihat [`SANDBOX.md`](SANDBOX.md). | `../../sandbox/` |
| Kasus tersembunyi bocor | Tidak pernah dikirim ke mahasiswa. Sebuah pengujian memeriksa semua jalur. | `exams/attempts.ts` |
| Mahasiswa memalsukan nilai | Hasil dari perambannya tidak dipakai. Lihat [`PENILAIAN.md`](PENILAIAN.md). | `exams/grading.ts` |
| Menjawab setelah waktu habis | Waktu dihitung dan diperiksa server pada tiap penyimpanan. | `exams/attempts.ts` |
| Melihat kelas, soal, atau jawaban orang lain | Tiap pencarian disaring menurut pemilik atau anggota. "Milik orang lain" dan "tidak ada" dijawab sama. | `courses/`, `problems/`, `exams/` |
| Menebak kode gabung | Kode acak 8 huruf, dibatasi 10 percobaan per orang dan 100 per alamat dalam 15 menit. | `courses/` |
| Mengangkat diri menjadi pengajar atau admin | Peran tidak bisa dikirim saat mendaftar. Hanya admin yang bisa mengubahnya, dan tercatat. | `base/routes/` |
| Kebocoran basis data | Kata sandi disimpan sebagai hash scrypt bergaram, token sesi sebagai sidik SHA-256. | `base/passwords.ts` |
| Menebak kata sandi | Dibatasi 5 kali gagal per akun dan 50 kali per alamat dalam 15 menit. | `base/routes/auth.ts` |
| Mencari nama akun yang ada | Jawabannya sama untuk akun yang ada dan yang tidak ada, dan hash tetap dihitung supaya lamanya mirip. | `base/accounts.ts` |
| Permintaan dari situs lain (CSRF) | Cookie `SameSite=Strict`, ditambah header wajib yang tidak bisa dipasang situs lain. | `base/guard.ts` |
| Skrip yang disisipkan (XSS) | React menampilkan teks apa adanya, CSP hanya mengizinkan skrip milik aplikasi, dan cookie tidak terbaca skrip. | `base/guard.ts` |
| Domain palsu ke komputer lokal (DNS rebinding) | Hanya nama di `ALLOWED_HOSTS` yang dilayani. | `base/guard.ts` |
| Rumus berbahaya di Excel | Sel CSV yang diawali tanda rumus dinetralkan. | `base/csv.ts` |
| Menghabiskan server | Batas ukuran permintaan, jumlah penyimpanan per menit, memori, dan jumlah proses. | `base/guard.ts`, `compose.yaml` |

Container berjalan sebagai pengguna biasa, tanpa hak istimewa, dan berkas aplikasinya hanya bisa dibaca. Admin tidak bisa
membuka kelas, soal, atau jawaban milik pengajar lewat aplikasi.

Pengujiannya ada di `server/tests/`. `scripts/serang.sh` mencoba serangan sederhana terhadap container yang berjalan, dan
`e2e/sandbox.test.js` mencoba keluar dari sandbox.

## Yang belum dilindungi

- **Kecurangan di luar aplikasi.** Edisi ini tidak mengawasi peserta. Larangan tempel hanya pengingat dan bisa dilewati.
- **Satu orang bisa punya dua akun.** Akun kedua bisa dipakai mengintip soal lebih dulu. Tutup kode gabung sebelum ujian,
  dan periksa daftar anggotanya.
- **Mahasiswa bisa menghapus akunnya sendiri,** dan jawabannya ikut hilang. Unduh CSV setelah menilai.
- **Pengajar dipercaya untuk kelasnya.** Angka yang ia kirim tidak bisa diperiksa ulang oleh server, dan jumlah kelas atau
  soal yang ia buat tidak dibatasi.
- **Kode yang rakus memori bisa menutup tab pengajar** saat menilai. Nilai yang sudah tercatat tidak hilang.
- **Tidak ada verifikasi email atau dua langkah.** Tutup pendaftaran dengan `ALLOW_REGISTRATION=false` bila tidak ingin
  orang mendaftar sendiri.
- **Saat mendaftar, nama yang sudah dipakai akan ditolak,** jadi keberadaan sebuah nama bisa dicoba dari sana.
  Pendaftaran dibatasi 60 kali per jam per alamat, dan bisa diubah lewat `REGISTRATIONS_PER_HOUR`.
- **Orang lain bisa mengunci akun Anda selama 15 menit** dengan sengaja salah sandi lima kali. Sesi yang sudah terbuka
  tidak terpengaruh, jadi mintalah mahasiswa masuk sebelum ujian dimulai.
- **Hitungan percobaan disimpan di memori,** jadi kembali nol saat aplikasi dinyalakan ulang.
- **Basis data tidak dienkripsi.** Siapa pun yang bisa membaca berkasnya bisa membaca isinya, kecuali kata sandi dan token.
- **Catatan audit bisa diubah** oleh orang yang punya akses langsung ke berkas basis data.

## Bila ingin dibuka ke jaringan

Bawaannya hanya bisa dibuka dari komputer yang menjalankannya. Sebelum mengubah itu:

1. Pasang proksi HTTPS di depan aplikasi, misalnya Caddy atau Nginx. Jangan membuka port aplikasi langsung ke jaringan.
2. Pastikan proksi itu tidak mengganti header `Content-Security-Policy`. Halaman `/sandbox` butuh isinya sendiri.
3. Isi `COOKIE_SECURE=true` dan `ALLOWED_HOSTS` dengan domain Anda.
4. Isi `TRUSTED_PROXIES` dengan alamat proksi seperti yang terlihat oleh aplikasi. Tanpa ini, semua orang terhitung dari
   satu alamat.
5. Pertimbangkan `ALLOW_REGISTRATION=false`.
6. Jadwalkan `scripts/cadangkan.sh`, lalu coba pulihkan sekali.
