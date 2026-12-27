import assert from 'node:assert/strict'
import { test } from 'node:test'
import { VOTES, WORDS } from '../src/demo/answers.js'
import { tokenize } from '../src/similarity/tokens.js'
import { compareAll, fingerprint, GRAM, share, sharedLines, WINDOW, winnow } from '../src/similarity/winnowing.js'
import { classroom, PROBLEM } from './help.js'

const kinds = (code) => tokenize(code).map(({ kind }) => kind).join(' ')
const compare = (a, b, starter = '') => share(fingerprint(a, starter), fingerprint(b, starter))

test('token: nama, spasi, komentar, dan titik koma tidak berpengaruh', () => {
  assert.equal(kinds('let total = 0'), 'let nama = angka')
  assert.equal(kinds('/* hitung */ const  jumlah=12.5e3; // selesai'), 'let nama = angka')
  assert.equal(kinds('daftar.push("a\\"b", `x\n${y}`)'), 'nama . push ( teks , teks )')
  assert.equal(kinds('a >= b && c !== d ?? [...e]'), 'nama >= nama && nama !== nama ?? [ ... nama ]')
  assert.equal(kinds('return éa'), 'return nama')
  assert.deepEqual(tokenize('a\n/* x\n y */ b\n\nc').map(({ line }) => line), [1, 3, 5])
})

test('token: kode yang rusak atau jahat tetap selesai cepat', () => {
  const started = performance.now()
  for (const code of ['"', '`', '/*', '\\', "'\\", '/*'.repeat(5000), '"\\'.repeat(5000), '`${'.repeat(3000), '1.'.repeat(5000), '\u0301\u{1F600}']) tokenize(code)
  assert.ok(performance.now() - started < 500)
  assert.deepEqual(tokenize(''), [])
})

test('winnowing: potongan sama yang cukup panjang selalu ketahuan', () => {
  // Bilangan acak semu yang tetap, supaya pengujian ini selalu sama.
  let seed = 7
  const next = () => (seed = (seed * 48271) % 2147483647)
  for (let round = 0; round < 200; round++) {
    const common = Array.from({ length: WINDOW }, next)
    const around = () => Array.from({ length: next() % 20 }, next)
    const a = winnow([...around(), ...common, ...around()])
    const b = winnow([...around(), ...common, ...around()])
    assert.ok([...a].some((value) => b.has(value)))
  }
  assert.equal(winnow([]).size, 0)
  assert.deepEqual([...winnow([5, 3])], [3])
})

test('mengganti nama, komentar, dan titik koma tidak menurunkan kemiripan', () => {
  assert.deepEqual(compare(VOTES[0], VOTES[1]), { first: 1, second: 1 })
  assert.deepEqual(compare(WORDS[0], WORDS[1]), { first: 1, second: 1 })
})

test('cara yang berbeda menghasilkan kemiripan rendah', () => {
  for (const [a, b] of [[WORDS[0], WORDS[2]], [WORDS[2], WORDS[4]], [VOTES[0], VOTES[2]]]) {
    const { first, second } = compare(a, b)
    assert.ok(first < 0.5 && second < 0.5, `${first} ${second}`)
  }
})

test('jawaban pendek di dalam jawaban panjang terlihat dari dua angka yang berbeda', () => {
  const { first, second } = compare(WORDS[0], WORDS[0] + VOTES[2] + WORDS[4])
  assert.ok(first > 0.8, String(first))
  assert.ok(second < 0.5, String(second))
})

test('kode awal dari pengajar tidak dihitung', () => {
  const starter = VOTES[0]
  assert.equal(fingerprint(starter, starter).chosen.size, 0)
  // Tanpa mengenali kode awal, bagian yang memang sama untuk semua orang membuat keduanya tampak mirip.
  assert.ok(compare(starter + WORDS[2], starter + WORDS[4]).first > 0.5)
  assert.ok(compare(starter + WORDS[2], starter + WORDS[4], starter).first < 0.1)
})

test('sorotan hanya mengenai baris yang mirip', () => {
  const [first, second] = [WORDS[2] + VOTES[0], WORDS[4] + VOTES[1]]
  const lines = sharedLines(fingerprint(first, ''), fingerprint(second, ''), '')
  const start = WORDS[2].split('\n').length
  assert.ok(lines.length >= 10)
  // Potongan di perbatasan boleh terbawa: `return ... }` diikuti fungsi berikutnya.
  assert.ok(lines.every((line) => line >= start - 2), lines.join())
})

test('semua pasangan dibandingkan tanpa memacetkan server', async () => {
  const letters = 'abcdefgh'
  const long = (seed) => Array.from({ length: 1200 }, (_, i) => `x${'+-*/%<>&'[(i * seed + (i >> 3)) % 8]}${letters[i % 8]}`).join('').slice(0, 10_000)
  const answers = Array.from({ length: 60 }, (_, i) => ({ prints: fingerprint(long(i + 1), '') }))
  let turns = 0
  let running = true
  const other = () => running && (turns++, setImmediate(other))
  setImmediate(other)
  const pairs = await compareAll(answers)
  running = false
  assert.equal(pairs.length, (60 * 59) / 2)
  assert.ok(pairs[0].first_share >= pairs.at(-1).first_share)
  assert.ok(turns >= answers.length, `permintaan lain hanya mendapat ${turns} giliran`)
})

test('halaman kemiripan: pasangan diurutkan, dan yang terlalu pendek dilewati', async (t) => {
  const { app, teacher, course, exam, problem } = await classroom(t)
  const ids = []
  for (const [name, code] of [['budi', VOTES[0]], ['citra', VOTES[2]], ['dimas', VOTES[1]], ['eka', PROBLEM.solution]]) {
    const client = await app.signIn(name)
    await client.must('POST', '/courses/join', { code: course.code })
    const attempt = await client.must('POST', `/exams/${exam.id}/start`)
    await client.must('PUT', `/attempts/${attempt.id}/answers/${problem.id}`, { code, version: 0 })
    ids.push(attempt.id)
  }
  const result = await teacher.must('GET', `/exams/${exam.id}/similarity?problem=${problem.id}`)
  assert.deepEqual([result.compared, result.too_short], [3, 1])
  assert.deepEqual([result.pairs[0].first.name, result.pairs[0].second.name, result.pairs[0].first_share], ['Uji budi', 'Uji dimas', 1])
  assert.ok(result.median < 0.5)

  const pair = await teacher.must('GET', `/exams/${exam.id}/similarity/pair?problem=${problem.id}&first=${ids[0]}&second=${ids[2]}`)
  assert.equal(pair.first.code, VOTES[0])
  assert.deepEqual(pair.first.lines, pair.second.lines)
  assert.equal((await teacher.get(`/exams/${exam.id}/similarity/pair?problem=${problem.id}&first=${ids[0]}&second=999`)).status, 404)
  assert.equal((await teacher.get(`/exams/${exam.id}/similarity?problem=999`)).status, 404)
  assert.equal((await teacher.get(`/exams/${exam.id}/similarity`)).status, 422)
})
