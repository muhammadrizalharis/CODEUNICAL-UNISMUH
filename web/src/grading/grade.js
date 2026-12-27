// @ts-check
import { api } from '../lib.ts'
import { countPassed } from '../sandbox/judge.js'
import { runCases } from '../sandbox/run.js'

/**
 * Selesai mengerjakan, tetapi masih ada soal yang belum dinilai atau nilainya sudah usang.
 *
 * @param {import('../../../shared/api.ts').AttemptRow} attempt
 */
export const needsGrading = ({ open, scores }) => !open && scores.some((score) => score === null || score.stale)

/**
 * Jalankan semua kasus uji satu jawaban di sandbox peramban ini, lalu catat hasilnya di server.
 *
 * @param {number} attemptId
 * @param {import('../../../shared/api.ts').ReviewProblem} problem
 */
export async function gradeProblem(attemptId, problem) {
  const results = await runCases(problem.code, problem.function_name, problem.cases).catch(() => null)
  await api.saveRun(attemptId, problem.id, {
    // Sandbox yang mati karena ulah kodenya dihitung tidak lulus satu pun, supaya penilaian yang lain bisa lanjut.
    passed: results ? countPassed(results) : 0,
    total: problem.cases.length,
    version: problem.version,
    cases_version: problem.cases_version,
  })
  if (!results) throw new Error('Sandbox berhenti saat menjalankan jawaban ini, jadi dihitung tidak lulus. Periksa kodenya.')
  return results
}
