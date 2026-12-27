// @ts-check
/** Soal tentang teks. */
import { problem } from './problem.js'

export const TEXTS = [
  problem({
    title: 'Kata terpanjang',
    name: 'kataTerpanjang',
    parameters: 'kalimat',
    description: `
Tulis \`kataTerpanjang(kalimat)\` yang mengembalikan kata paling panjang. Kata dipisahkan oleh satu spasi atau lebih.
Bila ada yang sama panjang, kembalikan yang muncul lebih dulu. Kalimat kosong menghasilkan teks kosong.`,
    solution: `
function kataTerpanjang(kalimat) {
  let terpanjang = ''
  for (const kata of kalimat.split(' ')) {
    if (kata.length > terpanjang.length) terpanjang = kata
  }
  return terpanjang
}`,
    examples: [[['angin laut bertiup kencang'], 'bertiup'], [['satu dua enam'], 'satu']],
    hidden: [[[''], ''], [['   '], ''], [['perahu'], 'perahu'], [['a  bb   ccc bbb'], 'ccc'], [['di pelabuhan  kapal bersandar'], 'pelabuhan']],
  }),
  problem({
    title: 'Palindrom',
    name: 'palindrom',
    parameters: 'teks',
    description: `
Sebuah teks disebut palindrom bila dibaca dari depan dan dari belakang sama. Huruf besar dan kecil dianggap sama,
dan semua yang bukan huruf atau angka diabaikan.

Tulis \`palindrom(teks)\` yang mengembalikan \`true\` atau \`false\`. Teks tanpa huruf dan angka dianggap palindrom.`,
    solution: `
function palindrom(teks) {
  const bersih = teks.toLowerCase().replace(/[^a-z0-9]/g, '')
  return bersih === [...bersih].reverse().join('')
}`,
    examples: [[['Kasur ini rusak'], true], [['Makassar'], false]],
    hidden: [[[''], true], [['?!'], true], [['Katak'], true], [['12 21'], true], [['12 31'], false], [['Ibu Ratna antar ubi.'], true]],
  }),
  problem({
    title: 'Padatkan teks',
    name: 'padatkan',
    parameters: 'teks',
    description: `
Tulis \`padatkan(teks)\` yang mengganti huruf yang berulang berturut-turut dengan huruf itu diikuti banyaknya.
Huruf yang hanya muncul sekali ditulis tanpa angka. Misalnya \`aaabcc\` menjadi \`a3bc2\`.`,
    solution: `
function padatkan(teks) {
  let hasil = ''
  let i = 0
  while (i < teks.length) {
    let j = i
    while (j < teks.length && teks[j] === teks[i]) j++
    hasil += teks[i] + (j - i > 1 ? j - i : '')
    i = j
  }
  return hasil
}`,
    examples: [[['aaabcc'], 'a3bc2'], [['abc'], 'abc']],
    hidden: [[[''], ''], [['z'], 'z'], [['zzzzzzzzzzzz'], 'z12'], [['aabbaa'], 'a2b2a2'], [['AAaa'], 'A2a2'], [['  -'], ' 2-']],
  }),
  problem({
    title: 'Kurung seimbang',
    name: 'kurungSeimbang',
    parameters: 'teks',
    description: `
Tulis \`kurungSeimbang(teks)\` yang memeriksa apakah semua kurung \`()\`, \`[]\`, dan \`{}\` dibuka dan ditutup dengan
urutan yang benar. Huruf lain diabaikan. Kembalikan \`true\` atau \`false\`.`,
    solution: `
function kurungSeimbang(teks) {
  const pasangan = { ')': '(', ']': '[', '}': '{' }
  const tumpukan = []
  for (const huruf of teks) {
    if ('([{'.includes(huruf)) tumpukan.push(huruf)
    else if (huruf in pasangan && tumpukan.pop() !== pasangan[huruf]) return false
  }
  return tumpukan.length === 0
}`,
    examples: [[['a[(b + c) * d]'], true], [['(]'], false]],
    hidden: [[[''], true], [['tanpa kurung'], true], [['(('], false], [['())('], false], [['{[()()]}'], true], [['([)]'], false], [[']'], false]],
  }),
]
