import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classroom, start } from './help.js'

test('kelas hanya terlihat oleh pengajar dan anggotanya', async (t) => {
  const { app, teacher, student, course } = await classroom(t)
  const other = await app.signIn('guru-lain', 'teacher')
  const outsider = await app.signIn('budi')
  const admin = await app.signIn('kepala', 'admin')

  assert.match(course.code, /^[A-HJKMNP-Z2-9]{8}$/)
  const own = await teacher.must('GET', `/courses/${course.id}`)
  assert.deepEqual(own.people.map(({ username }) => username), ['ani'])
  const joined = await student.must('GET', `/courses/${course.id}`)
  assert.deepEqual([joined.mine, joined.people, 'code' in joined], [false, [], false])
  assert.ok(!('code' in (await student.must('GET', '/courses'))[0]))

  for (const client of [other, outsider, admin]) {
    assert.deepEqual((await client.get('/courses')).body, [])
    assert.equal((await client.get(`/courses/${course.id}`)).status, 404)
  }
})

test('pengajar lain dan admin tidak bisa mengubah kelas yang bukan miliknya', async (t) => {
  const { app, teacher, student, course, input } = await classroom(t)
  const others = [await app.signIn('guru-lain', 'teacher'), await app.signIn('kepala', 'admin')]
  for (const client of others) {
    const answers = [
      await client.put(`/courses/${course.id}`, { name: 'Diganti' }),
      await client.put(`/courses/${course.id}/code`, { open: false }),
      await client.remove(`/courses/${course.id}`),
      await client.remove(`/courses/${course.id}/members/${student.user.id}`),
      await client.post(`/courses/${course.id}/exams`, input),
    ]
    assert.deepEqual(answers.map(({ status }) => status), [404, 404, 404, 404, 404])
  }
  assert.equal((await teacher.must('GET', `/courses/${course.id}`)).name, 'Pemrograman Dasar')
})

test('gabung lewat kode: huruf kecil dan tanda hubung diterima, kode lama tidak', async (t) => {
  const { app, teacher, course } = await classroom(t)
  const budi = await app.signIn('budi')
  const typed = ` ${course.code.slice(0, 4).toLowerCase()}-${course.code.slice(4)} `
  assert.equal((await budi.post('/courses/join', { code: typed })).body.id, course.id)
  // Bergabung dua kali tidak menggandakan anggota.
  assert.equal((await budi.post('/courses/join', { code: course.code })).body.members, 2)

  const { code } = await teacher.must('PUT', `/courses/${course.id}/code`, { open: true })
  assert.notEqual(code, course.code)
  const citra = await app.signIn('citra')
  assert.equal((await citra.post('/courses/join', { code: course.code })).status, 404)
  assert.deepEqual((await teacher.put(`/courses/${course.id}/code`, { open: false })).body, { code: null })
  assert.equal((await citra.post('/courses/join', { code })).status, 404)
  assert.equal((await teacher.post('/courses/join', { code })).status, 403)
})

test('menebak kode dibatasi, juga bila dikirim serentak', async (t) => {
  const { app, course } = await classroom(t)
  const budi = await app.signIn('budi')
  const guesses = await Promise.all(Array.from({ length: 15 }, (_, i) => budi.post('/courses/join', { code: `TEBAK${i}` })))
  assert.equal(guesses.filter(({ status }) => status === 404).length, 10)
  assert.equal(guesses.filter(({ status }) => status === 429).length, 5)
  assert.equal((await budi.post('/courses/join', { code: course.code })).status, 429)
})

test('anggota yang dikeluarkan kehilangan akses, tetapi jawabannya tetap ada', async (t) => {
  const { teacher, student, course, exam, problem } = await classroom(t)
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  await student.must('PUT', `/attempts/${attempt.id}/answers/${problem.id}`, { code: 'x', version: 0 })
  await teacher.must('DELETE', `/courses/${course.id}/members/${student.user.id}`)

  assert.equal((await student.get(`/exams/${exam.id}`)).status, 404)
  assert.equal((await student.get(`/attempts/${attempt.id}`)).status, 404)
  assert.equal((await student.put(`/attempts/${attempt.id}/answers/${problem.id}`, { code: 'y', version: 1 })).status, 404)
  assert.equal((await student.post(`/attempts/${attempt.id}/submit`)).status, 404)
  assert.deepEqual((await student.get('/results')).body, [])
  assert.equal((await teacher.must('GET', `/exams/${exam.id}/grading`)).attempts.length, 1)
  assert.equal((await teacher.remove(`/courses/${course.id}/members/${student.user.id}`)).status, 404)
})

test('hapus kelas menghapus ujiannya, tetapi soalnya tetap ada', async (t) => {
  const { app, teacher, course, problem } = await classroom(t)
  assert.equal((await teacher.remove(`/problems/${problem.id}`)).status, 409)
  await teacher.must('PUT', `/courses/${course.id}`, { name: 'Nama baru' })
  await teacher.must('DELETE', `/courses/${course.id}`)
  assert.equal(app.db.get('SELECT count(*) AS total FROM exams').total, 0)
  await teacher.must('DELETE', `/problems/${problem.id}`)
  assert.deepEqual((await teacher.get('/problems')).body, [])
})

test('mahasiswa yang diangkat menjadi pengajar langsung bisa membuat kelas', async (t) => {
  const app = await start(t)
  const admin = await app.signIn('kepala', 'admin')
  const ani = await app.signIn('ani')
  assert.equal((await ani.post('/courses', { name: 'Kelas saya' })).status, 403)
  await admin.must('PUT', `/manage/users/${ani.user.id}`, { role: 'teacher', active: true })
  assert.equal((await ani.post('/courses', { name: 'Kelas saya' })).status, 201)
  // Diturunkan lagi: haknya hilang tanpa perlu masuk ulang.
  await admin.must('PUT', `/manage/users/${ani.user.id}`, { role: 'student', active: true })
  assert.equal((await ani.get('/problems')).status, 403)
})
