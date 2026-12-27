// @ts-check
/** Memecah kode JavaScript menjadi token, tanpa spasi, komentar, dan hal lain yang mudah diganti. */

export const KEYWORDS = new Set((
  'await break case catch class const continue debugger default delete do else enum export extends false finally for ' +
  'function if implements import in instanceof interface let new null package private protected public return static ' +
  'super switch this throw true try typeof var void while with yield'
).split(' '))

// Urutannya penting: spasi dan komentar dulu, lalu teks, angka, nama, dan terakhir tanda baca.
const PATTERN = new RegExp([
  /\s+|\/\/[^\n]*|\/\*[^]*?(?:\*\/|$)/,
  /(?<text>`(?:\\[^]|[^\\`])*`?|"(?:\\.|[^\\"\n])*"?|'(?:\\.|[^\\'\n])*'?)/,
  /(?<number>\.?\d[\w.]*)/,
  /(?<name>[\p{L}$_][\p{L}\p{N}$_]*)/u,
  /(?<sign>=>|[=!]==?|[<>]=|&&|\|\||\?\?|\*\*|\+\+|--|[-+*\/%]=|\.\.\.|[^])/,
].map(({ source }) => source).join('|'), 'gu')

/**
 * @typedef {object} Token
 * @property {string} kind bentuk umum yang dibandingkan
 * @property {number} line nomor baris, mulai dari 1
 */

/**
 * Nama buatan sendiri disamakan, jadi mengganti nama variabel tidak mengubah hasilnya. Nama setelah titik seperti
 * `.push` dipertahankan, karena biasanya milik JavaScript.
 *
 * @param {string} name
 * @param {string | undefined} previous token sebelumnya
 */
function nameKind(name, previous) {
  if (previous === '.') return name
  if (name === 'const' || name === 'var') return 'let'
  return KEYWORDS.has(name) ? name : 'nama'
}

/**
 * @param {string} code
 * @returns {Token[]}
 */
export function tokenize(code) {
  /** @type {Token[]} */
  const tokens = []
  let line = 1
  for (const { 0: whole, groups = {} } of code.matchAll(PATTERN)) {
    const { text, number, name, sign } = groups
    const kind = text !== undefined ? 'teks'
      : number !== undefined ? 'angka'
        : name !== undefined ? nameKind(name, tokens.at(-1)?.kind)
          : sign
    // Titik koma boleh ada atau tidak di JavaScript, jadi tidak dihitung.
    if (kind !== undefined && kind !== ';') tokens.push({ kind, line })
    for (const letter of whole) if (letter === '\n') line++
  }
  return tokens
}
