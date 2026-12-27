/** Alat bantu uji alur. ALAMAT, ADMIN, dan SANDI diisi oleh scripts/uji-alur.sh. */
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

function required(name) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} belum diisi. Jalankan lewat ./scripts/uji-alur.sh`)
  return value
}

export const ADDRESS = required('ALAMAT')
export const ADMIN = required('ADMIN')
export const ADMIN_PASSWORD = required('SANDI')
export const PASSWORD = 'kata-sandi-uji'
export const MINUTE = 60_000

let browser
export const closeBrowser = async () => (await browser)?.close()

/**
 * Buka jendela baru. Pengujian gagal bila ada kesalahan JavaScript atau pelanggaran CSP, kecuali `strict` dimatikan
 * untuk pengujian yang memang memancingnya.
 */
export async function openPage(t, { width = 1280, height = 800, strict = true } = {}) {
  browser ??= chromium.launch({ executablePath: process.env.PERAMBAN })
  const context = await (await browser).newContext({
    viewport: { width, height }, locale: 'id-ID', permissions: ['clipboard-read', 'clipboard-write'],
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  const problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) problems.push(message.text())
  })
  t.after(async () => {
    await context.close()
    if (strict) assert.deepEqual(problems, [])
  })
  await page.goto(ADDRESS)
  return page
}

export async function signIn(page, username, password = PASSWORD) {
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi').fill(password)
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
}

/** Masuk, lalu tunggu dasbornya terbuka. */
export async function enter(page, username, password) {
  await signIn(page, username, password)
  await page.getByRole('heading', { name: /^Halo/ }).waitFor()
}

export async function register(page, username, name = 'Pengguna Uji') {
  await page.getByRole('button', { name: 'Belum punya akun' }).click()
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Nama lengkap').fill(name)
  await page.getByLabel('Kata sandi').fill(PASSWORD)
  await page.getByRole('button', { name: 'Daftar', exact: true }).click()
  await page.getByRole('heading', { name: /^Halo/ }).waitFor()
}

export async function openMenu(page, name) {
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('navigation', { name: 'Menu utama' }).getByRole('link', { name, exact: true }).click()
}

/** Semua Worker dan iframe sandbox sudah dibuang. Peramban butuh sebentar untuk mematikan yang sedang berputar. */
export async function nothingLeft(page) {
  for (let i = 0; i < 50 && page.workers().length; i++) await page.waitForTimeout(100)
  assert.deepEqual([page.workers().length, page.frames().length], [0, 1])
}

/** Klien API sederhana untuk menyiapkan data tanpa mengeklik semuanya. */
export class Api {
  cookie = ''

  async call(method, path, body) {
    const response = await fetch(`${ADDRESS}/api${path}`, {
      method,
      headers: { 'X-Requested-With': 'codeunical', 'Content-Type': 'application/json', Cookie: this.cookie },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    })
    const cookie = response.headers.getSetCookie()[0]
    if (cookie) this.cookie = cookie.split(';')[0]
    const text = await response.text()
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text}`)
    return text && JSON.parse(text)
  }

  static async signIn(username, password = PASSWORD) {
    const api = new Api()
    api.user = await api.call('POST', '/auth/login', { username, password })
    return api
  }

  static async register(username, name = 'Pengguna Uji') {
    const api = new Api()
    api.user = await api.call('POST', '/auth/register', { username, name, password: PASSWORD })
    return api
  }

  /** Pengajar baru, diangkat oleh admin uji. */
  static async teacher(username, name) {
    const api = await Api.register(username, name)
    const admin = await Api.signIn(ADMIN, ADMIN_PASSWORD)
    await admin.call('PUT', `/manage/users/${api.user.id}`, { role: 'teacher', active: true })
    return api
  }
}
