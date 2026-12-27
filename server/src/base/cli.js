// @ts-check
/** Perintah pengelolaan yang dijalankan dari terminal server. */
import { randomUUID } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, renameSync, rmSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { backup, DatabaseSync } from 'node:sqlite'
import { Writable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'
import { createUser, findByUsername, setPassword } from './accounts.ts'
import { record } from './audit.ts'
import { fullName, newPassword, username } from './routes/auth.ts'

const HELP = `Perintah:
  buat-admin NAMA_PENGGUNA ["Nama Lengkap"]   buat admin; kata sandi ditanyakan
  ganti-sandi NAMA_PENGGUNA                   ganti kata sandi dan akhiri semua sesinya
  cadangkan > BERKAS                          tulis salinan basis data ke keluaran
  pulihkan < BERKAS                           ganti basis data; hentikan aplikasinya lebih dulu`

async function askPassword() {
  const hidden = new Writable({ write: (_chunk, _encoding, done) => done() })
  if (process.stdin.isTTY) process.stderr.write('Kata sandi (minimal 10 huruf): ')
  const terminal = createInterface({ input: process.stdin, output: hidden, terminal: process.stdin.isTTY })
  for await (const line of terminal) {
    terminal.close()
    if (process.stdin.isTTY) process.stderr.write('\n')
    return newPassword.parse(line)
  }
  throw new Error('Kata sandi tidak diisi.')
}

/** @param {string} path */
function checkIntact(path) {
  const file = pathToFileURL(path)
  // Dibuka sebagai berkas yang tidak berubah, supaya tidak meninggalkan berkas -wal dan -shm.
  file.searchParams.set('immutable', '1')
  const copy = new DatabaseSync(file, { readOnly: true })
  try {
    if (copy.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok') throw new Error('Salinan basis data rusak.')
    copy.prepare('SELECT count(*) FROM users').get()
  } finally {
    copy.close()
  }
}

/** @param {string} path */
async function dump(path) {
  const copy = `${path}.${randomUUID()}`
  const source = new DatabaseSync(path)
  try {
    // Fitur backup SQLite menghasilkan salinan yang utuh walau aplikasi sedang menulis.
    await backup(source, copy)
    checkIntact(copy)
    await pipeline(createReadStream(copy), process.stdout, { end: false })
  } finally {
    source.close()
    rmSync(copy, { force: true })
  }
}

/** @param {string} path */
async function restore(path) {
  const incoming = `${path}.${randomUUID()}`
  try {
    await pipeline(process.stdin, createWriteStream(incoming, { mode: 0o600 }))
    checkIntact(incoming)
    for (const suffix of ['-wal', '-shm']) rmSync(path + suffix, { force: true })
    renameSync(incoming, path)
  } finally {
    rmSync(incoming, { force: true })
  }
}

/**
 * @param {import('./database.ts').Database} db
 * @param {string} name
 * @param {string} full
 */
async function createAdmin(db, name, full) {
  const login = username.parse(name)
  if (findByUsername(db, login)) throw new Error(`Akun ${login} sudah ada.`)
  await createUser(db, login, fullName.parse(full || login), await askPassword(), 'admin')
  record(db, '(terminal)', 'buat admin', login)
  console.error(`Admin ${login} dibuat.`)
}

/**
 * @param {import('./database.ts').Database} db
 * @param {string} name
 */
async function changePassword(db, name) {
  const user = findByUsername(db, username.parse(name))
  if (!user) throw new Error('Akun tidak ditemukan.')
  await setPassword(db, user.id, await askPassword())
  record(db, '(terminal)', 'ganti kata sandi', user.username)
  console.error(`Kata sandi ${user.username} diganti.`)
}

/**
 * @param {string} path
 * @param {() => import('./database.ts').Database} open
 */
async function run(path, open) {
  const [command, name, ...rest] = process.argv.slice(2)
  if (command === 'cadangkan' && existsSync(path)) return dump(path)
  if (command === 'pulihkan') return restore(path)
  if ((command !== 'buat-admin' && command !== 'ganti-sandi') || !name) throw new Error(HELP)
  const db = open()
  try {
    await (command === 'buat-admin' ? createAdmin(db, name, rest.join(' ')) : changePassword(db, name))
  } finally {
    db.close()
  }
}

/**
 * @param {string} path
 * @param {() => import('./database.ts').Database} open
 */
export async function runCli(path, open) {
  await run(path, open).catch((/** @type {Error} */ error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
