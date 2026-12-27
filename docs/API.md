# API

> Berkas ini dibuat otomatis oleh `scripts/tulis-api.js`. Jangan disunting langsung.

- Semua jalur selain bertanda 🔓 butuh cookie sesi dari `POST /api/auth/login`. Tanda 🎓 berarti khusus pengajar dan
  admin, tanda 🛡️ khusus admin.
- Data disaring menurut pemiliknya. Milik orang lain dijawab 404, sama seperti yang tidak ada.
- Permintaan selain `GET` wajib menyertakan header `X-Requested-With: codeunical`, dan isinya dikirim sebagai JSON.
- Isian yang tidak dikenal ditolak. Kesalahan dikirim sebagai `{"detail": "pesan"}`.
- Bentuk jawabannya ada di `shared/base.ts` dan `shared/api.ts`. Contoh dari Python ada di `contoh/rekap_nilai.py`.

## Sistem

### `GET /api/health` 🔓

Tanda bahwa aplikasi berjalan.

## Akun

### `GET /api/auth/config` 🔓

Apakah pendaftaran dibuka.

### `POST /api/auth/register` 🔓

Buat akun dan langsung masuk. Peran selalu mahasiswa.

| Isian | Bentuk | Wajib |
|---|---|---|
| `username` | teks (3–32 huruf) | ya |
| `name` | teks (1–60 huruf) | ya |
| `password` | teks (10–128 huruf) | ya |

### `POST /api/auth/login` 🔓

Masuk. Sesinya disimpan di cookie.

| Isian | Bentuk | Wajib |
|---|---|---|
| `username` | teks (3–32 huruf) | ya |
| `password` | teks (1–128 huruf) | ya |

### `POST /api/auth/logout`

Akhiri sesi ini.

### `POST /api/auth/logout-others`

Akhiri semua sesi lain milik akun ini.

### `GET /api/auth/me`

Akun yang sedang masuk.

### `POST /api/auth/password`

Ganti kata sandi. Sesi di perangkat lain berakhir.

| Isian | Bentuk | Wajib |
|---|---|---|
| `old` | teks (1–128 huruf) | ya |
| `new` | teks (10–128 huruf) | ya |

### `POST /api/auth/remove`

Hapus akun sendiri beserta semua datanya.

| Isian | Bentuk | Wajib |
|---|---|---|
| `password` | teks (1–128 huruf) | ya |

## Kelas

### `GET /api/courses`

Kelas yang diajar atau diikuti.

### `POST /api/courses` 🎓

Buat kelas. Kode gabungnya dibuat acak.

| Isian | Bentuk | Wajib |
|---|---|---|
| `name` | teks (3–80 huruf) | ya |

### `POST /api/courses/join`

Gabung ke kelas dengan kodenya. Khusus mahasiswa.

| Isian | Bentuk | Wajib |
|---|---|---|
| `code` | teks (1–20 huruf) | ya |

### `GET /api/courses/:id`

Isi satu kelas. Daftar anggota dan kode gabung hanya untuk pengajarnya.

### `PUT /api/courses/:id` 🎓

Ganti nama kelas.

| Isian | Bentuk | Wajib |
|---|---|---|
| `name` | teks (3–80 huruf) | ya |

### `PUT /api/courses/:id/code` 🎓

Buat kode gabung baru, atau tutup kelas dari anggota baru.

| Isian | Bentuk | Wajib |
|---|---|---|
| `open` | ya/tidak | ya |

### `DELETE /api/courses/:id` 🎓

Hapus kelas beserta ujian dan jawabannya.

### `DELETE /api/courses/:id/members/:member` 🎓

Keluarkan anggota. Jawabannya tetap disimpan.

## Soal

### `GET /api/problems` 🎓

Soal milik sendiri.

### `POST /api/problems` 🎓

Buat soal.

| Isian | Bentuk | Wajib |
|---|---|---|
| `title` | teks (3–100 huruf) | ya |
| `description` | teks panjang (1–8000 huruf) | ya |
| `function_name` | teks (1–40 huruf) | ya |
| `starter` | teks panjang (0–4000 huruf) | ya |
| `solution` | teks panjang (0–10000 huruf) | ya |
| `cases` | daftar 1–30 buah, masing-masing `args`: teks JSON berupa array; `expected`: teks JSON; `hidden`: ya/tidak | ya |

### `GET /api/problems/:id` 🎓

Satu soal, termasuk jawaban pengajar dan kasus tersembunyinya.

### `PUT /api/problems/:id` 🎓

Ubah soal. Nilai lama ditandai usang bila kasus uji atau nama fungsinya berubah.

| Isian | Bentuk | Wajib |
|---|---|---|
| `title` | teks (3–100 huruf) | ya |
| `description` | teks panjang (1–8000 huruf) | ya |
| `function_name` | teks (1–40 huruf) | ya |
| `starter` | teks panjang (0–4000 huruf) | ya |
| `solution` | teks panjang (0–10000 huruf) | ya |
| `cases` | daftar 1–30 buah, masing-masing `args`: teks JSON berupa array; `expected`: teks JSON; `hidden`: ya/tidak | ya |

### `DELETE /api/problems/:id` 🎓

Hapus soal yang tidak sedang dipakai ujian.

### `GET /api/bank` 🎓

Daftar bank soal bawaan.

### `POST /api/bank/:id` 🎓

Salin satu soal dari bank menjadi soal milik sendiri.

## Ujian

### `GET /api/exams`

Ujian dan latihan di semua kelas yang diajar atau diikuti.

### `POST /api/courses/:id/exams` 🎓

Buat ujian atau latihan di sebuah kelas. Waktu dalam milidetik sejak 1970.

| Isian | Bentuk | Wajib |
|---|---|---|
| `title` | teks (3–100 huruf) | ya |
| `kind` | `practice` atau `exam` | ya |
| `starts_at` | bilangan (0–4102444800000) | ya |
| `ends_at` | bilangan (0–4102444800000) | ya |
| `minutes` | bilangan (1–600) atau null | ya |
| `problems` | daftar 1–20 buah, masing-masing `problem_id`: bilangan (1–9007199254740991); `points`: bilangan (1–100) | ya |

### `GET /api/exams/:id`

Satu ujian. Daftar soalnya hanya untuk pengajar; mahasiswa melihatnya setelah mulai.

### `PUT /api/exams/:id` 🎓

Ubah ujian. Daftar soal terkunci setelah ada yang mulai mengerjakan.

| Isian | Bentuk | Wajib |
|---|---|---|
| `title` | teks (3–100 huruf) | ya |
| `kind` | `practice` atau `exam` | ya |
| `starts_at` | bilangan (0–4102444800000) | ya |
| `ends_at` | bilangan (0–4102444800000) | ya |
| `minutes` | bilangan (1–600) atau null | ya |
| `problems` | daftar 1–20 buah, masing-masing `problem_id`: bilangan (1–9007199254740991); `points`: bilangan (1–100) | ya |

### `DELETE /api/exams/:id` 🎓

Hapus ujian beserta jawaban dan nilainya.

### `PUT /api/exams/:id/published` 🎓

Umumkan nilai ke mahasiswa, atau tarik lagi. Hanya bisa diumumkan setelah ujian ditutup.

| Isian | Bentuk | Wajib |
|---|---|---|
| `published` | ya/tidak | ya |

### `GET /api/exams/:id/grading` 🎓

Semua pengerjaan dan nilainya, serta anggota yang belum mulai.

### `GET /api/exams/:id/csv` 🎓

Unduh nilai sebagai CSV.

### `POST /api/exams/:id/start`

Mulai mengerjakan. Bila sudah pernah mulai, pengerjaan yang sama dikembalikan.

## Pengerjaan dan penilaian

### `GET /api/results`

Pengerjaan sendiri yang sudah selesai, dengan nilainya bila sudah diumumkan.

### `GET /api/attempts/:id`

Pengerjaan sendiri: soal, contoh yang terlihat, dan jawaban yang tersimpan.

### `PUT /api/attempts/:id/answers/:problem`

Simpan satu jawaban. Dijawab 409 bila versinya kalah baru, dan 403 bila waktunya sudah habis.

| Isian | Bentuk | Wajib |
|---|---|---|
| `code` | teks panjang (0–10000 huruf) | ya |
| `version` | bilangan (0–9007199254740991) | ya |

### `POST /api/attempts/:id/submit`

Kumpulkan. Setelah ini jawabannya tidak bisa diubah.

### `GET /api/attempts/:id/review` 🎓

Jawaban seseorang beserta semua kasus uji, untuk dinilai di sandbox peramban pengajar.

### `PUT /api/attempts/:id/scores/:problem` 🎓

Catat hasil menjalankan kasus uji.

| Isian | Bentuk | Wajib |
|---|---|---|
| `passed` | bilangan (0–30) | ya |
| `total` | bilangan (1–30) | ya |
| `version` | bilangan (0–9007199254740991) | ya |
| `cases_version` | bilangan (1–9007199254740991) | ya |

### `PUT /api/attempts/:id/scores/:problem/manual` 🎓

Tetapkan poin dan catatan sendiri. `points` null berarti kembali ke hitungan kasus uji.

| Isian | Bentuk | Wajib |
|---|---|---|
| `points` | bilangan (0–100) atau null | ya |
| `note` | teks panjang (0–1000 huruf) | ya |

## Kemiripan

### `GET /api/exams/:id/similarity` 🎓

Pasangan jawaban yang paling mirip untuk satu soal. Kemiripan bukan bukti kecurangan.

| Isian | Bentuk | Wajib |
|---|---|---|
| `problem` | bilangan (1–9007199254740991) | ya |

### `GET /api/exams/:id/similarity/pair` 🎓

Dua jawaban berdampingan dengan nomor baris yang mirip.

| Isian | Bentuk | Wajib |
|---|---|---|
| `problem` | bilangan (1–9007199254740991) | ya |
| `first` | bilangan (1–9007199254740991) | ya |
| `second` | bilangan (1–9007199254740991) | ya |

## Pengelolaan

### `GET /api/manage/users` 🛡️

Semua akun.

### `PUT /api/manage/users/:id` 🛡️

Ubah peran atau aktifkan akun. Akun yang dinonaktifkan langsung keluar.

| Isian | Bentuk | Wajib |
|---|---|---|
| `role` | `student` atau `teacher` atau `admin` | ya |
| `active` | ya/tidak | ya |

### `GET /api/manage/audit` 🛡️

Catatan audit terbaru.

| Isian | Bentuk | Wajib |
|---|---|---|
| `limit` | bilangan (1–500) | tidak |
