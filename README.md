<div align="center">

<img src="docs/assets/banner.svg" width="100%" alt="CodeUnical — latihan dan ujian koding, edisi terbuka" />

<br/>

<code>edisi: terbuka</code> &nbsp;·&nbsp; <code>versi: 1.0.0</code> &nbsp;·&nbsp; <code>license: MIT</code> &nbsp;·&nbsp; <code>UNISMUH · Informatika</code>

<br/>

<kbd>Ctrl</kbd> + <kbd>V</kbd> ❌ &nbsp;&nbsp; <kbd>Seret&nbsp;&amp;&nbsp;lepas</kbd> ❌ &nbsp;&nbsp; <kbd>Ketik&nbsp;sendiri</kbd> ✅

</div>

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `~` Apa itu CodeUnical?

**`CodeUnical`** = `Code` + `Uni` + `ICAL`: tempat latihan dan ujian pemrograman berbasis web untuk kampus.

Mahasiswa mengetik jawabannya sendiri, mencobanya langsung di peramban, dan jawabannya tersimpan otomatis. Pengajar menilai
dengan kasus uji yang tidak pernah dilihat mahasiswa.

Repositori ini adalah **edisi terbuka**, ditulis terpisah dari awal supaya cara kerjanya mudah dipelajari. Bahasanya
JavaScript saja, dan bisa dipakai tanpa internet.

> **Server tidak pernah menjalankan kode mahasiswa.** Kode berjalan di sandbox peramban: tanpa jaringan, tanpa cookie, dan
> dihentikan bila melewati batas waktu. [Cara kerjanya](docs/SANDBOX.md).

<img src="docs/assets/kerjakan.png" width="100%" alt="Mengerjakan ujian: soal di kiri, editor dan hasil contoh di kanan" />

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `≠` Bedanya dengan versi asli

| | Edisi terbuka ini | Versi asli |
|---|---|---|
| **Kode** | Terbuka, di repositori ini | Privat |
| **Bahasa** | JavaScript | Beberapa bahasa |
| **Kode dijalankan di** | Peramban | Server |
| **Penilaian** | Dijalankan pengajar dari perambannya | Otomatis di server |
| **Pengawasan** | Tidak ada, selain pengingat untuk mengetik sendiri | Ada |
| **Data** | Satu berkas SQLite | Beberapa layanan data |

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `>` Fitur

| | Fitur | Deskripsi |
|:--:|---|---|
| `⌨️` | **Ketik sendiri** | Editor kecil dengan nomor baris dan indentasi, yang menolak tempel saat ujian |
| `⚡` | **Coba langsung** | Kode berjalan di sandbox peramban, dengan letak kesalahan dan `console.log` |
| `💾` | **Tahan putus** | Jawaban tersimpan otomatis dan menyusul saat koneksi kembali |
| `⏱️` | **Waktu dari server** | Jendela ujian dan jatah menit tiap orang. Yang terlambat ditolak |
| `🎯` | **Kasus tersembunyi** | Nilai dari semua kasus uji, dengan poin dan catatan manual bila perlu |
| `🔍` | **Kemiripan** | Perbandingan *winnowing*, ditampilkan berdampingan untuk ditinjau |
| `📚` | **Bank soal** | Empat belas soal siap salin untuk latihan |
| `📄` | **Nilai CSV** | Rumus yang disisipkan lewat nama dinetralkan sebelum dibuka di Excel |

<table>
<tr>
<td width="50%"><img src="docs/assets/penilaian.png" alt="Halaman penilaian dengan nilai tiap soal" /></td>
<td width="50%"><img src="docs/assets/kemiripan.png" alt="Dua jawaban berdampingan dengan baris yang mirip disorot" /></td>
</tr>
</table>

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `▶` Mulai Cepat

Cukup dengan Docker:

```bash
git clone https://github.com/muhammadrizalharis/CODEUNICAL-UNISMUH.git
cd CODEUNICAL-UNISMUH
./scripts/mulai.sh admin
```

Skrip itu membangun aplikasi, menunggu sampai siap, lalu meminta kata sandi untuk admin pertama.
Buka **http://localhost:8000**.

**Berisi data contoh:** satu kelas, tiga ujian, dan lima jawaban yang siap dinilai.

```bash
./scripts/mulai.sh --contoh   # kata sandi akunnya hanya ditampilkan sekali
```

**Pengembangan, tanpa Docker** (butuh Node.js 22.18 atau lebih baru)

```bash
./scripts/kembangkan.sh
```

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `⌘` Arsitektur

```mermaid
flowchart TB
    subgraph mhs["peramban mahasiswa"]
        ED["editor · draf"] --> SB1["sandbox · contoh saja"]
    end
    subgraph dosen["peramban pengajar"]
        NILAI["penilaian"] --> SB2["sandbox · semua kasus"]
    end
    subgraph stack["server"]
        API["node.js · akun · waktu · hak akses"]
        DB[("sqlite")]
    end
    ED <-->|"jawaban"| API
    NILAI <-->|"jawaban, kasus, nilai"| API
    API --> DB
    style stack fill:#0f172a,color:#e2e8f0,stroke:#4f46e5
    style mhs fill:#1e1b4b,color:#e2e8f0,stroke:#7c3aed
    style dosen fill:#1e1b4b,color:#e2e8f0,stroke:#7c3aed
```

Hasil dari peramban mahasiswa tidak dipakai untuk nilai, karena perambannya bisa ia ubah.
[Siapa yang dipercaya, dan mengapa](docs/PENILAIAN.md).

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `⚙` Tech Stack

<div align="center">

`TypeScript` &nbsp; `JavaScript` &nbsp; `Node.js` &nbsp; `SQLite`

`React` &nbsp; `Vite` &nbsp; `Tailwind CSS` &nbsp; `Docker` &nbsp; `Playwright`

</div>

Server hanya memakai pustaka bawaan Node.js. Tidak ada paket tambahan di image akhirnya.

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `☰` Dokumentasi

| Dokumen | Isi |
|---|---|
| [Panduan pengguna](docs/PANDUAN-PENGGUNA.md) | Untuk mahasiswa, pengajar, dan admin |
| [Sandbox](docs/SANDBOX.md) | Pagar di sekeliling kode, yang sudah dicoba, dan yang tidak dijaga |
| [Penilaian](docs/PENILAIAN.md) | Siapa yang dipercaya, cara menghitung nilai, dan kemiripan |
| [Arsitektur](docs/ARSITEKTUR.md) | Perjalanan sebuah jawaban dan alasan rancangannya |
| [API](docs/API.md) | Semua jalur API |
| [Keamanan](docs/KEAMANAN.md) | Yang dilindungi dan yang belum |
| [Pengaturan](docs/PENGATURAN.md) | Semua variabel lingkungan dan batas |
| [Pengembangan](docs/PENGEMBANGAN.md) | Menjalankan, menguji, dan mengubah kode |

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `⛁` Struktur

```text
sandbox/        naskah yang menjalankan kode di dalam peramban
bank/           bank soal beserta kuncinya
server/src/
  base/         akun, sesi, keamanan, basis data, dan peladen HTTP
  courses/      kelas dan kode gabung
  problems/     soal dan kasus uji
  exams/        ujian, jawaban, dan nilai
  similarity/   token dan winnowing
server/tests/   pengujian server
web/src/        tampilan React, editor, dan penyimpanan otomatis
web/tests/      pengujian editor dan penyimpanan otomatis
shared/         bentuk data yang dipakai server dan tampilan
e2e/            uji alur dan isolasi sandbox lewat peramban
contoh/         rekap nilai dan pengimpor soal dalam Python
scripts/        memasang, memeriksa, menyerang, dan mencadangkan
docs/           penjelasan rancangan dan API
```

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `!` Batasan Jujur

- Larangan tempel adalah **pengingat, bukan pengaman**. Orang yang paham peramban bisa melewatinya.
- Tidak ada pengawasan peserta di edisi ini. Ujian yang penting tetap butuh pengawas di ruangan.
- Pengajar harus membiarkan tabnya terbuka saat menilai.
- Kemiripan adalah alasan untuk membaca dua jawaban, bukan bukti kecurangan.
- Sandbox baru diuji di Chromium.

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `✓` Pengujian

```bash
./scripts/periksa.sh    # tipe, pengujian, dokumentasi API, dan dependensi
./scripts/uji-alur.sh   # percobaan serangan, alur lengkap, dan isolasi sandbox terhadap container
```

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `+` Berkontribusi

Laporan masalah, soal baru, dan perbaikan dipersilakan. Baca [`CONTRIBUTING.md`](CONTRIBUTING.md) terlebih dahulu.
Untuk celah keamanan, ikuti [`SECURITY.md`](SECURITY.md).

<img src="docs/assets/garis.svg" width="100%" alt="" />

## `§` Hak Cipta & Lisensi

| | |
|---|---|
| 🔓 **Kode di repositori ini** | Lisensi [MIT](LICENSE), bebas dipakai dan diubah. |
| 🔒 **Versi asli** | © 2026 Muhammad Rizal Haris. Privat, dan bukan bagian dari repositori ini. |
| 🏛️ **Nama, banner & logo** | CodeUnical dan UNISMUH Makassar tetap milik pemiliknya, tidak termasuk lisensi MIT. |

<div align="center">

<sub><code>ketik sendiri, pahami sendiri</code></sub>

**Pengembang** — Muhammad Rizal Haris

<sub>© 2026 Muhammad Rizal Haris · Rilis di bawah <a href="LICENSE">MIT License</a></sub>

</div>
