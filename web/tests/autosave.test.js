import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AutoSave } from '../src/exam/autosave.js'
import { countdown, writeDuration } from '../src/exam/clock.js'

/** Server tiruan yang menerima, menolak, atau putus sesuai `fail`, ditambah draf di memori. */
function setup(t, { draft = null, saved = { code: 'awal', version: 0 } } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const world = { sent: [], fail: null, draft, statuses: [], server: { ...saved } }
  const save = new AutoSave({
    saved,
    async send({ code, version }) {
      world.sent.push(code)
      if (world.fail) throw world.fail
      if (version !== world.server.version) throw { status: 409, message: 'bentrok' }
      world.server = { code, version: version + 1 }
      return { version: version + 1 }
    },
    drafts: { read: () => world.draft, write: (value) => (world.draft = value), clear: () => (world.draft = null) },
    onChange: () => world.statuses.push(save.status),
  })
  const wait = async (ms) => {
    t.mock.timers.tick(ms)
    for (let i = 0; i < 10; i++) await null
  }
  return { world, save, wait }
}

test('ketikan disimpan ke draf seketika dan ke server setelah jeda', async (t) => {
  const { world, save, wait } = setup(t)
  save.edit('a')
  save.edit('ab')
  assert.deepEqual([world.draft.code, save.status, world.sent], ['ab', 'waiting', []])
  await wait(1500)
  assert.deepEqual([world.sent, save.status, save.version, world.draft], [['ab'], 'saved', 1, null])
  assert.equal(await save.flush(), true)
  assert.deepEqual(world.sent, ['ab'])
})

test('mengetik tanpa henti tetap disimpan berkala', async (t) => {
  const { world, save, wait } = setup(t)
  for (let i = 0; i < 20; i++) {
    save.edit(`ketikan ${i}`)
    await wait(500)
  }
  assert.ok(world.sent.length >= 1 && world.sent.length <= 3, String(world.sent.length))
})

test('koneksi putus: diulang sampai berhasil, dan draf tidak hilang', async (t) => {
  const { world, save, wait } = setup(t)
  world.fail = { status: 0, message: 'putus' }
  save.edit('penting')
  await wait(1500)
  assert.deepEqual([save.status, save.message, world.draft.code], ['retrying', 'putus', 'penting'])
  await wait(3000)
  assert.equal(world.sent.length, 2)
  world.fail = null
  await wait(3000)
  assert.deepEqual([save.status, world.server.code, world.draft], ['saved', 'penting', null])
})

test('ketikan yang datang selama pengiriman ikut terkirim', async (t) => {
  const { world, save, wait } = setup(t)
  save.edit('satu')
  const sending = save.flush()
  save.edit('dua')
  assert.equal(await sending, true)
  await wait(0)
  assert.deepEqual([world.sent, world.server.code, save.status], [['satu', 'dua'], 'dua', 'saved'])
})

test('membuka lagi setelah putus melanjutkan dari draf', async (t) => {
  const { world, save } = setup(t, { draft: { code: 'dari draf', version: 3 }, saved: { code: 'di server', version: 3 } })
  assert.deepEqual([save.code, save.status], ['dari draf', 'waiting'])
  assert.equal(await save.flush(), true)
  assert.deepEqual([world.server.code, save.status], ['dari draf', 'saved'])
})

test('bentrok dengan tab lain tidak ditimpa sampai orangnya memilih', async (t) => {
  const { world, save, wait } = setup(t)
  world.server = { code: 'dari tab lain', version: 1 }
  save.edit('dari sini')
  await wait(1500)
  assert.equal(save.status, 'conflict')
  save.edit('dari sini juga')
  await wait(10_000)
  assert.deepEqual([world.sent.length, world.server.code], [1, 'dari tab lain'])

  save.resolve(world.server, true)
  await wait(0)
  assert.deepEqual([world.server.code, save.status], ['dari sini juga', 'saved'])
})

test('draf dari versi lama dianggap bentrok, dan versi server bisa dipilih', async (t) => {
  const { world, save, wait } = setup(t, { draft: { code: 'draf lama', version: 1 }, saved: { code: 'baru', version: 2 } })
  await wait(10_000)
  assert.deepEqual([save.status, world.sent], ['conflict', []])
  save.resolve(world.server, false)
  assert.deepEqual([save.code, save.status, world.draft], ['baru', 'saved', null])
})

test('setelah waktu habis tidak ada yang dikirim lagi', async (t) => {
  const { world, save, wait } = setup(t)
  world.fail = { status: 403, message: 'habis' }
  save.edit('terlambat')
  await wait(1500)
  save.edit('masih mengetik')
  await wait(20_000)
  assert.deepEqual([save.status, world.sent.length, world.draft, await save.flush()], ['closed', 1, null, false])
})

test('hitung mundur mengikuti jam server walau jam komputer salah', (t) => {
  let now = 5000
  t.mock.method(performance, 'now', () => now)
  const left = countdown(1_000_000, 1_090_000)
  assert.equal(left(), 90_000)
  now += 30_000
  assert.equal(left(), 60_000)
  now += 100_000
  assert.equal(left(), 0)
})

test('sisa waktu ditulis pendek', () => {
  assert.deepEqual([0, 59_001, 60_000, 3_599_000, 3_600_000, 90_061_000, 200_000_000].map(writeDuration),
    ['00:00', '01:00', '01:00', '59:59', '1:00:00', '1 hari 1 jam', '2 hari 7 jam'])
})
