// @ts-check
/** Soal tentang bilangan dan perulangan. */
import { problem } from './problem.js'

export const NUMBERS = [
  problem({
    title: 'Ongkos parkir',
    name: 'ongkosParkir',
    parameters: 'menit',
    description: `
Sebuah tempat parkir memungut 3000 rupiah untuk satu jam pertama, lalu 2000 rupiah untuk tiap jam berikutnya.
Jam yang belum penuh dihitung satu jam. Dalam sehari ongkosnya paling mahal 15000 rupiah.

Tulis \`ongkosParkir(menit)\` yang mengembalikan ongkosnya. \`menit\` adalah bilangan bulat dari 1 sampai 1440.`,
    solution: `
function ongkosParkir(menit) {
  const jam = Math.ceil(menit / 60)
  return Math.min(15000, 3000 + (jam - 1) * 2000)
}`,
    examples: [[[45], 3000], [[61], 5000]],
    hidden: [[[1], 3000], [[60], 3000], [[120], 5000], [[121], 7000], [[420], 15000], [[421], 15000], [[1440], 15000]],
  }),
  problem({
    title: 'Jumlah angka',
    name: 'jumlahAngka',
    parameters: 'n',
    description: `
Tulis \`jumlahAngka(n)\` yang menjumlahkan semua angka penyusun bilangan bulat \`n\`.
Tanda minus diabaikan. Misalnya 407 menghasilkan 4 + 0 + 7 = 11.`,
    solution: `
function jumlahAngka(n) {
  let sisa = Math.abs(n)
  let jumlah = 0
  while (sisa > 0) {
    jumlah += sisa % 10
    sisa = Math.floor(sisa / 10)
  }
  return jumlah
}`,
    examples: [[[407], 11], [[-25], 7]],
    hidden: [[[0], 0], [[9], 9], [[1000000], 1], [[-99999], 45], [[123456789], 45]],
  }),
  problem({
    title: 'Bilangan prima sampai batas',
    name: 'daftarPrima',
    parameters: 'batas',
    description: `
Tulis \`daftarPrima(batas)\` yang mengembalikan array berisi semua bilangan prima dari 2 sampai \`batas\`, termasuk
\`batas\` bila ia prima. Urutannya dari kecil ke besar. Bila tidak ada, kembalikan array kosong.

\`batas\` paling besar 100000, jadi cara yang memeriksa semua pembagi akan melewati batas waktu.`,
    solution: `
function daftarPrima(batas) {
  const coret = new Uint8Array(batas + 1)
  const hasil = []
  for (let i = 2; i <= batas; i++) {
    if (coret[i]) continue
    hasil.push(i)
    for (let j = i * i; j <= batas; j += i) coret[j] = 1
  }
  return hasil
}`,
    examples: [[[10], [2, 3, 5, 7]], [[1], []]],
    hidden: [[[0], []], [[2], [2]], [[30], [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]], [[25], [2, 3, 5, 7, 11, 13, 17, 19, 23]]],
  }),
  problem({
    title: 'Langkah menuju satu',
    name: 'langkahKeSatu',
    parameters: 'n',
    description: `
Mulai dari bilangan bulat positif \`n\`. Bila genap, bagi dua. Bila ganjil, kalikan tiga lalu tambah satu.
Ulangi sampai menjadi 1.

Tulis \`langkahKeSatu(n)\` yang mengembalikan banyaknya langkah. Untuk n = 6 urutannya 6, 3, 10, 5, 16, 8, 4, 2, 1,
jadi jawabannya 8.`,
    solution: `
function langkahKeSatu(n) {
  let langkah = 0
  while (n !== 1) {
    n = n % 2 === 0 ? n / 2 : n * 3 + 1
    langkah++
  }
  return langkah
}`,
    examples: [[[6], 8], [[1], 0]],
    hidden: [[[2], 1], [[7], 16], [[27], 111], [[1024], 10], [[837799], 524]],
  }),
]
