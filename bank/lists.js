// @ts-check
/** Soal tentang array dan objek. */
import { problem } from './problem.js'

export const LISTS = [
  problem({
    title: 'Selisih suhu terbesar',
    name: 'selisihTerbesar',
    parameters: 'suhu',
    description: `
\`suhu\` adalah array berisi suhu harian. Tulis \`selisihTerbesar(suhu)\` yang mengembalikan perubahan terbesar antara
dua hari yang berurutan, tanpa memandang naik atau turun. Bila datanya kurang dari dua hari, kembalikan 0.`,
    solution: `
function selisihTerbesar(suhu) {
  let terbesar = 0
  for (let i = 1; i < suhu.length; i++) {
    terbesar = Math.max(terbesar, Math.abs(suhu[i] - suhu[i - 1]))
  }
  return terbesar
}`,
    examples: [[[[28, 31, 30]], 3], [[[27]], 0]],
    hidden: [[[[]], 0], [[[30, 30, 30]], 0], [[[33, 25, 26]], 8], [[[-2, 5, 1]], 7], [[[24.5, 26.75, 26]], 2.25]],
  }),
  problem({
    title: 'Hapus yang kembar',
    name: 'tanpaKembar',
    parameters: 'daftar',
    description: `
Tulis \`tanpaKembar(daftar)\` yang mengembalikan array baru tanpa isi yang berulang. Yang dipertahankan adalah
kemunculan pertama, dan urutannya tidak berubah. Array aslinya jangan diubah.`,
    solution: `
function tanpaKembar(daftar) {
  return daftar.filter((isi, i) => daftar.indexOf(isi) === i)
}`,
    examples: [[[[3, 1, 3, 2, 1]], [3, 1, 2]], [[['a', 'b', 'a']], ['a', 'b']]],
    hidden: [[[[]], []], [[[7]], [7]], [[[5, 5, 5, 5]], [5]], [[[1, '1', 1, '1']], [1, '1']], [[[0, false, 0, null]], [0, false, null]]],
  }),
  problem({
    title: 'Hitung suara',
    name: 'hitungSuara',
    parameters: 'suara',
    description: `
\`suara\` adalah array berisi nama calon, satu untuk tiap pemilih. Tulis \`hitungSuara(suara)\` yang mengembalikan objek
dengan nama calon sebagai kunci dan jumlah suaranya sebagai nilai. Suara berupa teks kosong tidak sah dan dilewati.`,
    solution: `
function hitungSuara(suara) {
  const hasil = {}
  for (const nama of suara) {
    if (nama !== '') hasil[nama] = (hasil[nama] ?? 0) + 1
  }
  return hasil
}`,
    examples: [[[['Tuti', 'Raka', 'Tuti']], { Tuti: 2, Raka: 1 }], [[[]], {}]],
    hidden: [[[['', '']], {}], [[['Raka', '', 'Raka', 'Raka']], { Raka: 3 }], [[['a', 'b', 'c', 'A']], { a: 1, b: 1, c: 1, A: 1 }]],
  }),
  problem({
    title: 'Gabung dua daftar terurut',
    name: 'gabungTerurut',
    parameters: 'a, b',
    description: `
\`a\` dan \`b\` adalah array bilangan yang sudah terurut dari kecil ke besar. Tulis \`gabungTerurut(a, b)\` yang
mengembalikan satu array terurut berisi semua bilangan dari keduanya, termasuk yang kembar.`,
    solution: `
function gabungTerurut(a, b) {
  const hasil = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (j >= b.length || (i < a.length && a[i] <= b[j])) hasil.push(a[i++])
    else hasil.push(b[j++])
  }
  return hasil
}`,
    examples: [[[[1, 4], [2, 3]], [1, 2, 3, 4]], [[[], [5]], [5]]],
    hidden: [[[[], []], []], [[[1, 1], [1]], [1, 1, 1]], [[[9, 10], [2, 100]], [2, 9, 10, 100]], [[[-5, 0], [-7, -6]], [-7, -6, -5, 0]]],
  }),
  problem({
    title: 'Cari letaknya',
    name: 'cariLetak',
    parameters: 'daftar, dicari',
    description: `
\`daftar\` adalah array bilangan berbeda yang terurut dari kecil ke besar. Tulis \`cariLetak(daftar, dicari)\` yang
mengembalikan letak \`dicari\`, dimulai dari 0. Bila tidak ada, kembalikan -1.

Coba kerjakan tanpa memeriksa isinya satu per satu.`,
    solution: `
function cariLetak(daftar, dicari) {
  let kiri = 0
  let kanan = daftar.length - 1
  while (kiri <= kanan) {
    const tengah = Math.floor((kiri + kanan) / 2)
    if (daftar[tengah] === dicari) return tengah
    if (daftar[tengah] < dicari) kiri = tengah + 1
    else kanan = tengah - 1
  }
  return -1
}`,
    examples: [[[[2, 5, 9, 14], 9], 2], [[[2, 5, 9, 14], 6], -1]],
    hidden: [[[[], 1], -1], [[[4], 4], 0], [[[4], 5], -1], [[[1, 3, 5, 7, 11, 13], 13], 5], [[[1, 3, 5, 7, 11, 13], 1], 0], [[[1, 3, 5, 7, 11, 13], 0], -1]],
  }),
  problem({
    title: 'Putar tabel',
    name: 'putarTabel',
    parameters: 'tabel',
    description: `
\`tabel\` adalah array berisi baris-baris, dan tiap baris adalah array dengan panjang yang sama. Tulis
\`putarTabel(tabel)\` yang mengembalikan tabel baru setelah diputar 90 derajat searah jarum jam.

Kolom pertama, dibaca dari bawah ke atas, menjadi baris pertama.`,
    solution: `
function putarTabel(tabel) {
  if (tabel.length === 0) return []
  return tabel[0].map((_, kolom) => tabel.map((baris) => baris[kolom]).reverse())
}`,
    examples: [[[[[1, 2], [3, 4]]], [[3, 1], [4, 2]]], [[[[1, 2, 3]]], [[1], [2], [3]]]],
    hidden: [[[[]], []], [[[['x']]], [['x']]], [[[[1], [2], [3]]], [[3, 2, 1]]], [[[[1, 2, 3], [4, 5, 6]]], [[4, 1], [5, 2], [6, 3]]]],
  }),
]
