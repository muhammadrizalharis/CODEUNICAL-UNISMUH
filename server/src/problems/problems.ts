/** Soal dan kasus ujinya. Soal selalu milik satu pengajar. */
import type { Case, Problem, ProblemInput, ProblemSummary } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'

type ProblemRow = Omit<Problem, 'cases'>

export function listProblems(db: Database, teacherId: number): ProblemSummary[] {
  return db.all(
    `SELECT p.id, p.title, p.function_name,
            (SELECT count(*) FROM cases c WHERE c.problem_id = p.id AND c.hidden = 0) AS visible,
            (SELECT count(*) FROM cases c WHERE c.problem_id = p.id AND c.hidden = 1) AS hidden,
            (SELECT count(*) FROM exam_problems e WHERE e.problem_id = p.id) AS used
     FROM problems p WHERE p.teacher_id = ? ORDER BY p.title, p.id`,
    teacherId,
  )
}

/** Semua kasus, termasuk yang tersembunyi. Hanya untuk pengajarnya. */
export function allCases(db: Database, problemId: number): Case[] {
  return db.all<Omit<Case, 'hidden'> & { hidden: number }>(
    'SELECT args, expected, hidden FROM cases WHERE problem_id = ? ORDER BY position', problemId,
  ).map((row) => ({ ...row, hidden: row.hidden === 1 }))
}

/** Hanya contoh yang boleh dilihat mahasiswa. */
export function examples(db: Database, problemId: number): Omit<Case, 'hidden'>[] {
  return db.all('SELECT args, expected FROM cases WHERE problem_id = ? AND hidden = 0 ORDER BY position', problemId)
}

export function ownProblem(db: Database, id: number, teacherId: number): Problem {
  const row = db.get<ProblemRow>(
    'SELECT id, title, description, function_name, starter, solution FROM problems WHERE id = ? AND teacher_id = ?', id, teacherId,
  )
  if (!row) throw new HttpError(404, 'Soal tidak ditemukan.')
  return { ...row, cases: allCases(db, id) }
}

function writeCases(db: Database, problemId: number, cases: Case[]): void {
  db.run('DELETE FROM cases WHERE problem_id = ?', problemId)
  for (const [position, { args, expected, hidden }] of cases.entries()) {
    db.run('INSERT INTO cases (problem_id, position, hidden, args, expected) VALUES (?, ?, ?, ?, ?)',
      problemId, position, hidden ? 1 : 0, args, expected)
  }
}

export function createProblem(db: Database, teacherId: number, input: ProblemInput): Problem {
  const id = db.transaction(() => {
    const problemId = db.insert(
      'INSERT INTO problems (teacher_id, title, description, function_name, starter, solution) VALUES (?, ?, ?, ?, ?, ?)',
      teacherId, input.title, input.description, input.function_name, input.starter, input.solution,
    )
    writeCases(db, problemId, input.cases)
    return problemId
  })
  return ownProblem(db, id, teacherId)
}

/** Memperbaiki salah ketik di deskripsi tidak membuat nilai lama usang. Mengubah kasus uji atau nama fungsi membuatnya usang. */
export function updateProblem(db: Database, old: Problem, input: ProblemInput): void {
  const sameCases = old.function_name === input.function_name && JSON.stringify(old.cases) === JSON.stringify(
    input.cases.map(({ args, expected, hidden }) => ({ args, expected, hidden })),
  )
  db.transaction(() => {
    db.run(
      `UPDATE problems SET title = ?, description = ?, function_name = ?, starter = ?, solution = ?, cases_version = cases_version + ?
       WHERE id = ?`,
      input.title, input.description, input.function_name, input.starter, input.solution, sameCases ? 0 : 1, old.id,
    )
    if (!sameCases) writeCases(db, old.id, input.cases)
  })
}

export function deleteProblem(db: Database, id: number): void {
  if (db.get('SELECT 1 FROM exam_problems WHERE problem_id = ?', id)) {
    throw new HttpError(409, 'Soal ini dipakai di sebuah ujian. Hapus ujiannya dulu.')
  }
  db.run('DELETE FROM problems WHERE id = ?', id)
}
