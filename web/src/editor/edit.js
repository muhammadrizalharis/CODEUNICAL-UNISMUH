// @ts-check
/**
 * Aturan mengetik di editor, terpisah dari tampilannya. Tiap fungsi menerima isi editor dan letak kursor, lalu
 * mengembalikan bagian mana yang diganti dengan apa.
 *
 * @typedef {{ text: string, start: number, end: number }} State isi dan bagian yang dipilih
 * @typedef {{ from: number, to: number, insert: string, start: number, end: number }} Change
 *   ganti `from..to` dengan `insert`, lalu pilih `start..end`
 */

const INDENT = '  '

/** @param {string} text @param {number} at */
const lineStart = (text, at) => text.lastIndexOf('\n', at - 1) + 1

/** @param {string} line */
const indentOf = (line) => /^[ \t]*/.exec(line)?.[0] ?? ''

/** Enter meneruskan indentasi baris ini, dan menambah satu tingkat setelah kurung pembuka. @param {State} state @returns {Change} */
export function enter({ text, start, end }) {
  const before = text.slice(lineStart(text, start), start)
  const indent = indentOf(before)
  const opens = /[{[(]\s*$/.test(before)
  const closes = opens && /^[ \t]*[}\])]/.test(text.slice(end))
  const insert = `\n${indent}${opens ? INDENT : ''}`
  const at = start + insert.length
  return { from: start, to: end, insert: closes ? `${insert}\n${indent}` : insert, start: at, end: at }
}

/** Kurung penutup di awal baris mundur satu tingkat. @param {State} state @param {string} bracket @returns {Change | null} */
export function closeBracket({ text, start, end }, bracket) {
  const from = lineStart(text, start)
  const before = text.slice(from, start)
  if (start !== end || before.trim() || !before) return null
  const insert = outdentLine(before) + bracket
  return { from, to: end, insert, start: from + insert.length, end: from + insert.length }
}

/** @param {string} line */
const outdentLine = (line) => line.replace(/^(\t| {1,2})/, '')

/**
 * Tab menyisipkan spasi. Bila beberapa baris dipilih, semuanya digeser. `back` untuk Shift+Tab.
 *
 * @param {State} state
 * @param {boolean} back
 * @returns {Change}
 */
export function tab({ text, start, end }, back) {
  if (!back && !text.slice(start, end).includes('\n')) {
    return { from: start, to: end, insert: INDENT, start: start + INDENT.length, end: start + INDENT.length }
  }
  const from = lineStart(text, start)
  // Baris terakhir yang hanya tersentuh di awalnya tidak ikut digeser.
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end
  const stop = text.indexOf('\n', last)
  const to = stop < 0 ? text.length : stop
  const lines = text.slice(from, to).split('\n')
  const moved = lines.map((line) => (back ? outdentLine(line) : line && INDENT + line))
  const insert = moved.join('\n')
  const firstShift = (moved[0]?.length ?? 0) - (lines[0]?.length ?? 0)
  const newStart = Math.max(from, start + firstShift)
  return { from, to, insert, start: newStart, end: Math.max(newStart, end + insert.length - (to - from)) }
}

/** Terapkan sebuah perubahan. Dipakai pengujian; di peramban ini dikerjakan oleh textarea supaya Ctrl+Z tetap berfungsi. @param {State} state @param {Change} change @returns {State} */
export const apply = ({ text }, { from, to, insert, start, end }) => ({ text: text.slice(0, from) + insert + text.slice(to), start, end })
