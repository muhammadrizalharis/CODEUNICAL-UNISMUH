/** Pengerjaan mahasiswa: mulai, menyimpan jawaban, dan mengumpulkan. Waktunya selalu memakai jam server. */
import type { Attempt, AttemptProblem, ExamKind, Result, Saved, Score } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import { examples } from '../problems/problems.ts'
import { deadlineOf, findExam, isOpen, type Timing } from './exams.ts'
import { cellsOf, scoreOf, totalOf } from './scores.ts'

interface AttemptRow extends Timing {
  id: number
  exam_id: number
  title: string
  course: string
  kind: ExamKind
  published_at: number | null
}

// Anggota yang dikeluarkan dari kelas tidak bisa membuka pengerjaannya lagi.
const SELECT = `
  SELECT a.id, a.exam_id, a.started_at, a.submitted_at, e.title, e.kind, e.ends_at, e.minutes, e.published_at, c.name AS course
  FROM attempts a JOIN exams e ON e.id = a.exam_id JOIN courses c ON c.id = e.course_id
  JOIN members m ON m.course_id = c.id AND m.user_id = a.user_id`

/** Pengerjaan milik sendiri. Milik orang lain dijawab sama seperti yang tidak ada. */
function ownAttempt(db: Database, id: number, userId: number): AttemptRow {
  const row = db.get<AttemptRow>(`${SELECT} WHERE a.id = ? AND a.user_id = ?`, id, userId)
  if (!row) throw new HttpError(404, 'Pengerjaan tidak ditemukan.')
  return row
}

export function startAttempt(db: Database, examId: number, userId: number): number {
  const exam = findExam(db, examId, userId)
  if (exam.mine) throw new HttpError(403, 'Pengajar tidak mengerjakan ujiannya sendiri.')
  if (exam.attempt) return exam.attempt.id
  if (exam.state === 'upcoming') throw new HttpError(403, 'Ujian belum dimulai.')
  if (exam.state === 'closed') throw new HttpError(403, 'Ujian sudah ditutup.')
  return db.insert('INSERT INTO attempts (exam_id, user_id, started_at) VALUES (?, ?, ?)', examId, userId, Date.now())
}

function problemsOf(db: Database, attempt: AttemptRow): AttemptProblem[] {
  const scores = attempt.published_at === null
    ? new Map<number, Score>()
    : new Map(cellsOf(db, attempt.id).map((cell) => [cell.problem_id, scoreOf(cell)]))
  return db.all<Omit<AttemptProblem, 'examples' | 'score'>>(
    `SELECT p.id, p.title, p.description, p.function_name, p.starter, x.max AS points,
            coalesce(x.code, p.starter) AS code, x.version
     FROM cells x JOIN problems p ON p.id = x.problem_id WHERE x.attempt_id = ? ORDER BY x.position`,
    attempt.id,
  ).map((problem) => ({ ...problem, examples: examples(db, problem.id), score: scores.get(problem.id) ?? null }))
}

export function readAttempt(db: Database, id: number, userId: number): Attempt {
  const row = ownAttempt(db, id, userId)
  return {
    id,
    title: row.title,
    course: row.course,
    kind: row.kind,
    now: Date.now(),
    deadline: deadlineOf(row),
    open: isOpen(row),
    submitted: row.submitted_at !== null,
    published: row.published_at !== null,
    problems: problemsOf(db, row),
  }
}

function requireOpen(attempt: AttemptRow): void {
  if (attempt.submitted_at !== null) throw new HttpError(403, 'Jawaban sudah dikumpulkan.')
  if (!isOpen(attempt)) throw new HttpError(403, 'Waktu sudah habis. Yang dinilai adalah jawaban terakhir yang tersimpan.')
}

/**
 * `version` adalah versi yang terakhir dilihat pengirim. Bila di server sudah lebih baru, artinya ada tab
 * atau perangkat lain yang menyimpan, dan jawaban itu tidak ditimpa diam-diam.
 */
export function saveAnswer(db: Database, id: number, userId: number, problemId: number, code: string, version: number): Saved {
  const attempt = ownAttempt(db, id, userId)
  requireOpen(attempt)
  return db.transaction(() => {
    const cell = db.get<{ code: string | null; version: number }>(
      'SELECT code, version FROM cells WHERE attempt_id = ? AND problem_id = ?', id, problemId,
    )
    if (!cell) throw new HttpError(404, 'Soal itu tidak ada di ujian ini.')
    // Isinya sudah sama: kiriman sebelumnya sampai, hanya jawabannya yang hilang di jalan.
    if (cell.code === code) return { version: cell.version }
    if (cell.version !== version) throw new HttpError(409, 'Jawaban ini sudah diubah di tab atau perangkat lain.')
    db.run(
      `INSERT INTO answers (attempt_id, problem_id, code, version, saved_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (attempt_id, problem_id) DO UPDATE SET code = excluded.code, version = excluded.version, saved_at = excluded.saved_at`,
      id, problemId, code, version + 1, Date.now(),
    )
    return { version: version + 1 }
  })
}

export function submitAttempt(db: Database, id: number, userId: number): string {
  const attempt = ownAttempt(db, id, userId)
  requireOpen(attempt)
  db.run('UPDATE attempts SET submitted_at = ? WHERE id = ?', Date.now(), id)
  return attempt.title
}

/** Pengerjaan yang sudah selesai beserta nilainya, bila sudah diumumkan. */
export function listResults(db: Database, userId: number): Result[] {
  return db.all<AttemptRow>(`${SELECT} WHERE a.user_id = ? ORDER BY a.started_at DESC`, userId)
    .filter((row) => !isOpen(row))
    .map((row) => {
      const cells = cellsOf(db, row.id)
      return {
        attempt_id: row.id,
        title: row.title,
        course: row.course,
        kind: row.kind,
        finished_at: row.submitted_at ?? deadlineOf(row),
        points: row.published_at === null ? null : totalOf(cells.map(scoreOf)),
        max: cells.reduce((sum, { max }) => sum + max, 0),
      }
    })
}
