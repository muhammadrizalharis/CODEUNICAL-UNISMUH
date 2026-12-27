/** Alat bantu pengujian: aplikasi sungguhan di port acak dengan basis data di memori. */
import { request } from 'node:http'
import { build } from '../src/app.ts'
import { createUser, updateUser } from '../src/base/accounts.ts'
import { loadSettings } from '../src/settings.ts'

export const PASSWORD = 'kata-sandi-uji'
export const MINUTE = 60_000

/** Permintaan mentah, supaya header seperti Host bisa dipalsukan. */
export function send(port, options, body) {
  return new Promise((resolve, reject) => {
    const outgoing = request({ host: '127.0.0.1', port, ...options }, (incoming) => {
      let text = ''
      incoming.setEncoding('utf8').on('data', (chunk) => (text += chunk))
      incoming.on('end', () => resolve({ status: incoming.statusCode, headers: incoming.headers, body: text }))
      incoming.on('error', reject)
    })
    outgoing.on('error', reject)
    outgoing.end(body)
  })
}

export class Client {
  cookie = ''

  constructor(port) {
    this.port = port
  }

  /** Isi jawaban diurai bila berupa JSON. */
  async call(method, path, body, headers = {}) {
    const content = method === 'GET' ? '' : JSON.stringify(body ?? {})
    const answer = await send(this.port, {
      method,
      path: `/api${path}`,
      headers: {
        Cookie: this.cookie,
        'X-Requested-With': 'codeunical',
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(content),
        ...headers,
      },
    }, content)
    const cookie = answer.headers['set-cookie']?.[0]
    if (cookie) this.cookie = cookie.split(';')[0]
    const isJson = answer.headers['content-type']?.startsWith('application/json')
    return { ...answer, body: isJson ? JSON.parse(answer.body) : answer.body }
  }

  get = (path) => this.call('GET', path)
  post = (path, body) => this.call('POST', path, body)
  put = (path, body) => this.call('PUT', path, body)
  remove = (path) => this.call('DELETE', path)

  /** Seperti `call`, tetapi pengujian langsung gagal bila permintaannya ditolak. Hasilnya hanya isinya. */
  async must(method, path, body) {
    const answer = await this.call(method, path, body)
    if (answer.status >= 300) throw new Error(`${method} ${path}: ${answer.status} ${JSON.stringify(answer.body)}`)
    return answer.body
  }
}

export async function start(t, changes = {}) {
  const app = build({ ...loadSettings({}), databasePath: ':memory:', ...changes })
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve))
  const { port } = app.server.address()
  t.after(() => {
    app.close()
    app.server.closeAllConnections()
  })
  return {
    ...app,
    port,
    guest: () => new Client(port),
    /** Buat akun langsung di basis data, lalu masuk. */
    async signIn(username, role = 'student') {
      const created = await createUser(app.db, username, `Uji ${username}`, PASSWORD)
      const user = updateUser(app.db, created.id, role, true)
      const client = new Client(port)
      await client.must('POST', '/auth/login', { username, password: PASSWORD })
      return Object.assign(client, { user })
    },
  }
}

export const PROBLEM = {
  title: 'Jumlah dua bilangan',
  description: 'Tulis `tambah(a, b)`.',
  function_name: 'tambah',
  starter: 'function tambah(a, b) {\n}\n',
  solution: 'const tambah = (a, b) => a + b // KUNCI-RAHASIA',
  cases: [
    { args: '[1, 2]', expected: '3', hidden: false },
    { args: '[771177, 0]', expected: '771177', hidden: true },
    { args: '[882288, 0]', expected: '882288', hidden: true },
  ],
}

/** Kelas berisi satu pengajar, satu mahasiswa, dan satu ujian yang sedang dibuka dengan satu soal bernilai 40. */
export async function classroom(t, exam = {}) {
  const app = await start(t)
  const teacher = await app.signIn('guru', 'teacher')
  const student = await app.signIn('ani')
  const course = await teacher.must('POST', '/courses', { name: 'Pemrograman Dasar' })
  await student.must('POST', '/courses/join', { code: course.code })
  const problem = await teacher.must('POST', '/problems', PROBLEM)
  const input = {
    title: 'Ujian tengah',
    kind: 'exam',
    starts_at: Date.now() - 10 * MINUTE,
    ends_at: Date.now() + 60 * MINUTE,
    minutes: null,
    problems: [{ problem_id: problem.id, points: 40 }],
    ...exam,
  }
  const created = await teacher.must('POST', `/courses/${course.id}/exams`, input)
  return {
    app,
    teacher,
    student,
    course,
    problem,
    input,
    exam: created,
    /** Pindahkan akhir ujian ke masa lalu tanpa menunggu. */
    close: () => app.db.run('UPDATE exams SET starts_at = ?, ends_at = ? WHERE id = ?', Date.now() - 2 * MINUTE, Date.now() - MINUTE, created.id),
  }
}
