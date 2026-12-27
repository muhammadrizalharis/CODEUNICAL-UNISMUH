# Penilaian

## Siapa yang dipercaya

Kode dijalankan di peramban. Peramban mahasiswa milik mahasiswa: ia bisa mengubah halamannya, memalsukan hasil, atau
mengirim permintaan sendiri tanpa membuka editor. Jadi pembagiannya begini:

| Yang menentukan | Dipercaya? | Alasannya |
|---|---|---|
| Hasil "Jalankan contoh" di peramban mahasiswa | Tidak | Tidak dikirim ke server dan tidak tercatat |
| Waktu mulai, sisa waktu, dan waktu kirim | Ya | Dihitung server |
| Kode jawaban | Ya, sebagai teks | Yang dinilai adalah kodenya, bukan pengakuan bahwa kodenya benar |
| Hasil semua kasus uji | Ya | Dijalankan ulang di peramban pengajar |

Pengajar dipercaya untuk kelasnya sendiri. Server tidak bisa memeriksa ulang angka yang ia kirim, karena server tidak
menjalankan kode. Yang diperiksa server: ujiannya memang miliknya, orangnya sudah selesai, dan yang dijalankan adalah
jawaban serta kasus uji versi terakhir.

## Kasus tersembunyi

Mahasiswa menerima deskripsi, kode awal, dan contoh yang terlihat. Kasus tersembunyi dan jawaban pengajar tidak pernah
dikirim kepadanya: tidak sebelum, selama, maupun setelah ujian. Setelah nilai diumumkan, ia hanya melihat berapa kasus
yang lulus. Sebuah pengujian memanggil semua jalur API sebagai mahasiswa dan gagal bila menemukan salah satunya.

## Dari jawaban menjadi nilai

1. Jawaban tersimpan otomatis. Setelah dikumpulkan atau waktunya habis, server menolak perubahan.
2. Pengajar membuka **Penilaian** dan menekan **Nilai**. Tiap jawaban dijalankan di sandbox peramban pengajar dengan
   semua kasus, termasuk yang tersembunyi.
3. Poin satu soal adalah `poin soal × kasus lulus ÷ semua kasus`, dibulatkan ke dua angka di belakang koma.
4. Pengajar bisa membaca kodenya, lalu menetapkan poin sendiri dan memberi catatan.
5. Setelah ujian ditutup, nilainya diumumkan. Pengumuman bisa ditarik lagi.

<img src="assets/penilaian.png" width="100%" alt="Halaman penilaian dengan nilai tiap soal" />

Nilai ditandai **usang** bila jawaban atau kasus ujinya berubah setelah dinilai, misalnya karena waktunya diperpanjang
atau pengajar memperbaiki kasus yang keliru. Memperbaiki deskripsi tidak membuatnya usang.

Contoh yang terlihat ikut dihitung. Mahasiswa bisa menulis `if` khusus untuk contoh itu, jadi buatlah kasus tersembunyi
yang jauh lebih banyak daripada contohnya.

## Waktu dan jawaban yang tersimpan

- Batas seseorang adalah waktu ujian ditutup, atau menit yang diberikan sejak ia mulai, mana yang lebih dulu.
- Hitung mundur di layar mengikuti jam server. Mengubah jam komputer tidak memberi waktu tambahan.
- Tiap ketikan langsung ditulis ke draf di peramban, dan dikirim setelah jeda 1,5 detik.
- Bila koneksi putus, pengiriman diulang tiap 3 detik. Draf itu juga dipakai bila tabnya ditutup lalu dibuka lagi.
- **Jawaban yang baru tiba setelah waktu habis ditolak,** walau diketik sebelumnya. Server tidak punya cara untuk tahu
  kapan sebuah draf sebenarnya ditulis.
- Bila jawaban yang sama diubah di dua tab, yang kedua diminta memilih. Tidak ada yang ditimpa diam-diam.

## Larangan tempel

Editor menolak tempel dan seret-lepas selama ujian. Ini **pengingat, bukan pengaman**. Orang yang paham peramban bisa
melewatinya lewat alat pengembang, atau mengirim jawaban langsung ke API. Ia juga bisa mengetik ulang dari layar lain.
Yang benar-benar menjaga ujian adalah pengawas di ruangan dan percakapan dengan mahasiswa tentang kodenya.

## Kemiripan

Halaman **Kemiripan** membandingkan jawaban satu soal di dalam satu ujian. Caranya diambil dari literatur umum, yaitu
*winnowing* (Schleimer, Wilkerson, dan Aiken, 2003), dan ditulis dari nol di `server/src/similarity/`:

1. Kode dipecah menjadi token. Spasi, komentar, dan titik koma dibuang. Nama buatan sendiri disamakan, sedangkan nama
   setelah titik seperti `.push` dipertahankan.
2. Tiap 8 token berurutan menjadi satu potongan, dan potongan itu diberi sidik.
3. Dari tiap 5 potongan berurutan dipilih satu sidik. Kesamaan sepanjang 12 token atau lebih pasti ketahuan.
4. Sidik yang berasal dari kode awal soal dibuang.
5. Angkanya adalah bagian sidik seseorang yang juga dimiliki orang lain. Ada dua angka untuk tiap pasangan, karena
   jawaban pendek bisa seluruhnya berada di dalam jawaban panjang.

Jawaban di bawah 30 token tidak dibandingkan, karena jawaban sependek itu wajar bila sama.

<img src="assets/kemiripan.png" width="100%" alt="Dua jawaban berdampingan dengan baris yang mirip disorot" />

### Seberapa bisa dipercaya?

`npm run ukur` mengubah kode dari bank soal dan data contoh dengan beberapa cara, lalu menghitung kemiripannya dengan
aslinya:

```text
perubahan                    pasangan terendah tengah tertinggi
nama variabel diganti              19     100%   100%      100%
komentar disisipkan                19     100%   100%      100%
baris tambahan disisipkan          19      39%    56%       73%
for diubah menjadi while            3      46%    50%       67%
ditulis sendiri-sendiri            18       0%     0%       17%
```

Yang bisa dibaca dari tabel itu:

- Mengganti nama dan komentar tidak menyembunyikan apa pun.
- Menyisipkan baris menurunkan angkanya cukup banyak, karena jawabannya pendek dan tiap sisipan memutus beberapa
  potongan sekaligus.
- Jawaban yang ditulis sendiri-sendiri di contoh ini rendah, tetapi jumlahnya sedikit dan semuanya karangan. Di kelas
  sungguhan, soal yang hanya punya satu cara wajar bisa menghasilkan angka yang jauh lebih tinggi.

Karena itu tidak ada ambang yang menyatakan seseorang menyontek. Bandingkan sebuah pasangan dengan **nilai tengah semua
pasangan** yang tertulis di atas daftar, lalu baca kodenya berdampingan. **Kemiripan bukan bukti.**
