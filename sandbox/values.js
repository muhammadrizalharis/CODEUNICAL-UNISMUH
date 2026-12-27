// @ts-check

/** Hasil yang lebih panjang dari ini dianggap salah, supaya peramban tidak macet menuliskannya. */
export const MAX_TEXT = 10_000

/**
 * Tulis sebuah nilai menjadi teks baku. Dua nilai dianggap sama bila teksnya sama.
 *
 * Urutan kunci objek tidak berpengaruh. Pecahan dibulatkan ke 12 angka penting, jadi 0.1 + 0.2 sama dengan 0.3.
 * NaN, undefined, dan Infinity punya teks sendiri, tidak berubah menjadi null seperti pada JSON.
 *
 * Fungsi ini harus berdiri sendiri: naskahnya ditempel apa adanya ke halaman sandbox oleh server/src/sandbox.js.
 *
 * @param {unknown} value
 * @param {number} max panjang teks yang masih diterima
 * @returns {string}
 */
export function writeValue(value, max) {
  /** @type {unknown[]} */
  const path = []
  let size = 0

  /** @param {string} text */
  function keep(text) {
    size += text.length
    if (size > max) throw new RangeError('Hasilnya terlalu panjang.')
    return text
  }

  /** @param {number} number */
  function writeNumber(number) {
    if (!Number.isFinite(number)) return String(number)
    // Ditambah 0 supaya -0 menjadi 0.
    return String((Number.isInteger(number) ? number : Number(number.toPrecision(12))) + 0)
  }

  /** @param {unknown} item @returns {string} */
  function write(item) {
    if (typeof item === 'number') return keep(writeNumber(item))
    if (typeof item === 'string') return keep(JSON.stringify(item))
    if (typeof item === 'bigint') return keep(`${item}n`)
    if (typeof item === 'function') return keep('[Function]')
    if (typeof item !== 'object' || item === null) return keep(String(item))
    if (path.includes(item)) throw new TypeError('Hasilnya memuat dirinya sendiri.')
    if (path.length >= 100) throw new RangeError('Hasilnya bersarang terlalu dalam.')
    path.push(item)
    const text = writeObject(item)
    path.pop()
    return text
  }

  /** @param {object} item */
  function writeObject(item) {
    const parts = []
    if (Array.isArray(item)) {
      for (let i = 0; i < item.length; i++) parts.push(write(item[i]))
      return `[${parts.join(', ')}]`
    }
    const prototype = Object.getPrototypeOf(item)
    if (prototype !== Object.prototype && prototype !== null) return keep(Object.prototype.toString.call(item))
    for (const [key, inner] of Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1))) {
      parts.push(`${keep(JSON.stringify(key))}: ${write(inner)}`)
    }
    return `{${parts.join(', ')}}`
  }

  return write(value)
}

/**
 * Teks baku dari teks JSON yang ditulis pengajar.
 *
 * @param {string} json
 */
export const writeJson = (json) => writeValue(JSON.parse(json), MAX_TEXT)
