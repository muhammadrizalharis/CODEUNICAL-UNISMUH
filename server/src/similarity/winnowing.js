// @ts-check
/**
 * Winnowing: memilih sebagian kecil sidik dari sebuah teks sehingga potongan yang sama di dua teks pasti
 * meninggalkan sidik yang sama. Ditulis dari penjelasan di makalah Schleimer, Wilkerson, dan Aiken,
 * "Winnowing: Local Algorithms for Document Fingerprinting" (SIGMOD 2003).
 */
import { tokenize } from './tokens.js'

/** Banyaknya token dalam satu potongan. Yang lebih pendek terlalu umum untuk berarti. */
export const GRAM = 8
/** Dari tiap WINDOW potongan berurutan dipilih satu. Kesamaan sepanjang GRAM + WINDOW - 1 token pasti ketahuan. */
export const WINDOW = 5
/** Jawaban yang lebih pendek dari ini wajar bila mirip, jadi tidak dibandingkan. */
export const MIN_TOKENS = 30

/** FNV-1a 32 bit. @param {string} text */
function hash(text) {
  let value = 0x811c9dc5
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193)
  return value >>> 0
}

/** Sidik semua potongan, berurutan. @param {import('./tokens.js').Token[]} tokens */
function grams(tokens) {
  const kinds = tokens.map(({ kind }) => kind)
  return Array.from({ length: Math.max(0, kinds.length - GRAM + 1) }, (_, i) => hash(kinds.slice(i, i + GRAM).join(' ')))
}

/**
 * Sidik terkecil di tiap jendela. Letaknya tidak disimpan, karena yang dibandingkan hanya ada atau tidaknya.
 *
 * @param {number[]} hashes
 * @returns {Set<number>}
 */
export function winnow(hashes) {
  /** @type {Set<number>} */
  const chosen = new Set()
  const last = Math.max(0, hashes.length - WINDOW)
  for (let start = 0; start <= last && hashes.length; start++) chosen.add(Math.min(...hashes.slice(start, start + WINDOW)))
  return chosen
}

/**
 * @typedef {object} Prints
 * @property {Set<number>} chosen sidik hasil winnowing, tanpa yang berasal dari kode awal
 * @property {import('./tokens.js').Token[]} tokens
 */

/**
 * @param {string} code
 * @param {string} starter kode awal soal; potongan yang berasal dari sana tidak dihitung
 * @returns {Prints}
 */
export function fingerprint(code, starter) {
  const tokens = tokenize(code)
  const given = new Set(grams(tokenize(starter)))
  return { tokens, chosen: winnow(grams(tokens).filter((value) => !given.has(value))) }
}

/**
 * Bagian sidik masing-masing yang juga dimiliki yang lain. Jawaban pendek yang disalin ke jawaban panjang
 * menghasilkan dua angka yang jauh berbeda, jadi keduanya disimpan.
 *
 * @param {Prints} a
 * @param {Prints} b
 */
export function share(a, b) {
  const [small, large] = a.chosen.size < b.chosen.size ? [a, b] : [b, a]
  let common = 0
  for (const value of small.chosen) if (large.chosen.has(value)) common++
  return { first: common / Math.max(1, a.chosen.size), second: common / Math.max(1, b.chosen.size) }
}

/**
 * Baris di `a` yang potongannya juga ada di `b`, untuk disorot. Di sini semua potongan dipakai, bukan hanya
 * yang terpilih, supaya sorotannya tidak bolong-bolong.
 *
 * @param {Prints} a
 * @param {Prints} b
 * @param {string} starter
 */
export function sharedLines(a, b, starter) {
  const given = new Set(grams(tokenize(starter)))
  const others = new Set(grams(b.tokens))
  /** @type {Set<number>} */
  const lines = new Set()
  for (const [start, value] of grams(a.tokens).entries()) {
    if (given.has(value) || !others.has(value)) continue
    for (const { line } of a.tokens.slice(start, start + GRAM)) lines.add(line)
  }
  return [...lines].sort((x, y) => x - y)
}

/** Beri giliran ke permintaan lain, supaya server tidak macet saat kelasnya besar. */
export const giveWay = () => new Promise((resolve) => setImmediate(resolve))

/**
 * Bandingkan semua pasangan.
 *
 * @template {{ prints: Prints }} T
 * @param {T[]} answers
 */
export async function compareAll(answers) {
  /** @type {{ first: T, second: T, first_share: number, second_share: number }[]} */
  const pairs = []
  for (const [i, first] of answers.entries()) {
    for (const second of answers.slice(i + 1)) {
      const { first: first_share, second: second_share } = share(first.prints, second.prints)
      pairs.push({ first, second, first_share, second_share })
    }
    await giveWay()
  }
  return pairs.sort((a, b) => b.first_share + b.second_share - a.first_share - a.second_share)
}
