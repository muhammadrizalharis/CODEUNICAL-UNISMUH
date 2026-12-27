import type { ReactNode } from 'react'
import type { User } from '../../../shared/base.ts'
import { PageBody } from '../base/Shell.tsx'
import { Card } from '../base/ui.tsx'

type Topic = [title: string, body: ReactNode]

const EVERYONE: Topic[] = [
  ['Di mana kode dijalankan?', <>
    Di peramban ini, di dalam ruang terpisah yang tidak bisa membuka jaringan, cookie, atau halaman ini. Server tidak pernah menjalankan
    kode. Kode yang tidak selesai dalam 2 detik dihentikan.
  </>],
  ['Papan ketik di editor', <>
    Tab dan Shift+Tab menggeser baris. Enter meneruskan indentasi. Untuk keluar dari editor, tekan Esc lalu Tab.
  </>],
  ['Mengapa hasil saya "Belum cocok" padahal terlihat sama?', <>
    Hasil fungsi dibandingkan, bukan yang dicetak dengan <code>console.log</code>. Teks <code>"3"</code> berbeda dengan angka{' '}
    <code>3</code>. Fungsi tanpa <code>return</code> menghasilkan <code>undefined</code>.
  </>],
]

const STUDENT: Topic[] = [
  ['Bila koneksi putus saat ujian', <>
    Tetaplah mengetik dan jangan tutup tabnya. Jawaban disimpan di peramban, lalu dikirim sendiri saat tersambung lagi. Yang tiba setelah
    waktu habis ditolak, jadi segera cari koneksi.
  </>],
  ['Apakah lulus semua contoh berarti nilai penuh?', <>
    Belum tentu. Pengajar menjalankan ulang jawaban Anda dengan kasus lain yang tidak ditampilkan. Nilainya muncul di <b>Hasil</b> setelah
    diumumkan.
  </>],
  ['Mengapa tidak bisa menempel?', <>
    Saat ujian, editor menolak tempel supaya Anda mengetik sendiri. Di latihan, tempel boleh.
  </>],
]

const TEACHER: Topic[] = [
  ['Urutan kerja', <>
    Siapkan soal, buat kelas, bagikan kode gabung, lalu buat ujian dari halaman kelas. Setelah ditutup, buka <b>Penilaian</b>, tekan{' '}
    <b>Nilai</b>, periksa hasilnya, lalu umumkan.
  </>],
  ['Mengapa menilai harus dari peramban saya?', <>
    Hasil dari peramban mahasiswa bisa dipalsukan. Jadi yang dihitung hanya hasil menjalankan ulang jawaban mereka di sandbox peramban
    Anda. Biarkan tabnya terbuka sampai selesai.
  </>],
  ['Seberapa kuat larangan tempel?', <>
    Hanya pengingat. Orang yang paham peramban bisa melewatinya. Untuk ujian yang penting, tetap awasi ruangannya.
  </>],
  ['Membaca halaman Kemiripan', <>
    Angka tinggi berarti dua jawaban punya banyak potongan yang sama setelah nama variabelnya diabaikan. Itu alasan untuk membaca
    keduanya, bukan bukti kecurangan.
  </>],
]

export function Help({ user }: { user: User }) {
  const topics = [...(user.role === 'student' ? STUDENT : TEACHER), ...EVERYONE]
  return (
    <PageBody title="Bantuan">
      {topics.map(([title, body]) => (
        <Card key={title} title={title}>
          <p className="max-w-prose leading-relaxed [&_code]:rounded-sm [&_code]:bg-raised [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em]">{body}</p>
        </Card>
      ))}
    </PageBody>
  )
}
