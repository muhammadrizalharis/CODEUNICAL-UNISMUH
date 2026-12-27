/**
 * Seberapa baik angka kemiripan memisahkan salinan dari jawaban yang memang ditulis sendiri-sendiri?
 * Hasilnya dipakai di docs/PENILAIAN.md. Jalankan: npm run ukur
 */
import { BANK } from '../../bank/index.js'
import { DIGITS, VOTES, WORDS } from '../src/demo/answers.js'
import { fingerprint, share } from '../src/similarity/winnowing.js'

const rename = (code) => code.replace(/\b(hasil|jumlah|sisa|kata|nama|suara|kalimat|teks|daftar|langkah|tumpukan|jam)\b/g, (name) => `${name}Baru`)
const comments = (code) => code.replaceAll('\n', ' // catatan\n').replace(/^(\s*)(let|const) /gm, '$1/* siapkan */ $2 ')
const spread = (code) => code.replace(/\{\n/g, '{\n  console.log("mulai")\n').replace(/return /, 'const selesai = true\n  return ')
const loops = (code) => code.replace(/for \(let (\w) = (\w+); ([^;]+); \1\+\+\) \{([^]*?)\n( *)\}/g, 'let $1 = $2\n$5while ($3) {$4\n$5$1++\n$5}')

const originals = [...BANK.map(({ solution }) => solution), WORDS[0], WORDS[4], VOTES[0], VOTES[3], DIGITS[1]]
const average = (a, b) => {
  const { first, second } = share(fingerprint(a, ''), fingerprint(b, ''))
  return (first + second) / 2
}

/** Pasangan jawaban berbeda untuk soal yang sama. */
const independent = [WORDS, VOTES, DIGITS].flatMap((answers) => {
  // Yang kedua adalah salinan yang pertama pada dua soal pertama, jadi tidak ikut.
  const own = answers.filter((code, i) => code && (answers === DIGITS || i !== 1))
  return own.flatMap((a, i) => own.slice(i + 1).map((b) => average(a, b)))
})

const groups = {
  'nama variabel diganti': originals.map((code) => average(code, rename(code))),
  'komentar disisipkan': originals.map((code) => average(code, comments(code))),
  'baris tambahan disisipkan': originals.map((code) => average(code, spread(code))),
  'for diubah menjadi while': originals.filter((code) => loops(code) !== code).map((code) => average(code, loops(code))),
  'ditulis sendiri-sendiri': independent,
}

const percent = (value) => `${Math.round(value * 100)}%`.padStart(5)
console.log('perubahan'.padEnd(28), 'pasangan', 'terendah', 'tengah', 'tertinggi')
for (const [name, values] of Object.entries(groups)) {
  values.sort((a, b) => a - b)
  console.log(name.padEnd(28), String(values.length).padStart(8), percent(values[0]).padStart(8), percent(values[values.length >> 1]).padStart(6), percent(values.at(-1)).padStart(9))
}
