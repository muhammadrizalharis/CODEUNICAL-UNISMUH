import { BANK } from '../../../bank/index.js'
import { record } from '../base/audit.ts'
import type { Database } from '../base/database.ts'
import { route, type Route } from '../base/http.ts'
import { HttpError, json } from '../base/reply.ts'
import { problemFields } from './fields.ts'
import { createProblem, deleteProblem, listProblems, ownProblem, updateProblem } from './problems.ts'

export function problemRoutes(db: Database): Route[] {
  return [
    route({
      method: 'GET',
      path: '/api/problems',
      access: 'teacher',
      summary: 'Soal milik sendiri.',
      handle: ({ user }) => listProblems(db, user.id),
    }),
    route({
      method: 'POST',
      path: '/api/problems',
      access: 'teacher',
      summary: 'Buat soal.',
      body: problemFields,
      handle: ({ user, body }) => json(createProblem(db, user.id, body), 201),
    }),
    route({
      method: 'GET',
      path: '/api/problems/:id',
      access: 'teacher',
      summary: 'Satu soal, termasuk jawaban pengajar dan kasus tersembunyinya.',
      handle: ({ params, user }) => ownProblem(db, params.id, user.id),
    }),
    route({
      method: 'PUT',
      path: '/api/problems/:id',
      access: 'teacher',
      summary: 'Ubah soal. Nilai lama ditandai usang bila kasus uji atau nama fungsinya berubah.',
      body: problemFields,
      handle({ params, user, body }) {
        updateProblem(db, ownProblem(db, params.id, user.id), body)
        return ownProblem(db, params.id, user.id)
      },
    }),
    route({
      method: 'DELETE',
      path: '/api/problems/:id',
      access: 'teacher',
      summary: 'Hapus soal yang tidak sedang dipakai ujian.',
      handle({ params, user }) {
        const problem = ownProblem(db, params.id, user.id)
        deleteProblem(db, problem.id)
        record(db, user.username, 'hapus soal', problem.title)
      },
    }),
    route({
      method: 'GET',
      path: '/api/bank',
      access: 'teacher',
      summary: 'Daftar bank soal bawaan.',
      handle: () => BANK.map(({ title, description }, i) => ({ id: i + 1, title, description })),
    }),
    route({
      method: 'POST',
      path: '/api/bank/:id',
      access: 'teacher',
      summary: 'Salin satu soal dari bank menjadi soal milik sendiri.',
      handle({ params, user }) {
        const item = BANK[params.id - 1]
        if (!item) throw new HttpError(404, 'Soal tidak ditemukan.')
        return json(createProblem(db, user.id, item), 201)
      },
    }),
  ]
}
