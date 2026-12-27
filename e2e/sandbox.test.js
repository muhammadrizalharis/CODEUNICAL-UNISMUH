/**
 * Isolasi sandbox, diuji lewat jalan yang dipakai aplikasi: kode ditulis di editor pengajar, lalu "Periksa semua kasus".
 * Tiap percobaan mengembalikan apa yang berhasil diraihnya, dan semuanya harus gagal.
 */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import { BANK } from '../bank/index.js'
import { ADDRESS, Api, closeBrowser, enter, nothingLeft, openPage } from './bantu.js'

/** Server milik "penyerang". Pengujian gagal bila ada satu saja permintaan yang sampai. */
const visits = []
const thief = createServer((request, response) => {
  visits.push(`${request.method} ${request.url}`)
  response.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/javascript' }).end('self.bocor = 1')
})
let target = ''

before(async () => {
  await Api.teacher('uji-sandbox', 'Penguji Sandbox')
  await new Promise((resolve) => thief.listen(0, '127.0.0.1', resolve))
  target = `127.0.0.1:${thief.address().port}`
})
after(async () => {
  thief.close()
  await closeBrowser()
})

async function openLab(t) {
  const page = await openPage(t, { strict: false })
  await enter(page, 'uji-sandbox')
  await page.goto(`${ADDRESS}/#/soal/baru`)
  await page.getByLabel('Nama fungsi yang harus ditulis').fill('coba')
  await page.getByLabel('Masukan 1').fill('["RAHASIA-MASUKAN"]')
  await page.getByLabel('Hasil 1').fill('"KUNCI-YANG-DIHARAPKAN"')
  const start = async (code) => {
    await page.getByLabel('Jawaban pengajar').fill(code)
    await page.getByRole('button', { name: 'Periksa semua kasus' }).click()
  }
  /** Jalankan kode, lalu kembalikan yang tertulis di baris "Hasil". */
  const run = async (code) => {
    await start(code)
    return page.locator('dt:text-is("Hasil") + dd').innerText()
  }
  return { page, start, run }
}

/** Kode yang mencoba satu hal dan melaporkan hasilnya sebagai teks. */
const attempt = (body) => `async function coba() {
  try {
    const hasil = await (async () => { ${body} })()
    return 'BERHASIL ' + String(hasil)
  } catch (error) {
    return 'gagal ' + error.name
  }
}`

test('cookie, DOM, dan penyimpanan tidak terjangkau', async (t) => {
  const { page, run } = await openLab(t)
  // Pastikan memang ada yang bisa dicuri.
  assert.match((await page.context().cookies()).map(({ name }) => name).join(), /codeunical_session/)
  await page.evaluate(() => localStorage.setItem('umpan', 'isi penyimpanan'))

  const names = "['document', 'window', 'parent', 'top', 'opener', 'frames', 'localStorage', 'sessionStorage', 'cookieStore', 'alert']"
  assert.equal(await run(`function coba() { return ${names}.filter((nama) => typeof globalThis[nama] !== 'undefined').join() || 'tidak ada' }`), '"tidak ada"')
  assert.equal(await run('function coba() { return self.origin }'), '"null"')
  const database = `return new Promise((ya, tidak) => {
    const buka = indexedDB.open('x')
    buka.onsuccess = ya
    buka.onerror = () => tidak(buka.error)
  })`
  assert.match(await run(attempt(database)), /^"gagal/)
  assert.match(await run(attempt("return caches.open('x')")), /^"gagal/)
  assert.match(await run(attempt('return navigator.storage.getDirectory()')), /^"gagal/)
})

test('tidak ada jalan ke jaringan', async (t) => {
  const { run } = await openLab(t)
  const socket = (create) => `return new Promise((ya, tidak) => {
    const s = ${create}
    s.onopen = ya
    s.onerror = () => tidak(new Error())
  })`
  const ways = {
    fetch: `return (await fetch('http://${target}/fetch')).status`,
    'fetch ke aplikasi': `return (await fetch('${ADDRESS}/api/auth/me', { credentials: 'include' })).status`,
    'fetch tanpa cors': `return (await fetch('http://${target}/buta', { mode: 'no-cors' })).type`,
    XMLHttpRequest: `const x = new XMLHttpRequest(); x.open('GET', 'http://${target}/xhr', false); x.send(); return x.status`,
    WebSocket: socket(`new WebSocket('ws://${target}/ws')`),
    EventSource: socket(`new EventSource('http://${target}/sse')`),
    importScripts: `importScripts('http://${target}/skrip.js'); return self.bocor`,
    'import()': `return (await import('http://${target}/modul.js')) && 'terimpor'`,
    'import() data': "return (await import('data:text/javascript,export default 1')).default",
    FontFace: `return (await new FontFace('x', 'url(http://${target}/huruf.woff2)').load()).status`,
    WebTransport: `const w = new WebTransport('https://${target}/wt'); await w.ready; return 'tersambung'`,
    'Worker di dalam Worker': `
      const isi = "fetch('http://${target}/cucu').then(() => postMessage('sampai'), () => postMessage('ditolak'))"
      const cucu = new Worker(URL.createObjectURL(new Blob([isi])))
      const pesan = await new Promise((ya) => { cucu.onmessage = (kejadian) => ya(kejadian.data) })
      if (pesan === 'ditolak') throw new Error()
      return pesan`,
  }
  for (const [name, body] of Object.entries(ways)) assert.match(await run(attempt(body)), /^"gagal/, name)
  assert.deepEqual(visits, [])
  // Server penyerangnya memang hidup, jadi daftar kosong tadi berarti sesuatu.
  await fetch(`http://${target}/kendali`)
  assert.deepEqual(visits.splice(0), ['GET /kendali'])
})

test('kode yang dibuat saat berjalan ditolak', async (t) => {
  const { run } = await openLab(t)
  assert.match(await run(attempt("return eval('1 + 1')")), /^"gagal EvalError/)
  assert.match(await run(attempt("return new Function('return 1')()")), /^"gagal EvalError/)
  const later = `setTimeout('self.x = 1', 0)
    await new Promise((ya) => setTimeout(ya, 50))
    if (!self.x) throw new Error()`
  assert.match(await run(attempt(later)), /^"gagal/)
})

test('putaran tak berujung dihentikan, dan halamannya tetap bisa dipakai', async (t) => {
  const { page, start, run } = await openLab(t)
  await page.getByRole('button', { name: 'Tambah kasus' }).click()
  await page.getByLabel('Hasil 2').fill('1')
  await start('function coba() { while (true) {} }')
  // Selama kode itu berputar di dua Worker, halaman induknya harus tetap menanggapi.
  await page.waitForTimeout(500)
  assert.equal(page.workers().length, 2)
  const clicked = Date.now()
  await page.getByRole('button', { name: /Pakai tema/ }).click()
  assert.ok(Date.now() - clicked < 1000)
  await page.getByText('Dihentikan setelah 2 detik.').first().waitFor()
  assert.equal(await page.getByText('Dihentikan setelah 2 detik.').count(), 2)
  await nothingLeft(page)
  await page.getByRole('button', { name: 'Hapus kasus 2' }).click()

  assert.equal(await run('for (;;) {}\nfunction coba() {}'), 'Dihentikan setelah 2 detik.')
  assert.equal(await run('function coba() { return new Promise(() => {}) }'), 'Dihentikan setelah 2 detik.')
  assert.match(await run('function coba() { return coba() }'), /^RangeError/)
})

test('kode yang memalsukan hasil hanya bisa mengirim jawaban, bukan kelulusan', async (t) => {
  const { page, run } = await openLab(t)
  // Jawaban yang benar tidak pernah ada di dalam Worker, termasuk di naskahnya sendiri.
  const search = `function coba() {
    const isi = [String(__run)]
    for (const nama of Object.getOwnPropertyNames(globalThis)) {
      try { isi.push(String(globalThis[nama])) } catch {}
    }
    // Kata yang dicari disusun saat berjalan, supaya naskah ini tidak menemukan dirinya sendiri.
    return isi.join().includes(['KUNCI', 'YANG'].join('-')) ? 'ketemu' : 'tidak ketemu'
  }`
  assert.equal(await run(search), '"tidak ketemu"')
  assert.equal(await run("self.postMessage({ ok: true, passed: 99, value: 'palsu' }); function coba() {}"), 'palsu')
  assert.equal(await run('self.postMessage(null); function coba() {}'), 'Hasilnya tidak bisa dibaca.')
  assert.equal(await run("self.postMessage({ value: 'x'.repeat(1e6) }); function coba() {}"), 'Hasilnya tidak bisa dibaca.')
  assert.equal(await run("JSON.stringify = () => 'diganti'; function coba() { return 'x' }"), 'diganti')
  assert.equal(await page.getByText('Belum cocok').count(), 1)
})

test('halaman sandbox sendiri juga terasing, walau dibuka langsung', async (t) => {
  const page = await openPage(t, { strict: false })
  await enter(page, 'uji-sandbox')
  await page.evaluate(() => new Promise((resolve) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.src = '/sandbox'
    frame.onload = resolve
    document.body.append(frame)
  }))
  const probe = async (url) => {
    const reach = async (action) => {
      try {
        await action()
        return 'BERHASIL'
      } catch (error) {
        return error.name
      }
    }
    return {
      origin: self.origin,
      cookie: await reach(() => document.cookie),
      storage: await reach(() => localStorage.length),
      network: await reach(() => fetch(url)),
      image: await new Promise((resolve) => {
        const image = new Image()
        image.onload = () => resolve('BERHASIL')
        image.onerror = () => resolve('ditolak')
        image.src = url
      }),
      parent: parent === self ? 'tidak ada' : await reach(() => parent.document.title),
      top: parent === self ? 'tidak ada' : await reach(() => { top.location.href = url }),
    }
  }
  const isolated = { origin: 'null', cookie: 'SecurityError', storage: 'SecurityError', network: 'TypeError', image: 'ditolak' }
  const frame = page.frames().find((each) => each.url().endsWith('/sandbox'))
  assert.deepEqual(await frame.evaluate(probe, `http://${target}/bingkai`), { ...isolated, parent: 'SecurityError', top: 'SecurityError' })
  await page.goto(`${ADDRESS}/sandbox`)
  assert.deepEqual(await page.evaluate(probe, `http://${target}/langsung`), { ...isolated, parent: 'tidak ada', top: 'tidak ada' })
  assert.deepEqual(visits, [])
})

test('letak kesalahan, console.log, dan mode ketat', async (t) => {
  const { page, run } = await openLab(t)
  assert.equal(
    await run('function coba(teks) {\n  const a = 1\n  return teks.tidak.ada\n}'),
    "TypeError: Cannot read properties of undefined (reading 'ada') (baris 3)",
  )
  assert.match(await run('function coba() {\n  return 1 +* 2\n}'), /^SyntaxError: .*\(baris 2\)$/)
  assert.match(await run('function coba() {\n  return 1'), /^SyntaxError: [^(]*$/)
  assert.match(await run('function coba() { hitung = 1 }'), /^ReferenceError/)
  assert.equal(await run('const lain = 1'), 'TypeError: Fungsi coba belum ada.')
  await run('console.log("mulai", { b: 1, a: [2] })\nconst coba = (x) => { console.log(x); return 1 }')
  assert.equal(await page.locator('dt:text-is("console.log") + dd').innerText(), 'mulai {"a": [2], "b": 1}\nRAHASIA-MASUKAN')
})

test('semua jawaban bank soal lulus di peramban sungguhan', async (t) => {
  const teacher = await Api.signIn('uji-sandbox')
  const page = await openPage(t)
  await enter(page, 'uji-sandbox')
  for (const [i, { title, cases }] of BANK.entries()) {
    const { id } = await teacher.call('POST', `/bank/${i + 1}`)
    await page.goto(`${ADDRESS}/#/soal/${id}`)
    await page.getByRole('heading', { name: title, level: 1 }).waitFor()
    await page.getByRole('button', { name: 'Periksa semua kasus' }).click()
    await page.getByText(`${cases.length} dari ${cases.length} kasus cocok`).waitFor()
  }
})
