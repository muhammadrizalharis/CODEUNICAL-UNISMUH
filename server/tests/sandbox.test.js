/** Bagian sandbox yang bisa diuji tanpa peramban. Isolasinya sendiri diuji di e2e/sandbox.test.js. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { MAX_TEXT, writeJson, writeValue } from '../../sandbox/values.js'
import { send, start } from './help.js'

const write = (value) => writeValue(value, MAX_TEXT)

test('halaman sandbox punya CSP sendiri, dan hanya halaman itu', async (t) => {
  const app = await start(t)
  const { headers, body, status } = await send(app.port, { path: '/sandbox' })
  assert.equal(status, 200)
  const script = /<script>([^]*)<\/script>/.exec(body)[1]
  const digest = createHash('sha256').update(script).digest('base64')
  assert.equal(
    headers['content-security-policy'],
    `default-src 'none'; script-src 'sha256-${digest}'; worker-src blob:; sandbox allow-scripts; ` +
      "frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
  )
  assert.equal(headers['x-frame-options'], 'SAMEORIGIN')
  assert.equal(body.split('<script').length, 2)

  for (const path of ['/', '/sandbox/', '/sandbox.html', '/api/health']) {
    const policy = String((await send(app.port, { path })).headers['content-security-policy'])
    assert.doesNotMatch(policy, /blob:|sha256|unsafe/, path)
    assert.match(policy, /frame-src 'self'/)
  }
})

test('teks baku: urutan kunci dan pembulatan', () => {
  assert.equal(write({ b: [1, 'x'], a: null }), '{"a": null, "b": [1, "x"]}')
  assert.equal(write({ a: 1, b: 2 }), write({ b: 2, a: 1 }))
  assert.equal(write(0.1 + 0.2), write(0.3))
  assert.equal(write(-0), '0')
  assert.notEqual(write(0.3), write(0.3000001))
  assert.notEqual(write(1234567890123), write(1234567890124))
  assert.equal(writeJson('{ "b": 1.50, "a": "é" }'), '{"a": "é", "b": 1.5}')
})

test('teks baku: nilai yang tidak ada di JSON tidak disamakan dengan null', () => {
  const values = [null, undefined, NaN, Infinity, -Infinity, 1n, () => 1, new Map(), new Date(0), '', 'null', [], {}, [null], [undefined], false]
  const texts = values.map(write)
  assert.equal(new Set(texts).size, values.length - 0, texts.join(' | '))
  assert.equal(write([, 1]), '[undefined, 1]')
  assert.equal(write(Object.assign(Object.create(null), { a: 1 })), '{"a": 1}')
})

test('teks baku: hasil yang terlalu besar, dalam, atau berputar ditolak dengan cepat', () => {
  const loop = []
  loop.push(loop)
  let deep = []
  for (let i = 0; i < 5000; i++) deep = [deep]
  const started = performance.now()
  assert.throws(() => write(loop), /dirinya sendiri/)
  assert.throws(() => write(deep), /terlalu dalam/)
  for (const large of [new Array(1e9), 'x'.repeat(MAX_TEXT), { ['k'.repeat(MAX_TEXT)]: 1 }]) assert.throws(() => write(large), /terlalu panjang/)
  assert.ok(performance.now() - started < 1000)
  // Objek yang sama boleh muncul dua kali selama tidak berputar.
  const twin = { a: 1 }
  assert.equal(write([twin, twin]), '[{"a": 1}, {"a": 1}]')
})
