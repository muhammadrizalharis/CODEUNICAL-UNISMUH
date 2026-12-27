import { record } from '../base/audit.ts'
import type { Database } from '../base/database.ts'
import { text, toggle } from '../base/fields.ts'
import { route, type Route } from '../base/http.ts'
import { Limiter } from '../base/limiter.ts'
import { HttpError, json } from '../base/reply.ts'
import { listExams } from '../exams/exams.ts'
import {
  changeCode, createCourse, deleteCourse, findCourse, joinCourse, listCourses, ownCourse, people, removeMember, renameCourse,
} from './courses.ts'

const name = text('Nama kelas', { min: 3, max: 80 })

export function courseRoutes(db: Database): Route[] {
  const joinsByUser = new Limiter(10, 15)
  const joinsByAddress = new Limiter(100, 15)

  return [
    route({
      method: 'GET',
      path: '/api/courses',
      access: 'user',
      summary: 'Kelas yang diajar atau diikuti.',
      handle: ({ user }) => listCourses(db, user),
    }),
    route({
      method: 'POST',
      path: '/api/courses',
      access: 'teacher',
      summary: 'Buat kelas. Kode gabungnya dibuat acak.',
      body: { name },
      handle({ user, body }) {
        const course = createCourse(db, user.id, body.name)
        record(db, user.username, 'buat kelas', course.name)
        return json(course, 201)
      },
    }),
    route({
      method: 'POST',
      path: '/api/courses/join',
      access: 'user',
      summary: 'Gabung ke kelas dengan kodenya. Khusus mahasiswa.',
      body: { code: text('Kode gabung', { max: 20 }) },
      handle({ user, body, address }) {
        if (user.role !== 'student') throw new HttpError(403, 'Hanya mahasiswa yang bergabung lewat kode.')
        // Dihitung sebelum kodenya diperiksa, supaya kode tidak bisa ditebak dengan banyak percobaan serentak.
        if (!joinsByAddress.take(address) || !joinsByUser.take(String(user.id))) {
          throw new HttpError(429, 'Terlalu banyak percobaan kode. Coba lagi 15 menit lagi.')
        }
        const id = joinCourse(db, user.id, body.code)
        const course = findCourse(db, id, user.id)
        record(db, user.username, 'gabung kelas', course.name)
        return course
      },
    }),
    route({
      method: 'GET',
      path: '/api/courses/:id',
      access: 'user',
      summary: 'Isi satu kelas. Daftar anggota dan kode gabung hanya untuk pengajarnya.',
      handle({ params, user }) {
        const course = findCourse(db, params.id, user.id)
        return { ...course, exams: listExams(db, user.id, course.id), people: course.mine ? people(db, course.id) : [] }
      },
    }),
    route({
      method: 'PUT',
      path: '/api/courses/:id',
      access: 'teacher',
      summary: 'Ganti nama kelas.',
      body: { name },
      handle({ params, user, body }) {
        renameCourse(db, ownCourse(db, params.id, user.id).id, body.name)
      },
    }),
    route({
      method: 'PUT',
      path: '/api/courses/:id/code',
      access: 'teacher',
      summary: 'Buat kode gabung baru, atau tutup kelas dari anggota baru.',
      body: { open: toggle('Terima anggota') },
      handle({ params, user, body }) {
        const course = ownCourse(db, params.id, user.id)
        changeCode(db, course.id, body.open)
        record(db, user.username, body.open ? 'ganti kode kelas' : 'tutup kode kelas', course.name)
        return { code: ownCourse(db, course.id, user.id).code }
      },
    }),
    route({
      method: 'DELETE',
      path: '/api/courses/:id',
      access: 'teacher',
      summary: 'Hapus kelas beserta ujian dan jawabannya.',
      handle({ params, user }) {
        const course = ownCourse(db, params.id, user.id)
        deleteCourse(db, course.id)
        record(db, user.username, 'hapus kelas', course.name)
      },
    }),
    route({
      method: 'DELETE',
      path: '/api/courses/:id/members/:member',
      access: 'teacher',
      summary: 'Keluarkan anggota. Jawabannya tetap disimpan.',
      handle({ params, user }) {
        const course = ownCourse(db, params.id, user.id)
        removeMember(db, course.id, params.member)
        record(db, user.username, 'keluarkan anggota', course.name)
      },
    }),
  ]
}
