import { record } from '../base/audit.ts'
import type { Database } from '../base/database.ts'
import { choice, code, integer, listOf, nullable, prose, text, toggle } from '../base/fields.ts'
import { route, type Route } from '../base/http.ts'
import { Limiter } from '../base/limiter.ts'
import { download, HttpError, json } from '../base/reply.ts'
import { ownCourse } from '../courses/courses.ts'
import { MAX_CODE } from '../problems/fields.ts'
import { listResults, readAttempt, saveAnswer, startAttempt, submitAttempt } from './attempts.ts'
import {
  countStarted, createExam, deleteExam, examProblems, findExam, listExams, ownExam, publish, updateExam,
} from './exams.ts'
import { adjust, gradesCsv, listGrading, readReview, saveRun } from './grading.ts'

const time = (label: string) => integer(label, 0, 4_102_444_800_000)

const examFields = {
  title: text('Judul ujian', { min: 3, max: 100 }),
  kind: choice('Jenis', ['practice', 'exam']),
  starts_at: time('Waktu mulai'),
  ends_at: time('Waktu selesai'),
  minutes: nullable(integer('Batas menit', 1, 600)),
  problems: listOf('Soal', { problem_id: integer('Nomor soal', 1, Number.MAX_SAFE_INTEGER), points: integer('Poin', 1, 100) }, 1, 20),
}

const version = integer('Versi jawaban', 0, Number.MAX_SAFE_INTEGER)

export function examRoutes(db: Database): Route[] {
  // Penyimpanan otomatis mengirim paling sering sekali tiap satu setengah detik untuk satu soal.
  const saves = new Limiter(120, 1)

  return [
    route({
      method: 'GET',
      path: '/api/exams',
      access: 'user',
      summary: 'Ujian dan latihan di semua kelas yang diajar atau diikuti.',
      handle: ({ user }) => listExams(db, user.id),
    }),
    route({
      method: 'POST',
      path: '/api/courses/:id/exams',
      access: 'teacher',
      summary: 'Buat ujian atau latihan di sebuah kelas. Waktu dalam milidetik sejak 1970.',
      body: examFields,
      handle({ params, user, body }) {
        const id = createExam(db, ownCourse(db, params.id, user.id).id, user.id, body)
        record(db, user.username, 'buat ujian', body.title)
        return json(ownExam(db, id, user.id), 201)
      },
    }),
    route({
      method: 'GET',
      path: '/api/exams/:id',
      access: 'user',
      summary: 'Satu ujian. Daftar soalnya hanya untuk pengajar; mahasiswa melihatnya setelah mulai.',
      handle({ params, user }) {
        const exam = findExam(db, params.id, user.id)
        return exam.mine
          ? { ...exam, problems: examProblems(db, exam.id), started: countStarted(db, exam.id) }
          : { ...exam, problems: [], started: 0 }
      },
    }),
    route({
      method: 'PUT',
      path: '/api/exams/:id',
      access: 'teacher',
      summary: 'Ubah ujian. Daftar soal terkunci setelah ada yang mulai mengerjakan.',
      body: examFields,
      handle({ params, user, body }) {
        const exam = ownExam(db, params.id, user.id)
        updateExam(db, exam.id, user.id, body)
        record(db, user.username, 'ubah ujian', body.title)
      },
    }),
    route({
      method: 'DELETE',
      path: '/api/exams/:id',
      access: 'teacher',
      summary: 'Hapus ujian beserta jawaban dan nilainya.',
      handle({ params, user }) {
        const exam = ownExam(db, params.id, user.id)
        deleteExam(db, exam.id)
        record(db, user.username, 'hapus ujian', exam.title)
      },
    }),
    route({
      method: 'PUT',
      path: '/api/exams/:id/published',
      access: 'teacher',
      summary: 'Umumkan nilai ke mahasiswa, atau tarik lagi. Hanya bisa diumumkan setelah ujian ditutup.',
      body: { published: toggle('Diumumkan') },
      handle({ params, user, body }) {
        const exam = ownExam(db, params.id, user.id)
        publish(db, exam, body.published)
        record(db, user.username, body.published ? 'umumkan nilai' : 'tarik nilai', exam.title)
      },
    }),
    route({
      method: 'GET',
      path: '/api/exams/:id/grading',
      access: 'teacher',
      summary: 'Semua pengerjaan dan nilainya, serta anggota yang belum mulai.',
      handle: ({ params, user }) => listGrading(db, ownExam(db, params.id, user.id)),
    }),
    route({
      method: 'GET',
      path: '/api/exams/:id/csv',
      access: 'teacher',
      summary: 'Unduh nilai sebagai CSV.',
      handle({ params, user }) {
        const exam = ownExam(db, params.id, user.id)
        return download(`nilai-ujian-${exam.id}.csv`, 'text/csv', gradesCsv(db, exam))
      },
    }),
    route({
      method: 'POST',
      path: '/api/exams/:id/start',
      access: 'user',
      summary: 'Mulai mengerjakan. Bila sudah pernah mulai, pengerjaan yang sama dikembalikan.',
      handle({ params, user }) {
        const before = findExam(db, params.id, user.id).attempt
        const id = startAttempt(db, params.id, user.id)
        if (!before) record(db, user.username, 'mulai ujian', `nomor ${params.id}`)
        return readAttempt(db, id, user.id)
      },
    }),
    route({
      method: 'GET',
      path: '/api/results',
      access: 'user',
      summary: 'Pengerjaan sendiri yang sudah selesai, dengan nilainya bila sudah diumumkan.',
      handle: ({ user }) => listResults(db, user.id),
    }),
    route({
      method: 'GET',
      path: '/api/attempts/:id',
      access: 'user',
      summary: 'Pengerjaan sendiri: soal, contoh yang terlihat, dan jawaban yang tersimpan.',
      handle: ({ params, user }) => readAttempt(db, params.id, user.id),
    }),
    route({
      method: 'PUT',
      path: '/api/attempts/:id/answers/:problem',
      access: 'user',
      summary: 'Simpan satu jawaban. Dijawab 409 bila versinya kalah baru, dan 403 bila waktunya sudah habis.',
      body: { code: code('Jawaban', MAX_CODE), version },
      handle({ params, user, body }) {
        if (!saves.take(String(user.id))) throw new HttpError(429, 'Terlalu sering menyimpan. Tunggu sebentar.')
        return saveAnswer(db, params.id, user.id, params.problem, body.code, body.version)
      },
    }),
    route({
      method: 'POST',
      path: '/api/attempts/:id/submit',
      access: 'user',
      summary: 'Kumpulkan. Setelah ini jawabannya tidak bisa diubah.',
      handle({ params, user }) {
        record(db, user.username, 'kumpulkan jawaban', submitAttempt(db, params.id, user.id))
      },
    }),
    route({
      method: 'GET',
      path: '/api/attempts/:id/review',
      access: 'teacher',
      summary: 'Jawaban seseorang beserta semua kasus uji, untuk dinilai di sandbox peramban pengajar.',
      handle: ({ params, user }) => readReview(db, params.id, user.id),
    }),
    route({
      method: 'PUT',
      path: '/api/attempts/:id/scores/:problem',
      access: 'teacher',
      summary: 'Catat hasil menjalankan kasus uji.',
      body: { passed: integer('Lulus', 0, 30), total: integer('Jumlah kasus', 1, 30), version, cases_version: integer('Versi kasus', 1, Number.MAX_SAFE_INTEGER) },
      handle: ({ params, user, body }) => saveRun(db, params.id, user.id, params.problem, body),
    }),
    route({
      method: 'PUT',
      path: '/api/attempts/:id/scores/:problem/manual',
      access: 'teacher',
      summary: 'Tetapkan poin dan catatan sendiri. `points` null berarti kembali ke hitungan kasus uji.',
      body: { points: nullable(integer('Poin', 0, 100)), note: prose('Catatan', { min: 0, max: 1000 }) },
      handle({ params, user, body }) {
        adjust(db, params.id, user.id, params.problem, body.points, body.note)
        record(db, user.username, 'tetapkan nilai', `pengerjaan ${params.id}, soal ${params.problem}: ${body.points ?? 'hitungan kasus'}`)
      },
    }),
  ]
}
