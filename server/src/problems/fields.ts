/** Isian soal dan kasus ujinya. */
import { code, FieldError, listOf, prose, text, toggle, type Field } from '../base/fields.ts'
import { KEYWORDS } from '../similarity/tokens.js'

export const MAX_CODE = 10_000

/** Teks JSON. Isinya hanya diperiksa; menjalankan kode adalah urusan sandbox di peramban. */
function jsonText(label: string, array: boolean): Field<string> {
  const base = prose(label, { max: 1500 })
  return {
    shape: array ? 'teks JSON berupa array' : 'teks JSON',
    required: true,
    parse(value) {
      const body = base.parse(value)
      let parsed: unknown
      try {
        parsed = JSON.parse(body)
      } catch {
        throw new FieldError(`${label} harus JSON yang benar, misalnya ${array ? '[3, "halo"]' : '"halo"'}.`)
      }
      if (array && !Array.isArray(parsed)) throw new FieldError(`${label} harus array, misalnya [3, 4] untuk f(3, 4).`)
      return body
    },
  }
}

const identifier = text('Nama fungsi', {
  max: 40,
  pattern: /^[A-Za-z_$][\w$]*$/,
  rule: 'Nama fungsi hanya boleh huruf, angka, _ dan $, dan tidak diawali angka.',
})

const functionName: Field<string> = {
  ...identifier,
  parse(value) {
    const name = identifier.parse(value)
    if (KEYWORDS.has(name)) throw new FieldError(`"${name}" adalah kata khusus JavaScript. Pilih nama lain.`)
    return name
  },
}

export const problemFields = {
  title: text('Judul soal', { min: 3, max: 100 }),
  description: prose('Deskripsi', { max: 8000 }),
  function_name: functionName,
  starter: code('Kode awal', 4000),
  solution: code('Jawaban pengajar', MAX_CODE),
  cases: listOf('Kasus uji', { args: jsonText('Masukan', true), expected: jsonText('Hasil', false), hidden: toggle('Tersembunyi') }, 1, 30),
}
