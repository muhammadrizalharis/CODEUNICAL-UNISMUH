/**
 * Tulis docs/API.md dari kode, supaya dokumentasinya tidak pernah tertinggal.
 *
 *   npm run api                  menulis
 *   npm run api -- --periksa     gagal bila berkasnya sudah usang
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { build } from '../server/src/app.ts'
import { loadSettings } from '../server/src/settings.ts'

const BERKAS = new URL('../docs/API.md', import.meta.url)

const PEMBUKA = `# API

> Berkas ini dibuat otomatis oleh \`scripts/tulis-api.js\`. Jangan disunting langsung.

- Semua jalur selain bertanda 🔓 butuh cookie sesi dari \`POST /api/auth/login\`. Tanda 🎓 berarti khusus pengajar dan
  admin, tanda 🛡️ khusus admin.
- Data disaring menurut pemiliknya. Milik orang lain dijawab 404, sama seperti yang tidak ada.
- Permintaan selain \`GET\` wajib menyertakan header \`X-Requested-With: codeunical\`, dan isinya dikirim sebagai JSON.
- Isian yang tidak dikenal ditolak. Kesalahan dikirim sebagai \`{"detail": "pesan"}\`.
- Bentuk jawabannya ada di \`shared/base.ts\` dan \`shared/api.ts\`. Contoh dari Python ada di \`contoh/rekap_nilai.py\`.
`

const KELOMPOK = [
  ['Sistem', /^\/api\/health/],
  ['Akun', /^\/api\/auth\//],
  ['Kelas', /^\/api\/courses(?!\/:id\/exams)/],
  ['Soal', /^\/api\/(problems|bank)/],
  ['Ujian', /^\/api\/(exams(?!\/:id\/similarity)|courses\/:id\/exams)/],
  ['Pengerjaan dan penilaian', /^\/api\/(attempts|results)/],
  ['Kemiripan', /^\/api\/exams\/:id\/similarity/],
  ['Pengelolaan', /^\/api\/manage\//],
]

const TANDA = { public: ' 🔓', user: '', teacher: ' 🎓', admin: ' 🛡️' }

function tulisJalur({ method, path, access, summary, query, body }) {
  const isian = Object.entries(query ?? body ?? {}).map(
    ([nama, { shape, required }]) => `| \`${nama}\` | ${shape.replaceAll('|', '\\|')} | ${required ? 'ya' : 'tidak'} |`,
  )
  const tabel = isian.length ? ['', '| Isian | Bentuk | Wajib |', '|---|---|---|', ...isian] : []
  return [`### \`${method} ${path}\`${TANDA[access]}`, '', summary, ...tabel, ''].join('\n')
}

function susun() {
  const app = build({ ...loadSettings({}), databasePath: ':memory:' })
  app.close()
  const bagian = KELOMPOK.map(([nama, pola]) => {
    const jalur = app.routes.filter(({ path }) => pola.test(path))
    return `## ${nama}\n\n${jalur.map(tulisJalur).join('\n')}`
  })
  const tercatat = app.routes.filter(({ path }) => KELOMPOK.some(([, pola]) => pola.test(path)))
  if (tercatat.length !== app.routes.length) throw new Error('Ada jalur yang belum masuk kelompok mana pun.')
  return [PEMBUKA, ...bagian].join('\n')
}

const isi = susun()
if (!process.argv.includes('--periksa')) writeFileSync(BERKAS, isi)
else if (readFileSync(BERKAS, 'utf8') !== isi) {
  console.error('docs/API.md sudah usang. Jalankan: npm run api')
  process.exitCode = 1
}
