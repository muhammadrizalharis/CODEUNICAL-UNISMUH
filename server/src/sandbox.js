// @ts-check
/**
 * Halaman sandbox. Ini satu-satunya halaman dengan CSP lain, dan server hanya mengirim naskahnya: kode mahasiswa
 * dijalankan oleh peramban. Penjelasan lengkapnya ada di docs/SANDBOX.md.
 */
import { createHash } from 'node:crypto'
import { startRunner } from '../../sandbox/runner.js'
import { MAX_TEXT, writeValue } from '../../sandbox/values.js'
import { prepareWorker } from '../../sandbox/worker.js'
import { Reply } from './base/reply.ts'

export function sandboxPage() {
  const prelude = `'use strict'; const __run = (${prepareWorker})(${writeValue}, ${MAX_TEXT})`
  // `<` ditulis sebagai kode, supaya naskahnya tidak bisa menutup elemen script lebih awal.
  const literal = JSON.stringify(prelude).replaceAll('<', '\\u003c')
  const script = `(${startRunner})(${literal}, ${MAX_TEXT})`
  const digest = createHash('sha256').update(script).digest('base64')
  return new Reply(200, `<!doctype html><html lang="id"><meta charset="utf-8"><title>Sandbox</title><script>${script}</script></html>`, {
    'Content-Type': 'text/html; charset=utf-8',
    // `sandbox` di sini membuat halaman ini tetap terasing walau alamatnya dibuka langsung.
    'Content-Security-Policy':
      `default-src 'none'; script-src 'sha256-${digest}'; worker-src blob:; sandbox allow-scripts; ` +
      "frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
    'X-Frame-Options': 'SAMEORIGIN',
  })
}
