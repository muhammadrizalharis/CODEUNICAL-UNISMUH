/**
 * Penilaian oleh pengajar. Server hanya mencatat hasilnya: kode mahasiswa dijalankan di sandbox peramban
 * pengajar, tidak pernah di sini.
 */
import type { AttemptRow, Exam, Grading, Person, Review } from '../../../shared/api.ts'
import { toCsv } from '../base/csv.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import { allCases } from '../problems/problems.ts'
import { deadlineOf, examProblems, isOpen, type Timing } from './exams.ts'
import { cellsOf, scoreOf, totalOf, type Cell } from './scores.ts'

type Row = Timing & { id: number; user_id: number; username: string; name: string }

const SELECT = `
  SELECT a.id, a.user_id, u.username, u.name, a.started_at, a.submitted_at, e.ends_at, e.minutes
  FROM attempts a JOIN users u ON u.id = a.user_id JOIN exams e ON e.id = a.exam_id JOIN courses c ON c.id = e.course_id`

function show(row: Row, cells: Cell[]): AttemptRow {
  const scores = cells.map(scoreOf)
  return {
    id: row.id,
    person: { id: row.user_id, username: row.username, name: row.name },
    open: isOpen(row),
    submitted: row.submitted_at !== null,
    finished_at: row.submitted_at ?? deadlineOf(row),
    scores,
    total: totalOf(scores),
  }
}

export function listGrading(db: Database, exam: Exam): Grading {
  return {
    attempts: db.all<Row>(`${SELECT} WHERE a.exam_id = ? ORDER BY u.name, u.id`, exam.id).map((row) => show(row, cellsOf(db, row.id))),
    absent: db.all<Person>(
      `SELECT u.id, u.username, u.name FROM members m JOIN users u ON u.id = m.user_id
       WHERE m.course_id = ? AND u.id NOT IN (SELECT user_id FROM attempts WHERE exam_id = ?) ORDER BY u.name, u.id`,
      exam.course_id, exam.id,
    ),
  }
}

function reviewable(db: Database, attemptId: number, teacherId: number): Row {
  const row = db.get<Row>(`${SELECT} WHERE a.id = ? AND c.teacher_id = ?`, attemptId, teacherId)
  if (!row) throw new HttpError(404, 'Pengerjaan tidak ditemukan.')
  return row
}

export function readReview(db: Database, attemptId: number, teacherId: number): Review {
  const row = reviewable(db, attemptId, teacherId)
  const cells = cellsOf(db, attemptId)
  const problem = (id: number) =>
    db.get<{ title: string; function_name: string; starter: string }>('SELECT title, function_name, starter FROM problems WHERE id = ?', id)!
  return {
    ...show(row, cells),
    problems: cells.map((cell) => {
      const { starter, ...details } = problem(cell.problem_id)
      return {
        ...details,
        id: cell.problem_id,
        points: cell.max,
        cases: allCases(db, cell.problem_id),
        cases_version: cell.cases_version,
        code: cell.code ?? starter,
        version: cell.version,
        score: scoreOf(cell),
      }
    }),
  }
}

/** Sel nilai yang boleh diisi sekarang. */
function gradable(db: Database, attemptId: number, teacherId: number, problemId: number): Cell {
  if (isOpen(reviewable(db, attemptId, teacherId))) throw new HttpError(409, 'Orang ini masih mengerjakan. Nilai setelah ia selesai.')
  const cell = cellsOf(db, attemptId).find(({ problem_id }) => problem_id === problemId)
  if (!cell) throw new HttpError(404, 'Soal itu tidak ada di ujian ini.')
  return cell
}

export interface RunResult {
  passed: number
  total: number
  version: number
  cases_version: number
}

/** Catat hasil menjalankan kasus uji. Ditolak bila yang dijalankan bukan jawaban dan kasus yang terbaru. */
export function saveRun(db: Database, attemptId: number, teacherId: number, problemId: number, run: RunResult): void {
  const cell = gradable(db, attemptId, teacherId, problemId)
  if (run.version !== cell.version || run.cases_version !== cell.cases_version || run.total !== allCases(db, problemId).length) {
    throw new HttpError(409, 'Jawaban atau kasus ujinya baru saja berubah. Muat ulang, lalu nilai lagi.')
  }
  if (run.passed > run.total) throw new HttpError(422, 'Yang lulus tidak bisa lebih banyak daripada kasusnya.')
  // Poin yang ditetapkan pengajar hanya bertahan selama jawabannya masih jawaban yang sama.
  db.run(
    `INSERT INTO scores (attempt_id, problem_id, version, cases_version, passed, total) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (attempt_id, problem_id) DO UPDATE SET
       manual = CASE WHEN version = excluded.version THEN manual END,
       version = excluded.version, cases_version = excluded.cases_version, passed = excluded.passed, total = excluded.total`,
    attemptId, problemId, run.version, run.cases_version, run.passed, run.total,
  )
}

/** Tetapkan poin sendiri, atau kembali ke hitungan kasus bila `points` null. */
export function adjust(db: Database, attemptId: number, teacherId: number, problemId: number, points: number | null, note: string): void {
  const cell = gradable(db, attemptId, teacherId, problemId)
  if (points !== null && points > cell.max) throw new HttpError(422, `Poin paling banyak ${cell.max}.`)
  if (points === null && !cell.graded) throw new HttpError(409, 'Jalankan kasus ujinya dulu, atau isi poinnya.')
  db.run(
    `INSERT INTO scores (attempt_id, problem_id, version, cases_version, passed, total, manual, note)
     VALUES (?, ?, ?, ?, 0, (SELECT count(*) FROM cases WHERE problem_id = ?2), ?, ?)
     ON CONFLICT (attempt_id, problem_id) DO UPDATE SET manual = excluded.manual, note = excluded.note`,
    attemptId, problemId, cell.version, cell.cases_version, points, note,
  )
}

export function gradesCsv(db: Database, exam: Exam): string {
  const problems = examProblems(db, exam.id)
  const { attempts, absent } = listGrading(db, exam)
  const status = ({ open, submitted }: AttemptRow) => (open ? 'mengerjakan' : submitted ? 'dikumpulkan' : 'waktu habis')
  return toCsv(
    ['nama pengguna', 'nama', 'status', ...problems.map(({ title, points }) => `${title} (${points})`), `jumlah (${exam.points})`],
    [
      ...attempts.map((row) => [
        row.person.username, row.person.name, status(row), ...row.scores.map((score) => score?.points ?? ''), row.total ?? '',
      ]),
      ...absent.map(({ username, name }) => [username, name, 'tidak ikut', ...problems.map(() => ''), '']),
    ],
  )
}
