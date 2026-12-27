import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classroom, MINUTE, PROBLEM } from './help.js'

test('jendela waktu: belum mulai, sedang dibuka, dan sudah ditutup', async (t) => {
  const { app, student, exam, close } = await classroom(t, { starts_at: Date.now() + 5 * MINUTE })
  const early = await student.must('GET', `/exams/${exam.id}`)
  assert.deepEqual([early.state, early.problems, early.attempt], ['upcoming', [], null])
  assert.match((await student.post(`/exams/${exam.id}/start`)).body.detail, /belum dimulai/)

  app.db.run('UPDATE exams SET starts_at = ?', Date.now() - 1)
  assert.equal((await student.must('GET', `/exams/${exam.id}`)).state, 'open')
  close()
  const late = await student.post(`/exams/${exam.id}/start`)
  assert.deepEqual([late.status, late.body.detail], [403, 'Ujian sudah ditutup.'])
  assert.equal(app.db.get('SELECT count(*) AS total FROM attempts').total, 0)
})

test('menyimpan jawaban, lalu mengumpulkan', async (t) => {
  const { app, student, exam, problem } = await classroom(t)
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  assert.equal(attempt.problems[0].code, PROBLEM.starter)
  assert.ok(Math.abs(attempt.now - Date.now()) < 5000)
  // Menekan Mulai dua kali membuka pengerjaan yang sama.
  assert.equal((await student.must('POST', `/exams/${exam.id}/start`)).id, attempt.id)

  const path = `/attempts/${attempt.id}/answers/${problem.id}`
  assert.deepEqual(await student.must('PUT', path, { code: 'satu', version: 0 }), { version: 1 })
  assert.deepEqual(await student.must('PUT', path, { code: '  dua\r\n', version: 1 }), { version: 2 })
  assert.equal((await student.must('GET', `/attempts/${attempt.id}`)).problems[0].code, '  dua\n')
  assert.equal((await student.put(path, { code: 'x'.repeat(10_001), version: 2 })).status, 422)
  assert.equal((await student.put(`/attempts/${attempt.id}/answers/999`, { code: 'x', version: 0 })).status, 404)

  assert.equal((await student.post(`/attempts/${attempt.id}/submit`)).status, 204)
  assert.equal((await student.put(path, { code: 'tiga', version: 2 })).status, 403)
  assert.equal((await student.post(`/attempts/${attempt.id}/submit`)).status, 403)
  const after = await student.must('GET', `/attempts/${attempt.id}`)
  assert.deepEqual([after.open, after.submitted, after.problems[0].code], [false, true, '  dua\n'])
  assert.equal(app.db.get('SELECT code FROM answers').code, '  dua\n')
})

test('dua tab tidak saling menimpa, tetapi kiriman ulang yang sama diterima', async (t) => {
  const { student, exam, problem } = await classroom(t)
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  const save = (code, version) => student.put(`/attempts/${attempt.id}/answers/${problem.id}`, { code, version })
  await save('dari tab pertama', 0)
  assert.equal((await save('dari tab kedua', 0)).status, 409)
  // Jawaban server hilang di jalan, lalu peramban mengirim ulang dengan versi lama.
  assert.deepEqual((await save('dari tab pertama', 0)).body, { version: 1 })
  assert.deepEqual((await save('dari tab kedua', 1)).body, { version: 2 })
})

test('kiriman setelah waktu habis ditolak, dan jawaban terakhir yang dipakai', async (t) => {
  const { student, exam, problem, close } = await classroom(t)
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  const path = `/attempts/${attempt.id}/answers/${problem.id}`
  await student.must('PUT', path, { code: 'tepat waktu', version: 0 })
  close()
  const late = await student.put(path, { code: 'terlambat', version: 1 })
  assert.equal(late.status, 403)
  assert.match(late.body.detail, /Waktu sudah habis/)
  assert.equal((await student.post(`/attempts/${attempt.id}/submit`)).status, 403)
  const after = await student.must('GET', `/attempts/${attempt.id}`)
  assert.deepEqual([after.open, after.submitted, after.problems[0].code], [false, false, 'tepat waktu'])
})

test('jatah menit dihitung sejak orang itu mulai, dan tidak melewati akhir ujian', async (t) => {
  const { app, student, exam, input, problem } = await classroom(t, { minutes: 30 })
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  const { started_at } = app.db.get('SELECT started_at FROM attempts')
  assert.equal(attempt.deadline, started_at + 30 * MINUTE)
  assert.ok(attempt.deadline < input.ends_at)

  app.db.run('UPDATE attempts SET started_at = ?', Date.now() - 31 * MINUTE)
  assert.equal((await student.put(`/attempts/${attempt.id}/answers/${problem.id}`, { code: 'x', version: 0 })).status, 403)
  assert.equal((await student.must('GET', `/exams/${exam.id}`)).state, 'open')
  // Mulai lagi tidak memberi waktu baru.
  assert.equal((await student.must('POST', `/exams/${exam.id}/start`)).open, false)

  app.db.run('UPDATE attempts SET started_at = ?', input.ends_at - MINUTE)
  assert.equal((await student.must('GET', `/attempts/${attempt.id}`)).deadline, input.ends_at)
})

test('pengerjaan orang lain dijawab seperti tidak ada', async (t) => {
  const { app, teacher, student, course, exam, problem } = await classroom(t)
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  const budi = await app.signIn('budi')
  const { code } = await teacher.must('GET', `/courses/${course.id}`)
  await budi.must('POST', '/courses/join', { code })
  for (const client of [budi, teacher]) {
    assert.equal((await client.get(`/attempts/${attempt.id}`)).status, 404)
    assert.equal((await client.put(`/attempts/${attempt.id}/answers/${problem.id}`, { code: 'x', version: 0 })).status, 404)
    assert.equal((await client.post(`/attempts/${attempt.id}/submit`)).status, 404)
  }
  const outsider = await app.signIn('citra')
  assert.equal((await outsider.post(`/exams/${exam.id}/start`)).status, 404)
  assert.equal((await teacher.post(`/exams/${exam.id}/start`)).status, 403)
})

test('daftar soal terkunci setelah ada yang mulai, tetapi waktunya masih bisa diubah', async (t) => {
  const { teacher, student, exam, input } = await classroom(t)
  const second = await teacher.must('POST', '/problems', { ...PROBLEM, title: 'Soal kedua' })
  const both = { ...input, problems: [{ problem_id: second.id, points: 60 }, ...input.problems] }
  await teacher.must('PUT', `/exams/${exam.id}`, both)
  assert.deepEqual((await teacher.must('GET', `/exams/${exam.id}`)).problems.map(({ title }) => title), ['Soal kedua', PROBLEM.title])

  await student.must('POST', `/exams/${exam.id}/start`)
  assert.equal((await teacher.put(`/exams/${exam.id}`, input)).status, 409)
  await teacher.must('PUT', `/exams/${exam.id}`, { ...both, title: 'Judul baru', ends_at: input.ends_at + MINUTE })
  const detail = await teacher.must('GET', `/exams/${exam.id}`)
  assert.deepEqual([detail.title, detail.ends_at, detail.started, detail.points], ['Judul baru', input.ends_at + MINUTE, 1, 100])
})

test('isian ujian diperiksa', async (t) => {
  const { teacher, course, input, problem } = await classroom(t)
  const twice = [{ problem_id: problem.id, points: 1 }, { problem_id: problem.id, points: 2 }]
  const wrong = [
    { ...input, ends_at: input.starts_at }, { ...input, kind: 'kuis' }, { ...input, minutes: 0 }, { ...input, minutes: undefined },
    { ...input, problems: [] }, { ...input, problems: twice }, { ...input, problems: [{ problem_id: 999, points: 1 }] },
    { ...input, problems: [{ problem_id: problem.id, points: 0 }] }, { ...input, published_at: 1 },
  ]
  for (const body of wrong) assert.equal((await teacher.post(`/courses/${course.id}/exams`, body)).status, 422, JSON.stringify(body))
  assert.equal((await teacher.must('GET', `/courses/${course.id}`)).exams.length, 1)
})

test('menyimpan terlalu sering ditahan', async (t) => {
  const { student, exam, problem } = await classroom(t)
  const attempt = await student.must('POST', `/exams/${exam.id}/start`)
  const answers = await Promise.all(Array.from({ length: 130 }, () =>
    student.put(`/attempts/${attempt.id}/answers/${problem.id}`, { code: 'sama', version: 0 })))
  assert.equal(answers.filter(({ status }) => status === 429).length, 10)
})
