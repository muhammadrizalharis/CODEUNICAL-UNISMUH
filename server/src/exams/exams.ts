/** Ujian dan latihan: jendela waktu, daftar soal, dan siapa yang boleh melihatnya. */
import type { Exam, ExamDetail, ExamInput, ExamProblem, ExamState } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'

interface ExamRow extends Omit<Exam, 'mine' | 'state' | 'published' | 'attempt' | 'waiting'> {
  teacher_id: number
  published_at: number | null
}

export interface Timing {
  started_at: number
  submitted_at: number | null
  ends_at: number
  minutes: number | null
}

/** Batas akhir seseorang: saat ujian ditutup, atau lebih cepat bila jatah menitnya habis duluan. */
export function deadlineOf({ started_at, ends_at, minutes }: Timing): number {
  return minutes === null ? ends_at : Math.min(ends_at, started_at + minutes * 60_000)
}

export const isOpen = (timing: Timing) => timing.submitted_at === null && Date.now() <= deadlineOf(timing)

const stateOf = ({ starts_at, ends_at }: ExamRow): ExamState =>
  Date.now() < starts_at ? 'upcoming' : Date.now() <= ends_at ? 'open' : 'closed'

const SELECT = `
  SELECT e.id, e.course_id, c.name AS course, c.teacher_id, e.title, e.kind, e.starts_at, e.ends_at, e.minutes, e.published_at,
         (SELECT count(*) FROM exam_problems p WHERE p.exam_id = e.id) AS problem_count,
         (SELECT total(p.points) FROM exam_problems p WHERE p.exam_id = e.id) AS points
  FROM exams e JOIN courses c ON c.id = e.course_id`

/** Yang mengajar kelasnya, atau anggota kelasnya. */
const VISIBLE = '(c.teacher_id = ? OR c.id IN (SELECT course_id FROM members WHERE user_id = ?))'

/** Pengerjaan yang sudah selesai tetapi masih punya soal yang belum dinilai atau nilainya usang. */
function countWaiting(db: Database, exam: ExamRow): number {
  return db.all<{ started_at: number; submitted_at: number | null }>(
    `SELECT a.started_at, a.submitted_at FROM attempts a
     WHERE a.exam_id = ? AND EXISTS (SELECT 1 FROM cells x WHERE x.attempt_id = a.id AND (NOT x.graded OR x.stale))`,
    exam.id,
  ).filter((attempt) => !isOpen({ ...attempt, ends_at: exam.ends_at, minutes: exam.minutes })).length
}

function show(db: Database, row: ExamRow, userId: number): Exam {
  const { teacher_id, published_at, ...exam } = row
  const mine = teacher_id === userId
  const attempt = db.get<{ id: number; started_at: number; submitted_at: number | null }>(
    'SELECT id, started_at, submitted_at FROM attempts WHERE exam_id = ? AND user_id = ?', row.id, userId,
  )
  return {
    ...exam,
    mine,
    state: stateOf(row),
    published: published_at !== null,
    attempt: attempt ? { id: attempt.id, open: isOpen({ ...attempt, ends_at: row.ends_at, minutes: row.minutes }) } : null,
    waiting: mine ? countWaiting(db, row) : 0,
  }
}

/** Ujian di kelas yang diajar atau diikuti. `courseId` membatasinya ke satu kelas. */
export function listExams(db: Database, userId: number, courseId: number | null = null): Exam[] {
  return db.all<ExamRow>(
    `${SELECT} WHERE ${VISIBLE} AND (? IS NULL OR c.id = ?) ORDER BY e.starts_at DESC, e.id DESC`, userId, userId, courseId, courseId,
  ).map((row) => show(db, row, userId))
}

const missing = () => new HttpError(404, 'Ujian tidak ditemukan.')

export function findExam(db: Database, id: number, userId: number): Exam {
  const row = db.get<ExamRow>(`${SELECT} WHERE e.id = ? AND ${VISIBLE}`, id, userId, userId)
  if (!row) throw missing()
  return show(db, row, userId)
}

export function ownExam(db: Database, id: number, teacherId: number): Exam {
  const row = db.get<ExamRow>(`${SELECT} WHERE e.id = ? AND c.teacher_id = ?`, id, teacherId)
  if (!row) throw missing()
  return show(db, row, teacherId)
}

export function examProblems(db: Database, examId: number): ExamDetail['problems'] {
  return db.all(
    `SELECT x.problem_id, x.points, p.title FROM exam_problems x JOIN problems p ON p.id = x.problem_id
     WHERE x.exam_id = ? ORDER BY x.position`,
    examId,
  )
}

export const countStarted = (db: Database, examId: number) =>
  db.get<{ total: number }>('SELECT count(*) AS total FROM attempts WHERE exam_id = ?', examId)!.total

function writeProblems(db: Database, examId: number, teacherId: number, problems: ExamProblem[]): void {
  db.run('DELETE FROM exam_problems WHERE exam_id = ?', examId)
  for (const [position, { problem_id, points }] of problems.entries()) {
    const added = db.run(
      `INSERT OR IGNORE INTO exam_problems (exam_id, problem_id, position, points)
       SELECT ?, id, ?, ? FROM problems WHERE id = ? AND teacher_id = ?`,
      examId, position, points, problem_id, teacherId,
    )
    if (!added) throw new HttpError(422, 'Ada soal yang dipilih dua kali atau tidak ditemukan.')
  }
}

function checkTimes({ starts_at, ends_at }: ExamInput): void {
  if (ends_at <= starts_at) throw new HttpError(422, 'Waktu selesai harus setelah waktu mulai.')
}

export function createExam(db: Database, courseId: number, teacherId: number, input: ExamInput): number {
  checkTimes(input)
  return db.transaction(() => {
    const id = db.insert(
      'INSERT INTO exams (course_id, title, kind, starts_at, ends_at, minutes) VALUES (?, ?, ?, ?, ?, ?)',
      courseId, input.title, input.kind, input.starts_at, input.ends_at, input.minutes,
    )
    writeProblems(db, id, teacherId, input.problems)
    return id
  })
}

export function updateExam(db: Database, id: number, teacherId: number, input: ExamInput): void {
  checkTimes(input)
  db.transaction(() => {
    const old = examProblems(db, id).map(({ problem_id, points }) => [problem_id, points])
    const changed = JSON.stringify(old) !== JSON.stringify(input.problems.map(({ problem_id, points }) => [problem_id, points]))
    if (changed && countStarted(db, id)) throw new HttpError(409, 'Sudah ada yang mengerjakan, jadi daftar soal dan poinnya tidak bisa diubah.')
    // Waktu yang diperpanjang membuka ujiannya lagi, jadi pengumuman nilainya ditarik.
    db.run(
      `UPDATE exams SET title = ?, kind = ?, starts_at = ?, ends_at = ?, minutes = ?,
              published_at = CASE WHEN ? > ? THEN NULL ELSE published_at END WHERE id = ?`,
      input.title, input.kind, input.starts_at, input.ends_at, input.minutes, input.ends_at, Date.now(), id,
    )
    if (changed) writeProblems(db, id, teacherId, input.problems)
  })
}

export function publish(db: Database, exam: Exam, published: boolean): void {
  if (published && exam.state !== 'closed') throw new HttpError(409, 'Nilai baru bisa diumumkan setelah ujiannya ditutup.')
  db.run('UPDATE exams SET published_at = ? WHERE id = ?', published ? Date.now() : null, exam.id)
}

export function deleteExam(db: Database, id: number): void {
  db.run('DELETE FROM exams WHERE id = ?', id)
}
