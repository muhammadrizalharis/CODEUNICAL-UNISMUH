// @ts-check
/**
 * Isi basis data dengan contoh: satu admin, satu pengajar, enam mahasiswa karangan, dan tiga ujian. Ujian yang
 * sudah selesai sengaja belum dinilai, karena menilai berarti menjalankan kode, dan itu hanya terjadi di peramban.
 */
import { randomBytes } from 'node:crypto'
import { BANK } from '../../../bank/index.js'
import { openDatabase } from '../app.ts'
import { createUser, findByUsername } from '../base/accounts.ts'
import { createCourse, joinCourse } from '../courses/courses.ts'
import { createExam } from '../exams/exams.ts'
import { createProblem } from '../problems/problems.ts'
import { loadSettings } from '../settings.ts'
import { DIGITS, VOTES, WORDS } from './answers.js'

const HOUR = 3_600_000
const DAY = 24 * HOUR

/** @type {[username: string, name: string, role: import('../../../shared/base.ts').Role][]} */
const PEOPLE = [
  ['ratna-demo', 'Ratna Dewi', 'admin'],
  ['bayu-demo', 'Bayu Pranata', 'teacher'],
  ['citra-demo', 'Citra Maharani', 'student'],
  ['dimas-demo', 'Dimas Saputra', 'student'],
  ['eka-demo', 'Eka Putri', 'student'],
  ['fajar-demo', 'Fajar Nugroho', 'student'],
  ['gita-demo', 'Gita Lestari', 'student'],
  ['hendra-demo', 'Hendra Wijaya', 'student'],
]

const db = openDatabase(loadSettings().databasePath)
if (PEOPLE.some(([username]) => findByUsername(db, username))) {
  console.error('Data contoh sudah ada.')
  process.exit(1)
}

console.log('Akun contoh. Kata sandinya hanya ditampilkan sekali:\n')
/** @type {number[]} */
const ids = []
for (const [username, name, role] of PEOPLE) {
  const password = randomBytes(12).toString('base64url')
  ids.push((await createUser(db, username, name, password, role)).id)
  console.log(username.padEnd(12), password)
}
const [, teacherId = 0, ...studentIds] = ids

const course = createCourse(db, teacherId, 'Dasar Pemrograman A')
for (const id of studentIds) joinCourse(db, id, course.code ?? '')
const problems = new Map(BANK.map((item) => [item.function_name, createProblem(db, teacherId, item).id]))

/**
 * @param {string} title
 * @param {'practice' | 'exam'} kind
 * @param {[starts: number, ends: number]} times jarak dari sekarang, dalam milidetik
 * @param {number | null} minutes
 * @param {string[]} names nama fungsi dari soal yang dipakai
 */
function addExam(title, kind, [starts, ends], minutes, names) {
  return createExam(db, course.id, teacherId, {
    title,
    kind,
    minutes,
    starts_at: Date.now() + starts,
    ends_at: Date.now() + ends,
    problems: names.map((name) => ({ problem_id: problems.get(name) ?? 0, points: name === 'jumlahAngka' ? 20 : 40 })),
  })
}

addExam('Latihan mandiri', 'practice', [-3 * DAY, 14 * DAY], null, ['ongkosParkir', 'palindrom', 'tanpaKembar', 'daftarPrima'])
addExam('Ujian susulan', 'exam', [-HOUR, 7 * DAY], 45, ['selisihTerbesar', 'kurungSeimbang'])
const finished = addExam('Ujian tengah semester', 'exam', [-DAY - 2 * HOUR, -DAY], 90, ['kataTerpanjang', 'hitungSuara', 'jumlahAngka'])

// Hendra tidak ikut, dan Gita kehabisan waktu.
for (const [i, userId] of studentIds.slice(0, WORDS.length).entries()) {
  const started = Date.now() - DAY - 2 * HOUR + i * 60_000
  const submitted = i === 4 ? null : started + (50 + i * 7) * 60_000
  const attemptId = db.insert('INSERT INTO attempts (exam_id, user_id, started_at, submitted_at) VALUES (?, ?, ?, ?)', finished, userId, started, submitted)
  for (const [name, answers] of /** @type {const} */ ([['kataTerpanjang', WORDS], ['hitungSuara', VOTES], ['jumlahAngka', DIGITS]])) {
    const code = answers[i]
    if (code) {
      db.run('INSERT INTO answers (attempt_id, problem_id, code, version, saved_at) VALUES (?, ?, ?, 1, ?)',
        attemptId, problems.get(name) ?? 0, code, started + 40 * 60_000)
    }
  }
}
db.close()
