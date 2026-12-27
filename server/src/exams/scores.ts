/** Membaca dan menghitung nilai. */
import type { ScoreCell } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'

/** Satu baris dari view `cells` di schema.sql. */
export interface Cell {
  problem_id: number
  max: number
  code: string | null
  version: number
  cases_version: number
  passed: number
  total: number
  manual: number | null
  note: string
  graded: number
  stale: number
}

export function cellsOf(db: Database, attemptId: number): Cell[] {
  return db.all('SELECT * FROM cells WHERE attempt_id = ? ORDER BY position', attemptId)
}

export const round = (points: number) => Math.round(points * 100) / 100

/** null berarti belum dinilai. */
export function scoreOf(cell: Cell): ScoreCell | null {
  if (!cell.graded) return null
  return {
    points: cell.manual ?? round((cell.max * cell.passed) / cell.total),
    passed: cell.passed,
    total: cell.total,
    manual: cell.manual !== null,
    note: cell.note,
    stale: cell.stale === 1,
  }
}

/** null bila masih ada soal yang belum dinilai, supaya jumlah sementara tidak dikira nilai akhir. */
export function totalOf(scores: (ScoreCell | null)[]): number | null {
  if (scores.some((score) => score === null)) return null
  return round(scores.reduce((sum, score) => sum + score!.points, 0))
}
