// @ts-check
/**
 * Membandingkan hasil dari sandbox dengan hasil yang diharapkan. Ini dikerjakan di aplikasi, bukan di sandbox,
 * supaya kode mahasiswa tidak pernah berada satu ruang dengan jawabannya.
 */
import { writeJson } from '../../../sandbox/values.js'

/**
 * @typedef {object} CaseResult
 * @property {boolean} ok
 * @property {string} call pemanggilan seperti yang akan ditulis di kode, misalnya `tambah(1, 2)`
 * @property {string} expected
 * @property {string} got hasil atau pesan kesalahannya
 * @property {number} line baris kesalahan di kode mahasiswa; 0 bila tidak diketahui
 * @property {string[]} logs
 * @property {number} ms
 */

/**
 * @param {string} name
 * @param {{ args: string, expected: string }[]} cases
 * @param {import('../../../sandbox/runner.js').Outcome[]} outcomes
 * @param {number} limit
 * @returns {CaseResult[]}
 */
export function judge(name, cases, outcomes, limit) {
  return cases.map(({ args, expected }, i) => {
    const outcome = outcomes[i]
    if (!outcome) throw new Error('Sandbox tidak mengembalikan semua hasil.')
    const wanted = writeJson(expected)
    return {
      ok: outcome.value === wanted,
      call: `${name}(${args.trim().slice(1, -1).trim()})`,
      expected: wanted,
      got: outcome.timeout ? `Dihentikan setelah ${limit / 1000} detik.` : outcome.value ?? outcome.error ?? '',
      line: outcome.line ?? 0,
      logs: outcome.logs,
      ms: outcome.ms,
    }
  })
}

/** @param {CaseResult[]} results */
export const countPassed = (results) => results.filter(({ ok }) => ok).length
