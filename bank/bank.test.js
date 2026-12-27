/** Bank soal adalah kode milik repositori ini sendiri, jadi aman dijalankan di sini. Kode mahasiswa tidak pernah. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { writeJson, writeValue, MAX_TEXT } from '../sandbox/values.js'
import { parseFields } from '../server/src/base/fields.ts'
import { problemFields } from '../server/src/problems/fields.ts'
import { BANK } from './index.js'

/** @param {string} code @param {string} name @param {string} args */
const call = (code, name, args) => runInNewContext(`${code};JSON.stringify([${name}(...${args})])`, {}, { timeout: 2000 }).slice(1, -1)

for (const problem of BANK) {
  test(`bank soal: ${problem.title}`, () => {
    assert.deepEqual({ ...parseFields(problemFields, problem) }, problem)
    assert.ok(problem.cases.some(({ hidden }) => hidden) && problem.cases.some(({ hidden }) => !hidden))
    for (const { args, expected } of problem.cases) {
      assert.equal(writeJson(call(problem.solution, problem.function_name, args)), writeJson(expected), `${problem.function_name}(${args})`)
    }
    const untouched = problem.cases.filter(({ args, expected }) => {
      const value = runInNewContext(`${problem.starter};${problem.function_name}(...${args})`)
      return writeValue(value, MAX_TEXT) === writeJson(expected)
    })
    assert.deepEqual(untouched, [], 'kode awal tidak boleh lulus kasus apa pun')
  })
}

test('judul dan nama fungsi di bank tidak kembar', () => {
  for (const key of /** @type {const} */ (['title', 'function_name'])) {
    assert.equal(new Set(BANK.map((problem) => problem[key])).size, BANK.length)
  }
})
