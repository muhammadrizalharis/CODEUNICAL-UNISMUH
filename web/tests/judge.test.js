import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countPassed, judge } from '../src/sandbox/judge.js'

const cases = [{ args: ' [1, "a"] ', expected: '{"b": 1, "a": [2]}' }, { args: '[]', expected: 'null' }]

test('hasil dinilai dari teks bakunya', () => {
  const results = judge('coba', cases, [{ value: '{"a": [2], "b": 1}', logs: [], ms: 3 }, { value: 'undefined', logs: ['x'], ms: 1 }], 2000)
  assert.deepEqual(results.map(({ ok, call }) => [ok, call]), [[true, 'coba(1, "a")'], [false, 'coba()']])
  assert.equal(countPassed(results), 1)
})

test('kesalahan dan waktu habis tidak pernah dianggap benar', () => {
  const results = judge('coba', cases, [{ error: 'null', line: 4, logs: [], ms: 1 }, { timeout: true, logs: [], ms: 2000 }], 2000)
  assert.deepEqual(results.map(({ ok, got, line }) => [ok, got, line]), [[false, 'null', 4], [false, 'Dihentikan setelah 2 detik.', 0]])
})

test('hasil yang kurang tidak dianggap lulus', () => {
  assert.throws(() => judge('coba', cases, [{ value: 'null', logs: [], ms: 1 }], 2000), /tidak mengembalikan semua/)
})
