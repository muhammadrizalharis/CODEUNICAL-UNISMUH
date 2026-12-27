import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BANK } from '../../bank/index.js'
import { classroom, PROBLEM, start } from './help.js'

test('soal diperiksa saat disimpan', async (t) => {
  const app = await start(t)
  const teacher = await app.signIn('guru', 'teacher')
  const withCase = (change) => ({ ...PROBLEM, cases: [{ ...PROBLEM.cases[0], ...change }] })
  const wrong = [
    { ...PROBLEM, title: '' }, { ...PROBLEM, function_name: '2x' }, { ...PROBLEM, function_name: 'a b' }, { ...PROBLEM, function_name: 'a)(' },
    { ...PROBLEM, function_name: 'return' }, { ...PROBLEM, cases: [] }, { ...PROBLEM, cases: Array(31).fill(PROBLEM.cases[0]) },
    { ...PROBLEM, solution: 'x'.repeat(10_001) }, { ...PROBLEM, teacher_id: 1 },
    withCase({ args: '1, 2' }), withCase({ args: '{"a": 1}' }), withCase({ expected: 'tiga' }), withCase({ expected: '' }), withCase({ hidden: 'mungkin' }),
  ]
  for (const body of wrong) {
    const answer = await teacher.post('/problems', body)
    assert.equal(answer.status, 422, JSON.stringify(body).slice(0, 200))
  }
  const { body } = await teacher.post('/problems', withCase({ args: '[' }))
  assert.match(body.detail, /^Kasus uji nomor 1: Masukan harus JSON yang benar/)
  assert.deepEqual((await teacher.get('/problems')).body, [])
})

test('soal hanya terlihat dan bisa dipakai oleh pembuatnya', async (t) => {
  const { app, teacher, problem, input } = await classroom(t)
  const other = await app.signIn('guru-lain', 'teacher')
  assert.deepEqual((await other.get('/problems')).body, [])
  assert.equal((await other.get(`/problems/${problem.id}`)).status, 404)
  assert.equal((await other.put(`/problems/${problem.id}`, PROBLEM)).status, 404)
  assert.equal((await other.remove(`/problems/${problem.id}`)).status, 404)

  // Memakai soal orang lain di ujian sendiri akan membocorkan contohnya.
  const course = await other.must('POST', '/courses', { name: 'Kelas lain' })
  assert.equal((await other.post(`/courses/${course.id}/exams`, input)).status, 422)
  assert.deepEqual((await other.must('GET', `/courses/${course.id}`)).exams, [])
  assert.deepEqual((await teacher.must('GET', '/problems')).map(({ visible, hidden, used }) => [visible, hidden, used]), [[1, 2, 1]])
})

test('mengubah soal menyimpan kode apa adanya', async (t) => {
  const app = await start(t)
  const teacher = await app.signIn('guru', 'teacher')
  const { id } = await teacher.must('POST', '/problems', PROBLEM)
  const starter = '  // menjorok\r\n\tfunction tambah() {}\n\n'
  const changed = await teacher.must('PUT', `/problems/${id}`, { ...PROBLEM, starter, cases: PROBLEM.cases.slice(0, 1) })
  assert.equal(changed.starter, '  // menjorok\n\tfunction tambah() {}\n\n')
  assert.equal(changed.cases.length, 1)
})

test('soal dari bank disalin menjadi milik sendiri', async (t) => {
  const app = await start(t)
  const teacher = await app.signIn('guru', 'teacher')
  const list = await teacher.must('GET', '/bank')
  assert.equal(list.length, BANK.length)
  assert.deepEqual(Object.keys(list[0]), ['id', 'title', 'description'])
  const copy = await teacher.must('POST', `/bank/${list[2].id}`)
  assert.equal(copy.title, BANK[2].title)
  assert.deepEqual((await teacher.must('GET', `/problems/${copy.id}`)).cases, BANK[2].cases)
  assert.equal((await teacher.post('/bank/999')).status, 404)
})
