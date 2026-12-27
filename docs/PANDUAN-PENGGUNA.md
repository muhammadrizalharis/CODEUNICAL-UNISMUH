# Panduan pengguna

## Membuat akun

Buka aplikasi, tekan **Belum punya akun? Daftar**, lalu isi nama dan kata sandi minimal 10 huruf. Akun baru selalu
menjadi mahasiswa. Pengajar diangkat oleh admin. Bila tombol itu tidak ada, pendaftaran sedang ditutup. Hubungi admin.

## Untuk mahasiswa

### Mengerjakan

1. Masukkan kode gabung dari pengajar di **Dasbor**.
2. Pilih ujian atau latihan yang sedang dibuka, baca aturannya, lalu tekan **Mulai mengerjakan**.
3. Tulis fungsi dengan nama yang diminta soal. Kembalikan hasilnya dengan `return`, bukan dicetak.
4. Tekan **Jalankan contoh** untuk mencoba. Tanda silang menampilkan hasil Anda dan yang seharusnya.
5. Tekan **Kumpulkan** bila sudah selesai. Setelah itu jawabannya tidak bisa diubah.

<img src="assets/kerjakan.png" width="100%" alt="Soal di kiri, editor dan hasil contoh di kanan" />

Lulus semua contoh belum tentu benar seluruhnya, karena pengajar menilai dengan kasus lain yang tidak ditampilkan.

### Papan ketik di editor

| Tombol | Kegunaan |
|---|---|
| Tab, Shift + Tab | Menggeser baris ke kanan atau ke kiri |
| Enter | Baris baru dengan indentasi yang sama |
| Esc lalu Tab | Keluar dari editor ke tombol berikutnya |

Saat ujian, tempel dan seret-lepas dimatikan. Saat latihan, keduanya boleh.

### Bila koneksi putus

Tulisan "Belum tersimpan" muncul di atas editor. Teruslah mengetik dan jangan tutup tabnya. Jawaban dikirim sendiri saat
tersambung lagi. Bila tabnya terlanjur tertutup, buka lagi ujiannya di peramban yang sama: ketikan terakhir masih ada.
Waktu tetap berjalan, dan jawaban yang tiba setelah waktu habis ditolak.

### Melihat nilai

Buka **Hasil**. Nilainya muncul setelah diumumkan pengajar, beserta jumlah kasus yang lulus dan catatannya.

## Untuk pengajar

### Menyiapkan soal

Buka **Soal**, lalu buat sendiri atau salin dari bank soal bawaan. Tiap soal berisi nama fungsi, deskripsi, kode awal,
dan kasus uji.

- **Masukan** ditulis sebagai array JSON berisi semua argumen. `[3, "halo"]` berarti `f(3, "halo")`.
- **Hasil** ditulis sebagai JSON, misalnya `3`, `"halo"`, `true`, atau `[1, 2]`.
- Kasus yang tidak dicentang **Tersembunyi** terlihat mahasiswa sebagai contoh.

<img src="assets/soal.png" width="100%" alt="Halaman soal dengan kasus uji" />

Tulis jawaban Anda sendiri di bagian bawah, lalu tekan **Periksa semua kasus**. Ini cara tercepat menemukan kasus yang
keliru.

Bank soal bawaan terbuka untuk umum, termasuk kuncinya. Pakai untuk latihan, atau ubah dulu sebelum dipakai ujian. Untuk
memasukkan banyak soal sekaligus, pakai `contoh/impor_soal.py`.

### Membuat ujian

1. Buat kelas, lalu bagikan kode gabungnya.
2. Dari halaman kelas, tekan **Buat ujian atau latihan**. Tentukan kapan dibuka dan ditutup, dan bila perlu, berapa
   menit untuk tiap orang sejak ia mulai.
3. Sebelum ujian, tutup pendaftaran kelas supaya tidak ada yang masuk dengan akun kedua.

Setelah ada yang mulai, soal dan poinnya terkunci. Waktunya masih bisa diubah.

### Menilai

1. Buka **Penilaian**, tekan **Nilai**, dan biarkan tabnya terbuka sampai selesai. Yang masih mengerjakan dilewati.
2. Klik nama seseorang untuk membaca kodenya, menetapkan poin sendiri, atau memberi catatan.
3. Buka **Kemiripan** untuk memilih jawaban yang perlu dibaca lebih teliti. Kemiripan bukan bukti kecurangan.
4. Setelah ujian ditutup, tekan **Umumkan nilai**. **Unduh CSV** bisa kapan saja.

Nilai yang ditandai **usang** perlu dijalankan lagi. Cara menghitungnya ada di [`PENILAIAN.md`](PENILAIAN.md). Untuk
menggabungkan nilai semua ujian menjadi satu tabel, pakai `contoh/rekap_nilai.py`.

Di HP, menu dibuka lewat tombol **Menu**.

<img src="assets/hp.png" width="260" alt="Mengerjakan soal di layar HP" />

## Untuk admin

Menu **Admin** berisi daftar pengguna dan catatan audit. Di sana Anda mengangkat pengajar dan menonaktifkan akun. Akun
yang dinonaktifkan langsung keluar dari semua perangkat. Admin juga bisa mengajar, tetapi tidak bisa membuka kelas
pengajar lain.

Admin dibuat, dan kata sandi yang lupa diganti, lewat terminal:

```bash
docker compose exec codeunical node server/src/cli.js buat-admin NAMA_PENGGUNA "Nama Lengkap"
docker compose exec codeunical node server/src/cli.js ganti-sandi NAMA_PENGGUNA
```

## Bila ada masalah

| Pesan atau masalah | Yang bisa dilakukan |
|---|---|
| "Terlalu banyak percobaan" | Tunggu 15 menit, lalu coba lagi. |
| "Fungsi ... belum ada" | Nama fungsinya harus persis seperti yang diminta soal, termasuk huruf besarnya. |
| "Dihentikan setelah 2 detik" | Ada perulangan yang tidak selesai, atau caranya terlalu lambat. |
| "Ada versi lain" | Jawaban itu juga diubah di tab lain. Pilih yang akan dipakai. |
| "Sandbox tidak merespons" | Muat ulang halamannya. Kodenya mungkin memakai terlalu banyak memori. |
| "Alamat ini tidak dilayani" | Buka lewat alamat yang terdaftar di `ALLOWED_HOSTS`. |
| Lupa kata sandi | Minta admin menjalankan `ganti-sandi`. |
