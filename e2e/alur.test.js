/** Alur lengkap lewat peramban sungguhan, terhadap container yang sedang berjalan. */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import {
  ADDRESS, ADMIN, ADMIN_PASSWORD, Api, closeBrowser, enter, MINUTE, nothingLeft, openMenu, openPage, PASSWORD, register, signIn,
} from './bantu.js'

const TEACHER = 'uji-pengajar'
const STUDENT = 'uji-mahasiswa'
const LONG = 'katayangsangatpanjangsekali'.repeat(3)
let teacher
let student
let course
let problem

before(async () => {
  teacher = await Api.teacher(TEACHER, 'Bu Pengajar')
  course = await teacher.call('POST', '/courses', { name: 'Kelas Uji' })
  problem = await teacher.call('POST', '/bank/5')
  // Namanya sengaja panjang, supaya tampilan yang meluap ketahuan.
  student = await addStudent(STUDENT, `Mahasiswa ${LONG}`.slice(0, 60))
})
after(closeBrowser)

/** Ujian baru yang sedang dibuka. `changes` menimpa isiannya. */
function addExam(title, changes = {}) {
  return teacher.call('POST', `/courses/${course.id}/exams`, {
    title,
    kind: 'exam',
    starts_at: Date.now() - MINUTE,
    ends_at: Date.now() + 60 * MINUTE,
    minutes: null,
    problems: [{ problem_id: problem.id, points: 40 }],
    ...changes,
  })
}

/** Tutup ujian sekarang juga, seperti pengajar yang memajukan waktu selesainya. */
async function closeExam(id) {
  const { title, kind, starts_at, minutes, problems } = await teacher.call('GET', `/exams/${id}`)
  await teacher.call('PUT', `/exams/${id}`, {
    title, kind, starts_at, minutes, ends_at: Date.now() - 1, problems: problems.map(({ problem_id, points }) => ({ problem_id, points })),
  })
}

async function addStudent(username, name) {
  const api = await Api.register(username, name)
  await api.call('POST', '/courses/join', { code: course.code })
  return api
}

const editor = (page) => page.getByLabel(`Jawaban ${problem.title}`)

/** Masuk sebagai mahasiswa dan mulai mengerjakan. */
async function openExam(t, exam, options) {
  const page = await openPage(t, options)
  await enter(page, STUDENT)
  await page.goto(`${ADDRESS}/#/ujian/${exam.id}`)
  await page.getByRole('button', { name: 'Mulai mengerjakan' }).click()
  await editor(page).waitFor()
  return page
}

const savedOnServer = async (page) => {
  const id = /kerjakan\/(\d+)/.exec(page.url())[1]
  return (await student.call('GET', `/attempts/${id}`)).problems[0].code
}

test('dari membuat kelas sampai nilainya diumumkan', async (t) => {
  const admin = await openPage(t)
  await register(admin, 'uji-guru-baru', 'Guru Baru')
  assert.equal(await admin.getByRole('link', { name: 'Soal' }).count(), 0)
  await admin.getByRole('button', { name: 'Keluar' }).click()
  await enter(admin, ADMIN, ADMIN_PASSWORD)
  await openMenu(admin, 'Admin')
  await admin.getByLabel('Peran uji-guru-baru').selectOption('Pengajar')
  await admin.getByRole('list', { name: 'Catatan audit' }).waitFor()

  const page = await openPage(t)
  await enter(page, 'uji-guru-baru')
  await page.getByRole('link', { name: 'Buka soal' }).click()
  await page.getByRole('button', { name: 'Salin Ongkos parkir' }).click()
  await page.getByText('Ongkos parkir disalin ke soal Anda.').waitFor()
  await openMenu(page, 'Kelas')
  await page.getByLabel('Nama kelas').fill('Algoritma <b>A</b>')
  await page.getByRole('button', { name: 'Buat kelas' }).click()
  await page.getByRole('heading', { name: 'Algoritma <b>A</b>' }).waitFor()
  const code = await page.getByLabel('Kode gabung').innerText()
  await page.getByRole('link', { name: 'Buat ujian atau latihan' }).click()
  await page.getByLabel('Judul').fill('Kuis satu')
  await page.getByLabel('Dibuka').fill('2024-01-01T08:00')
  await page.getByLabel('Menit untuk tiap orang').fill('30')
  await page.getByRole('checkbox', { name: 'Ongkos parkir' }).check()
  await page.getByLabel('Poin untuk Ongkos parkir').fill('50')
  await page.getByRole('button', { name: 'Simpan ujian' }).click()
  await page.getByText('0 orang sudah mulai').waitFor()

  const student = await openPage(t)
  await register(student, 'uji-siswa', 'Siswa Uji')
  await student.getByLabel('Kode gabung').fill('SALAH-SALAH')
  await student.getByRole('button', { name: 'Gabung' }).click()
  await student.getByRole('alert').filter({ hasText: 'tidak berlaku' }).waitFor()
  await student.getByLabel('Kode gabung').fill(code)
  await student.getByRole('button', { name: 'Gabung' }).click()
  await student.getByRole('link', { name: 'Kuis satu' }).click()
  await student.getByText('30 menit sejak mulai').waitFor()
  await student.getByRole('button', { name: 'Mulai mengerjakan' }).click()
  assert.match(await student.getByRole('timer').innerText(), /^(30:00|29:\d\d)$/)

  // Lulus kedua contoh, tetapi lupa batas paling mahal yang ada di kasus tersembunyi.
  const area = student.getByLabel('Jawaban Ongkos parkir')
  await area.press('ControlOrMeta+a')
  await area.pressSequentially('function ongkosParkir(menit) {\nreturn 3000 + (Math.ceil(menit / 60) - 1) * 2000\n}')
  assert.equal(await area.inputValue(), 'function ongkosParkir(menit) {\n  return 3000 + (Math.ceil(menit / 60) - 1) * 2000\n}')
  await student.getByRole('button', { name: 'Jalankan contoh' }).click()
  await student.getByText('2 dari 2 contoh cocok').waitFor()
  await student.getByRole('button', { name: 'Kumpulkan' }).click()
  await student.getByRole('dialog').getByRole('button', { name: 'Kumpulkan' }).click()
  await student.getByText('Nilainya belum diumumkan.').waitFor()

  await page.getByRole('link', { name: 'Penilaian' }).click()
  assert.ok(await page.getByRole('button', { name: 'Umumkan nilai' }).isDisabled())
  await page.getByRole('button', { name: 'Nilai 1 pengerjaan' }).click()
  await page.getByRole('button', { name: 'Semua sudah dinilai' }).waitFor()
  assert.equal(await page.getByRole('row', { name: 'Siswa Uji' }).getByRole('cell').last().innerText(), '38,89')

  await page.getByRole('link', { name: 'Siswa Uji' }).click()
  await page.getByText('7 dari 9 kasus lulus').waitFor()
  await page.getByText('Tetapkan poin sendiri').click()
  await page.getByLabel('Poin, 0 sampai 50').fill('45')
  await page.getByLabel('Catatan untuk mahasiswa').fill('Hampir benar. Baca lagi batas <i>maksimumnya</i>.')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await page.getByText('45 dari 50').waitFor()

  await page.goBack()
  await page.getByRole('link', { name: 'ujian', exact: true }).click()
  await page.getByRole('link', { name: 'Ubah' }).click()
  assert.ok(await page.getByRole('checkbox', { name: 'Ongkos parkir' }).isDisabled())
  await page.getByLabel('Ditutup', { exact: true }).fill('2024-01-01T10:00')
  await page.getByRole('button', { name: 'Simpan ujian' }).click()
  await page.getByRole('link', { name: 'Penilaian' }).click()
  await page.getByRole('button', { name: 'Umumkan nilai' }).click()
  await page.getByText('Nilai sudah terlihat oleh mahasiswa.').waitFor()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Unduh CSV' }).click()])
  assert.match(download.suggestedFilename(), /^nilai-ujian-\d+\.csv$/)
  assert.match(readFileSync(await download.path(), 'utf8'), /\r\nuji-siswa,Siswa Uji,dikumpulkan,45,45\r\n$/)

  await openMenu(student, 'Hasil')
  await student.getByText('45 / 50').waitFor()
  await student.getByRole('link', { name: 'Kuis satu' }).click()
  await student.getByText('Hampir benar. Baca lagi batas <i>maksimumnya</i>.').waitFor()
})

test('tempel dan jatuhkan ditolak saat ujian, tetapi boleh saat latihan', async (t) => {
  const paste = async (page) => {
    await page.evaluate(() => navigator.clipboard.writeText('HASIL-TEMPEL'))
    await editor(page).press('ControlOrMeta+v')
  }
  const drop = (page) => editor(page).evaluate((area) => {
    const dataTransfer = new DataTransfer()
    dataTransfer.setData('text/plain', 'HASIL-JATUHKAN')
    return area.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }))
  })

  const page = await openExam(t, await addExam('Ujian tempel'))
  await paste(page)
  await page.getByText('Ketik jawabannya sendiri.').waitFor()
  assert.equal(await drop(page), false)
  assert.doesNotMatch(await editor(page).inputValue(), /HASIL/)
  await editor(page).pressSequentially('x')
  assert.equal(await page.getByText('Ketik jawabannya sendiri.').count(), 0)

  const practice = await openExam(t, await addExam('Latihan tempel', { kind: 'practice' }))
  await paste(practice)
  assert.match(await editor(practice).inputValue(), /HASIL-TEMPEL/)
  assert.equal(await drop(practice), true)
})

test('koneksi putus: jawaban menyusul saat tersambung, juga setelah halaman dimuat ulang', async (t) => {
  const page = await openExam(t, await addExam('Ujian putus'))
  await editor(page).fill('// sebelum putus')
  await page.getByText('Tersimpan di server').waitFor()
  assert.equal(await savedOnServer(page), '// sebelum putus')

  await page.context().setOffline(true)
  await editor(page).fill('// saat putus')
  await page.getByText('Belum tersimpan').waitFor()
  await page.getByText('dikirim lagi otomatis').waitFor()
  await page.getByRole('button', { name: 'Kumpulkan' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Kumpulkan' }).click()
  await page.getByRole('alert').filter({ hasText: 'belum tersimpan' }).waitFor()
  await page.getByRole('button', { name: 'Batal' }).click()
  assert.equal(await savedOnServer(page), '// sebelum putus')
  await page.context().setOffline(false)
  await page.getByText('Tersimpan di server').waitFor()
  assert.equal(await savedOnServer(page), '// saat putus')

  // Penyimpanan gagal, lalu tabnya ditutup paksa dan dibuka lagi.
  await page.route('**/answers/*', (route) => route.abort())
  await editor(page).fill('// belum terkirim')
  await page.getByText('Belum tersimpan').waitFor()
  await page.unroute('**/answers/*')
  page.on('dialog', (dialog) => dialog.accept())
  const again = await page.context().newPage()
  await page.close({ runBeforeUnload: false })
  await again.goto(`${ADDRESS}/#/hasil`)
  await again.goto(ADDRESS)
  await again.getByRole('link', { name: 'Ujian putus' }).click()
  await again.getByRole('link', { name: 'Lanjutkan' }).click()
  await again.getByText('Tersimpan di server').waitFor()
  assert.equal(await again.getByLabel(`Jawaban ${problem.title}`).inputValue(), '// belum terkirim')
  assert.equal(await savedOnServer(again), '// belum terkirim')
  assert.equal(await again.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('draf:')).length), 0)
})

test('dua tab: yang kedua diminta memilih, tidak menimpa diam-diam', async (t) => {
  const first = await openExam(t, await addExam('Ujian dua tab'))
  const second = await openPage(t)
  await enter(second, STUDENT)
  await second.goto(first.url())
  await editor(second).waitFor()

  await editor(first).fill('// tab pertama')
  await first.getByText('Tersimpan di server').waitFor()
  await editor(second).fill('// tab kedua')
  await second.getByText('Pilih yang akan dipakai').waitFor()
  assert.equal(await savedOnServer(first), '// tab pertama')
  await second.getByRole('button', { name: 'Pakai yang di server' }).click()
  await second.getByText('Tersimpan di server').waitFor()
  assert.equal(await editor(second).inputValue(), '// tab pertama')
})

test('waktu habis: jawaban terakhir terkirim, lalu editornya tertutup', async (t) => {
  const exam = await addExam('Ujian kilat', { ends_at: Date.now() + 9000 })
  const page = await openExam(t, exam)
  await editor(page).fill('// ketikan terakhir')
  await page.getByText('Waktu sudah habis').waitFor({ timeout: 15_000 })
  assert.equal(await page.getByRole('textbox').count(), 0)
  const id = /kerjakan\/(\d+)/.exec(page.url())[1]
  assert.equal(await savedOnServer(page), '// ketikan terakhir')
  await assert.rejects(student.call('PUT', `/attempts/${id}/answers/${problem.id}`, { code: 'terlambat', version: 1 }), /403 .*Waktu sudah habis/)
})

test('menilai jawaban yang jahat, lalu melihat kemiripannya', async (t) => {
  const exam = await addExam('Ujian jahat')
  const honest = (list, best, word) => `function kataTerpanjang(kalimat) {
  const ${list} = kalimat.split(' ')
  let ${best} = ''
  for (const ${word} of ${list}) {
    if (${word}.length > ${best}.length) ${best} = ${word}
  }
  return ${best}
}`
  const answers = {
    'Jujur Satu': honest('daftar', 'hasil', 'kata'),
    'Jujur Dua': honest('semua', 'juara', 'satu'),
    'Putar Terus': 'function kataTerpanjang() { while (true) {} }',
    'Palsu Sekali': "self.postMessage({ ok: true, value: '\"bertiup\"' }); self.postMessage = () => {}; function kataTerpanjang() { return true }",
    'Rusak Total': 'function kataTerpanjang( {',
  }
  for (const [i, [name, code]] of Object.entries(answers).entries()) {
    const author = await addStudent(`uji-jahat-${i}`, name)
    const attempt = await author.call('POST', `/exams/${exam.id}/start`)
    await author.call('PUT', `/attempts/${attempt.id}/answers/${problem.id}`, { code, version: 0 })
  }
  await closeExam(exam.id)

  const page = await openPage(t)
  await enter(page, TEACHER)
  await page.goto(`${ADDRESS}/#/ujian/${exam.id}/penilaian`)
  await page.getByRole('button', { name: 'Nilai 5 pengerjaan' }).click()
  await page.getByRole('button', { name: 'Semua sudah dinilai' }).waitFor({ timeout: 30_000 })
  const total = (name) => page.getByRole('row', { name }).getByRole('cell').last().innerText()
  // Jawaban palsunya selalu "bertiup", jadi benar tepat di satu dari tujuh kasus.
  assert.deepEqual(await Promise.all(Object.keys(answers).map(total)), ['40', '40', '0', '5,71', '0'])
  await nothingLeft(page)

  await page.goto(`${ADDRESS}/#/ujian/${exam.id}/kemiripan`)
  await page.getByText('Kemiripan bukan bukti kecurangan.').waitFor()
  await page.getByText('3 jawaban dibandingkan, 2 terlalu pendek').waitFor()
  await page.getByRole('button', { name: 'Bandingkan' }).click()
  await page.getByRole('region', { name: 'Jawaban Jujur Satu' }).waitFor()
  assert.equal(await page.getByRole('region', { name: 'Jawaban Jujur Dua' }).locator('.bg-warn\\/20').count(), 8)
})

test('admin menonaktifkan akun, dan orang itu langsung keluar', async (t) => {
  const page = await openPage(t)
  await enter(page, 'uji-jahat-4')
  const admin = await openPage(t)
  await enter(admin, ADMIN, ADMIN_PASSWORD)
  await openMenu(admin, 'Admin')
  const account = admin.getByRole('listitem').filter({ has: admin.getByLabel('Peran uji-jahat-4') })
  await account.getByRole('button', { name: 'Nonaktifkan' }).click()
  await account.getByRole('button', { name: 'Aktifkan', exact: true }).waitFor()
  await page.reload()
  await signIn(page, 'uji-jahat-4')
  await page.getByRole('alert').filter({ hasText: 'salah' }).waitFor()
})

test('ganti kata sandi, tema, lalu hapus akun', async (t) => {
  const page = await openPage(t)
  await register(page, 'uji-akun')
  const theme = () => page.evaluate(() => document.documentElement.dataset.tema)
  const before = await theme()
  await page.getByRole('button', { name: /Pakai tema/ }).click()
  await page.reload()
  await page.getByRole('heading', { name: /^Halo/ }).waitFor()
  assert.notEqual(await theme(), before)

  await openMenu(page, 'Akun')
  await page.getByLabel('Kata sandi sekarang').fill(PASSWORD)
  await page.getByLabel('Kata sandi baru').fill('sandi-baru-uji')
  await page.getByRole('button', { name: 'Ganti kata sandi' }).click()
  await page.getByRole('status').filter({ hasText: 'Kata sandi diganti' }).waitFor()

  await page.getByLabel('Kata sandi untuk menghapus').fill('sandi-baru-uji')
  await page.getByRole('button', { name: 'Hapus akun' }).click()
  await page.getByRole('button', { name: 'Hapus selamanya' }).click()
  await page.getByRole('heading', { name: 'Masuk' }).waitFor()
  await signIn(page, 'uji-akun', 'sandi-baru-uji')
  await page.getByRole('alert').waitFor()
})

test('bisa dipakai dengan papan ketik saja', async (t) => {
  const page = await openExam(t, await addExam('Ujian ketik'), { width: 390 })
  await page.getByRole('button', { name: 'Menu', exact: true }).focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await menu.waitFor()
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    assert.ok(await menu.evaluate((element) => element.contains(document.activeElement) || document.activeElement === document.body))
  }
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'detached' })

  const area = editor(page)
  await area.fill('if (a) {')
  await area.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('b()')
  await page.keyboard.press('Enter')
  await page.keyboard.type('}')
  assert.equal(await area.inputValue(), 'if (a) {\n  b()\n}')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('Tab')
  assert.equal(await area.inputValue(), '  if (a) {\n    b()\n  }')
  await page.keyboard.press('ControlOrMeta+z')
  assert.equal(await area.inputValue(), 'if (a) {\n  b()\n}')

  const focused = () => page.evaluate(() => document.activeElement?.textContent)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Tab')
  assert.equal(await focused(), 'Jalankan contoh')
  await page.keyboard.press('Enter')
  await page.getByText('0 dari 2 contoh cocok').waitFor()
})

for (const width of [360, 768, 1280]) {
  test(`tidak ada yang keluar layar pada lebar ${width}`, async (t) => {
    const exam = await addExam(`Ujian ${LONG}`)
    const attempt = await student.call('POST', `/exams/${exam.id}/start`)
    await student.call('PUT', `/attempts/${attempt.id}/answers/${problem.id}`, { code: `// ${LONG.repeat(3)}`, version: 0 })

    const visit = async (page, path) => {
      await page.goto(`${ADDRESS}/#/${path}`)
      await page.waitForTimeout(400)
      const { inner, outer, unlabeled } = await page.evaluate(() => ({
        outer: document.documentElement.scrollWidth,
        inner: innerWidth,
        unlabeled: [...document.querySelectorAll('input, select, textarea')].filter((field) => !field.labels?.length && !field.ariaLabel).length,
      }))
      assert.ok(outer <= inner, `${path}: ${outer} > ${inner}`)
      assert.equal(unlabeled, 0, `isian tanpa label di ${path}`)
      assert.equal(await page.getByRole('alert').count(), 0, path)
    }
    const page = await openPage(t, { width })
    await enter(page, TEACHER)
    const examPath = `ujian/${exam.id}`
    for (const path of [
      '', 'kelas', `kelas/${course.id}`, `kelas/${course.id}/ujian-baru`, 'soal', 'soal/baru', `soal/${problem.id}`, examPath, `${examPath}/ubah`,
      `${examPath}/penilaian`, `${examPath}/penilaian/${attempt.id}`, `${examPath}/kemiripan`, 'akun', 'bantuan',
    ]) await visit(page, path)
    await page.goto(`${ADDRESS}/#/soal`)
    if (width < 1024) await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.getByRole('button', { name: 'Keluar' }).click()
    await enter(page, STUDENT)
    for (const path of ['', 'kelas', `kelas/${course.id}`, examPath, `kerjakan/${attempt.id}`, 'hasil', 'bantuan']) await visit(page, path)
    await closeExam(exam.id)
    await visit(page, `kerjakan/${attempt.id}`)
  })
}

test('contoh Python: rekap nilai dan impor soal', async (t) => {
  const python = (...args) => {
    const { status, stdout, stderr } = spawnSync('python3', ['-B', ...args], {
      env: { ...process.env, ALAMAT: ADDRESS }, input: `${PASSWORD}\n`, encoding: 'utf8',
    })
    assert.equal(status, 0, stderr)
    return stdout
  }
  const recap = python('contoh/rekap_nilai.py', TEACHER)
  assert.match(recap, /^nama pengguna,nama,.*Ujian jahat \(40\)/)
  assert.match(recap, /\nuji-jahat-3,Palsu Sekali,.*5\.71/)

  const page = await openPage(t)
  await enter(page, TEACHER)
  for (const [, id, title] of python('contoh/impor_soal.py', TEACHER, 'contoh/soal.json').matchAll(/^Soal (\d+): (.*)$/gm)) {
    await page.goto(`${ADDRESS}/#/soal/${id}`)
    await page.getByRole('heading', { name: title, level: 1 }).waitFor()
    await page.getByRole('button', { name: 'Periksa semua kasus' }).click()
    await page.getByText(/^(\d) dari \1 kasus cocok$/).waitFor()
  }
})
