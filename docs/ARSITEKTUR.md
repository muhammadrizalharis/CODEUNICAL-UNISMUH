# Arsitektur

## Perjalanan sebuah jawaban

1. Mahasiswa menekan **Mulai**. `exams/attempts.ts` memeriksa keanggotaan kelas dan jendela waktunya, lalu mencatat jam
   mulai. Yang dikirim balik hanya soal, contoh yang terlihat, sisa waktu, dan jawaban terakhir.
2. Tiap ketikan ditulis ke draf di peramban. `web/src/exam/autosave.js` mengirimkannya setelah jeda, lengkap dengan
   nomor versi yang terakhir dilihat.
3. Server menolak bila waktunya habis, sudah dikumpulkan, atau versinya kalah baru.
4. **Jalankan contoh** membuka sandbox di peramban itu juga. Hasilnya tidak dikirim ke mana pun.
5. Setelah selesai, pengajar menekan **Nilai**. Perambannya mengambil jawaban beserta semua kasus uji, menjalankannya di
   sandbox, lalu mengirim jumlah yang lulus bersama versi jawaban dan versi kasus ujinya.
6. `exams/grading.ts` mencatatnya. Bila salah satu versi itu berubah lagi, nilainya ditandai usang.

## Mengapa kode tidak dijalankan di server?

Menjalankan kode orang lain di server dengan aman butuh container atau mesin virtual sekali pakai, pembatas sumber daya,
dan perawatan terus-menerus. Satu kesalahan kecil membuka seluruh server. Peramban sudah punya semua itu dan diuji jauh
lebih keras daripada yang bisa dibuat proyek ini.

Harganya ada dua. Pengajar harus membuka tab untuk menilai, dan bahasanya hanya JavaScript. Untuk kelas dasar
pemrograman, itu harga yang pantas. Rinciannya ada di [`SANDBOX.md`](SANDBOX.md) dan [`PENILAIAN.md`](PENILAIAN.md).

## Susunan kode

| Letak | Isi | Aturannya |
|---|---|---|
| `server/src/base/`, `web/src/base/`, `shared/base.ts` | Akun, sesi, keamanan, basis data, HTTP, dan komponen tampilan | Tidak tahu apa pun tentang ujian. Dijaga oleh sebuah pengujian. |
| `server/src/{courses,problems,exams,similarity}/` | Fitur di server | `routes.ts` memeriksa isian dan membentuk jawaban. Aturannya ada di berkas lain di folder yang sama. |
| `web/src/{courses,problems,exam,grading,editor}/` | Halaman | Aturan yang rumit dipisah menjadi berkas tanpa React, supaya bisa diuji tanpa peramban. |
| `sandbox/` | Naskah yang berjalan di dalam sandbox | Berdiri sendiri, tidak boleh mengimpor. |
| `bank/` | Bank soal | Data saja. Kuncinya diperiksa oleh pengujian. |

Server hanya memakai pustaka bawaan Node.js: `node:http`, `node:sqlite`, dan `node:crypto`. Image akhirnya tidak berisi
`node_modules`.

TypeScript dipakai untuk server dan tampilan. JavaScript biasa dengan JSDoc dipakai untuk semua yang menyangkut sandbox,
karena naskahnya ditempel ke peramban persis seperti yang tertulis, juga untuk bank soal, alat bantu, dan pengujian.

## Data

```mermaid
erDiagram
    users ||--o{ courses : mengajar
    users ||--o{ members : ""
    courses ||--o{ members : ""
    courses ||--o{ exams : ""
    users ||--o{ problems : membuat
    problems ||--|{ cases : ""
    exams ||--|{ exam_problems : ""
    problems ||--o{ exam_problems : ""
    exams ||--o{ attempts : ""
    users ||--o{ attempts : mengerjakan
    attempts ||--o{ answers : ""
    attempts ||--o{ scores : ""
```

- Semua waktu disimpan sebagai milidetik UTC. Tampilan mengubahnya ke zona waktu peramban.
- Batas waktu tidak disimpan. Ia dihitung dari jam mulai dan pengaturan ujian, jadi memperpanjang ujian langsung berlaku
  untuk semua yang belum mengumpulkan.
- View `cells` menggabungkan jawaban dan nilai menjadi satu baris untuk tiap soal. "Belum dinilai" dan "usang" hanya
  didefinisikan di sana.

## Batas rancangan

- SQLite dan pembatas percobaan di memori berarti aplikasi ini berjalan sebagai satu proses saja.
- Tampilan tidak menerima kabar langsung dari server. Halaman penilaian dimuat ulang untuk melihat kiriman baru.
