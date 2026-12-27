/** Kelas, kode gabung, dan anggotanya. */
import { randomInt } from 'node:crypto'
import type { Course, Person } from '../../../shared/api.ts'
import type { User } from '../../../shared/base.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'

export const MAX_MEMBERS = 300

// Tanpa huruf dan angka yang mudah tertukar saat didiktekan: I, L, O, 0, dan 1.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')

type CourseRow = Omit<Course, 'mine' | 'code'> & { teacher_id: number; code: string | null }

const SELECT = `
  SELECT c.id, c.name, c.teacher_id, c.code, u.name AS teacher,
         (SELECT count(*) FROM members m WHERE m.course_id = c.id) AS members
  FROM courses c JOIN users u ON u.id = c.teacher_id`

/** Kode gabung hanya ikut dikirim ke pengajarnya. */
function show({ teacher_id, code, ...course }: CourseRow, userId: number): Course {
  return teacher_id === userId ? { ...course, mine: true, code } : { ...course, mine: false }
}

const missing = () => new HttpError(404, 'Kelas tidak ditemukan.')

export function listCourses(db: Database, user: User): Course[] {
  return db.all<CourseRow>(
    `${SELECT} WHERE c.teacher_id = ? OR c.id IN (SELECT course_id FROM members WHERE user_id = ?) ORDER BY c.name, c.id`,
    user.id, user.id,
  ).map((row) => show(row, user.id))
}

/** Kelas yang diajar atau diikuti. Kelas orang lain dijawab sama seperti kelas yang tidak ada. */
export function findCourse(db: Database, id: number, userId: number): Course {
  const row = db.get<CourseRow>(
    `${SELECT} WHERE c.id = ? AND (c.teacher_id = ? OR c.id IN (SELECT course_id FROM members WHERE user_id = ?))`,
    id, userId, userId,
  )
  if (!row) throw missing()
  return show(row, userId)
}

export function ownCourse(db: Database, id: number, teacherId: number): Course {
  const row = db.get<CourseRow>(`${SELECT} WHERE c.id = ? AND c.teacher_id = ?`, id, teacherId)
  if (!row) throw missing()
  return show(row, teacherId)
}

export function createCourse(db: Database, teacherId: number, name: string): Course {
  const id = db.insert('INSERT INTO courses (teacher_id, name, code, created_at) VALUES (?, ?, ?, ?)', teacherId, name, newCode(), Date.now())
  return ownCourse(db, id, teacherId)
}

export function renameCourse(db: Database, id: number, name: string): void {
  db.run('UPDATE courses SET name = ? WHERE id = ?', name, id)
}

/** Kode lama langsung tidak berlaku. */
export function changeCode(db: Database, id: number, open: boolean): void {
  db.run('UPDATE courses SET code = ? WHERE id = ?', open ? newCode() : null, id)
}

export function deleteCourse(db: Database, id: number): void {
  db.run('DELETE FROM courses WHERE id = ?', id)
}

export function people(db: Database, courseId: number): Person[] {
  return db.all(
    'SELECT u.id, u.username, u.name FROM members m JOIN users u ON u.id = m.user_id WHERE m.course_id = ? ORDER BY u.name, u.id',
    courseId,
  )
}

export function joinCourse(db: Database, userId: number, typed: string): number {
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const course = db.get<{ id: number }>('SELECT id FROM courses WHERE code = ?', code)
  if (!course) throw new HttpError(404, 'Kode itu tidak berlaku. Periksa lagi atau tanyakan ke pengajar.')
  db.transaction(() => {
    const { total } = db.get<{ total: number }>('SELECT count(*) AS total FROM members WHERE course_id = ?', course.id)!
    if (total >= MAX_MEMBERS) throw new HttpError(409, 'Kelas ini sudah penuh.')
    db.run('INSERT OR IGNORE INTO members (course_id, user_id, joined_at) VALUES (?, ?, ?)', course.id, userId, Date.now())
  })
  return course.id
}

export function removeMember(db: Database, courseId: number, userId: number): void {
  if (!db.run('DELETE FROM members WHERE course_id = ? AND user_id = ?', courseId, userId)) {
    throw new HttpError(404, 'Orang itu bukan anggota kelas ini.')
  }
}
