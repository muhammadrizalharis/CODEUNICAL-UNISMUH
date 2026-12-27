import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classroom, MINUTE, PROBLEM } from './help.js'

const ANSWER = 'const tambah = (x, y) => x + y'

/** Kelas dengan satu jawaban yang sudah dikumpulkan. */
async function submitted(t) {
  const room = await classroom(t)
  const { student, exam, problem } = room
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  await student.must('PUT', `/attempts/${attempt.id}/answers/${problem.id}`, { code: ANSWER, version: 0 })
  await student.must('POST', `/attempts/${attempt.id}/submit`)
  const scores = `/attempts/${attempt.id}/scores/${problem.id}`
  return { ...room, attempt, scores, run: { passed: 2, total: 3, version: 1, cases_version: 1 } }
}

test('kasus tersembunyi dan jawaban pengajar tidak pernah dikirim ke mahasiswa', async (t) => {
  const { app, teacher, student, scores, run, attempt, exam, course, problem, close } = await submitted(t)
  await teacher.must('PUT', scores, run)
  close()
  await teacher.must('PUT', `/exams/${exam.id}/published`, { published: true })

  const ids = { ':id': [course.id, exam.id, attempt.id, problem.id], ':problem': [problem.id], ':member': [student.user.id] }
  const seen = []
  for (const { method, path } of app.routes.filter((route) => route.access !== 'admin' && !route.path.startsWith('/api/auth/'))) {
    for (const id of new Set(ids[':id'])) {
      const target = path.slice('/api'.length).replace(':id', id).replace(':problem', problem.id).replace(':member', student.user.id)
      for (const query of ['', `?problem=${problem.id}`]) seen.push(JSON.stringify((await student.call(method, target + query)).body))
    }
  }
  const all = seen.join('\n')
  assert.match(all, /\[1, 2\]/, 'contoh yang terlihat harus ada')
  assert.ok(all.includes(ANSWER))
  for (const secret of ['771177', '882288', 'KUNCI-RAHASIA', 'solution', '"hidden"', 'cases_version']) assert.ok(!all.includes(secret), secret)
})

test('nilai dihitung dari kasus yang lulus, lalu terlihat setelah diumumkan', async (t) => {
  const { teacher, student, exam, attempt, scores, run, close } = await submitted(t)
  const review = await teacher.must('GET', `/attempts/${attempt.id}/review`)
  assert.equal(review.problems[0].code, ANSWER)
  assert.deepEqual(review.problems[0].cases, PROBLEM.cases)
  assert.equal((await teacher.must('GET', `/exams/${exam.id}`)).waiting, 1)

  assert.equal((await teacher.put(scores, run)).status, 204)
  const [row] = (await teacher.must('GET', `/exams/${exam.id}/grading`)).attempts
  assert.deepEqual([row.total, row.scores[0].points, row.scores[0].manual], [26.67, 26.67, false])
  assert.equal((await teacher.must('GET', `/exams/${exam.id}`)).waiting, 0)

  const view = async () => (await student.must('GET', `/attempts/${attempt.id}`)).problems[0].score
  const result = async () => (await student.must('GET', '/results'))[0].points
  assert.deepEqual([await view(), await result()], [null, null])
  assert.equal((await teacher.put(`/exams/${exam.id}/published`, { published: true })).status, 409)
  close()
  await teacher.must('PUT', `/exams/${exam.id}/published`, { published: true })
  assert.deepEqual([(await view()).points, await result()], [26.67, 26.67])
  await teacher.must('PUT', `/exams/${exam.id}/published`, { published: false })
  assert.deepEqual([await view(), await result()], [null, null])
})

test('memperpanjang waktu menarik nilai yang sudah diumumkan', async (t) => {
  const { teacher, exam, input, close } = await submitted(t)
  close()
  await teacher.must('PUT', `/exams/${exam.id}/published`, { published: true })
  await teacher.must('PUT', `/exams/${exam.id}`, { ...input, title: 'Judul baru', starts_at: 0, ends_at: Date.now() - MINUTE })
  assert.equal((await teacher.must('GET', `/exams/${exam.id}`)).published, true)
  await teacher.must('PUT', `/exams/${exam.id}`, input)
  assert.equal((await teacher.must('GET', `/exams/${exam.id}`)).published, false)
})

test('hasil dari jawaban atau kasus yang sudah berubah ditolak', async (t) => {
  const { app, teacher, exam, problem, scores, run } = await submitted(t)
  for (const change of [{ version: 0 }, { cases_version: 2 }, { total: 2 }]) {
    assert.equal((await teacher.put(scores, { ...run, ...change })).status, 409, JSON.stringify(change))
  }
  assert.equal((await teacher.put(scores, { ...run, passed: 4 })).status, 422)
  await teacher.must('PUT', scores, run)
  const stale = async () => (await teacher.must('GET', `/exams/${exam.id}/grading`)).attempts[0].scores[0].stale

  await teacher.must('PUT', `/problems/${problem.id}`, { ...PROBLEM, description: 'Salah ketik diperbaiki.' })
  assert.equal(await stale(), false)
  await teacher.must('PUT', `/problems/${problem.id}`, { ...PROBLEM, cases: PROBLEM.cases.slice(0, 2) })
  assert.equal(await stale(), true)
  assert.equal((await teacher.must('GET', `/exams/${exam.id}`)).waiting, 1)
  assert.equal((await teacher.put(scores, run)).status, 409)
  await teacher.must('PUT', scores, { passed: 2, total: 2, version: 1, cases_version: 2 })
  assert.equal(await stale(), false)

  app.db.run('UPDATE answers SET version = 2')
  assert.equal(await stale(), true)
})

test('pengajar bisa menetapkan poin sendiri', async (t) => {
  const { teacher, exam, scores, run } = await submitted(t)
  const manual = (points, note = '') => teacher.put(`${scores}/manual`, { points, note })
  const score = async () => (await teacher.must('GET', `/exams/${exam.id}/grading`)).attempts[0].scores[0]
  assert.equal((await manual(null)).status, 409)
  assert.equal((await manual(41)).status, 422)
  assert.equal((await manual(35, 'Caranya benar.')).status, 204)
  assert.deepEqual(await score(), { points: 35, passed: 0, total: 3, manual: true, note: 'Caranya benar.', stale: false })
  // Menjalankan ulang jawaban yang sama tidak menghapus keputusan pengajar.
  await teacher.must('PUT', scores, run)
  assert.deepEqual([(await score()).points, (await score()).passed], [35, 2])
  await manual(null, 'Kembali ke hitungan.')
  assert.deepEqual([(await score()).points, (await score()).manual], [26.67, false])
})

test('yang masih mengerjakan belum bisa dinilai, dan pengajar lain tidak bisa menilai', async (t) => {
  const { app, teacher, student, exam, problem, close } = await classroom(t)
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  const run = { passed: 0, total: 3, version: 0, cases_version: 1 }
  const path = `/attempts/${attempt.id}/scores/${problem.id}`
  assert.equal((await teacher.put(path, run)).status, 409)
  assert.equal((await teacher.put(`${path}/manual`, { points: 1, note: '' })).status, 409)
  close()
  for (const client of [await app.signIn('guru-lain', 'teacher'), await app.signIn('kepala', 'admin')]) {
    assert.equal((await client.get(`/attempts/${attempt.id}/review`)).status, 404)
    assert.equal((await client.put(path, run)).status, 404)
    for (const page of ['grading', 'csv', `similarity?problem=${problem.id}`]) assert.equal((await client.get(`/exams/${exam.id}/${page}`)).status, 404)
    assert.equal((await client.put(`/exams/${exam.id}/published`, { published: true })).status, 404)
    assert.equal((await client.remove(`/exams/${exam.id}`)).status, 404)
  }
  assert.equal((await teacher.put(path, run)).status, 204)
  assert.equal((await teacher.put(`/attempts/${attempt.id}/scores/999`, run)).status, 404)
})

test('CSV memuat yang tidak ikut, dan rumus di nama dinetralkan', async (t) => {
  const { app, teacher, course, exam, scores, run } = await submitted(t)
  await teacher.must('PUT', scores, run)
  const budi = await app.signIn('budi')
  app.db.run("UPDATE users SET name = '=1+1' WHERE username = 'budi'")
  await budi.must('POST', '/courses/join', { code: course.code })
  const csv = await teacher.get(`/exams/${exam.id}/csv`)
  assert.equal(csv.headers['content-disposition'], `attachment; filename="nilai-ujian-${exam.id}.csv"`)
  assert.equal(csv.body, [
    'nama pengguna,nama,status,Jumlah dua bilangan (40),jumlah (40)',
    'ani,Uji ani,dikumpulkan,26.67,26.67',
    "budi,'=1+1,tidak ikut,,",
    '',
  ].join('\r\n'))
})
