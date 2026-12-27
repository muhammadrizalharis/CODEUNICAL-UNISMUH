import type { Comparison, Similarity } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { integer } from '../base/fields.ts'
import { route, type Route } from '../base/http.ts'
import { HttpError } from '../base/reply.ts'
import { ownExam } from '../exams/exams.ts'
import { compareAll, fingerprint, giveWay, MIN_TOKENS, sharedLines } from './winnowing.js'

const SHOWN = 100

interface AnswerRow {
  attempt_id: number
  name: string
  code: string
}

const number = (label: string) => integer(label, 1, Number.MAX_SAFE_INTEGER)

function readAnswers(db: Database, examId: number, problemId: number): { starter: string; answers: AnswerRow[] } {
  const problem = db.get<{ starter: string }>(
    'SELECT p.starter FROM problems p JOIN exam_problems x ON x.problem_id = p.id WHERE x.exam_id = ? AND p.id = ?', examId, problemId,
  )
  if (!problem) throw new HttpError(404, 'Soal itu tidak ada di ujian ini.')
  const answers = db.all<AnswerRow>(
    `SELECT a.id AS attempt_id, u.name, x.code FROM cells x JOIN attempts a ON a.id = x.attempt_id JOIN users u ON u.id = a.user_id
     WHERE x.exam_id = ? AND x.problem_id = ? AND x.code IS NOT NULL ORDER BY u.name, a.id`,
    examId, problemId,
  )
  return { starter: problem.starter, answers }
}

const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0

export function similarityRoutes(db: Database): Route[] {
  return [
    route({
      method: 'GET',
      path: '/api/exams/:id/similarity',
      access: 'teacher',
      summary: 'Pasangan jawaban yang paling mirip untuk satu soal. Kemiripan bukan bukti kecurangan.',
      query: { problem: number('Nomor soal') },
      async handle({ params, user, query }): Promise<Similarity> {
        const { starter, answers } = readAnswers(db, ownExam(db, params.id, user.id).id, query.problem)
        const long = []
        for (const { code, attempt_id, name } of answers) {
          const prints = fingerprint(code, starter)
          if (prints.tokens.length >= MIN_TOKENS && prints.chosen.size) long.push({ attempt_id, name, prints })
          await giveWay()
        }
        const pairs = await compareAll(long)
        return {
          compared: long.length,
          too_short: answers.length - long.length,
          median: middle(pairs.map(({ first_share, second_share }) => (first_share + second_share) / 2)),
          pairs: pairs.slice(0, SHOWN).filter(({ first_share }) => first_share > 0).map(({ first, second, ...shares }) => ({
            first: { attempt_id: first.attempt_id, name: first.name },
            second: { attempt_id: second.attempt_id, name: second.name },
            ...shares,
          })),
        }
      },
    }),
    route({
      method: 'GET',
      path: '/api/exams/:id/similarity/pair',
      access: 'teacher',
      summary: 'Dua jawaban berdampingan dengan nomor baris yang mirip.',
      query: { problem: number('Nomor soal'), first: number('Pengerjaan pertama'), second: number('Pengerjaan kedua') },
      handle({ params, user, query }): Comparison {
        const { starter, answers } = readAnswers(db, ownExam(db, params.id, user.id).id, query.problem)
        const find = (id: number) => {
          const answer = answers.find(({ attempt_id }) => attempt_id === id)
          if (!answer) throw new HttpError(404, 'Jawaban tidak ditemukan.')
          return { ...answer, prints: fingerprint(answer.code, starter) }
        }
        const [first, second] = [find(query.first), find(query.second)]
        return {
          first: { name: first.name, code: first.code, lines: sharedLines(first.prints, second.prints, starter) },
          second: { name: second.name, code: second.code, lines: sharedLines(second.prints, first.prints, starter) },
        }
      },
    }),
  ]
}
