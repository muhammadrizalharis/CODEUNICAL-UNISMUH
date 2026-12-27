import { useEffect, useState, type ReactNode } from 'react'
import type { User } from '../../shared/base.ts'
import { Account } from './base/Account.tsx'
import { ApiError, baseApi } from './base/api.ts'
import { useRoute } from './base/hooks.ts'
import { Login } from './base/Login.tsx'
import { PageBody, Shell, type Page } from './base/Shell.tsx'
import { Notice } from './base/ui.tsx'
import { CoursePage } from './courses/CoursePage.tsx'
import { CoursesPage } from './courses/CoursesPage.tsx'
import { forgetDrafts } from './exam/drafts.js'
import { EditExam, NewExam } from './exam/ExamForm.tsx'
import { ExamPage } from './exam/ExamPage.tsx'
import { ResultsPage } from './exam/ResultsPage.tsx'
import { Workspace } from './exam/Workspace.tsx'
import { GradingPage } from './grading/GradingPage.tsx'
import { ReviewPage } from './grading/ReviewPage.tsx'
import { SimilarityPage } from './grading/SimilarityPage.tsx'
import { Admin } from './pages/Admin.tsx'
import { Dashboard } from './pages/Dashboard.tsx'
import { Help } from './pages/Help.tsx'
import { ProblemPage } from './problems/ProblemPage.tsx'
import { ProblemsPage } from './problems/ProblemsPage.tsx'

const PAGES: Page[] = [
  { route: '', label: 'Dasbor' },
  { route: 'kelas', label: 'Kelas' },
  { route: 'soal', label: 'Soal', from: 'teacher' },
  { route: 'hasil', label: 'Hasil', only: 'student' },
  { route: 'admin', label: 'Admin', from: 'admin' },
  { route: 'akun', label: 'Akun' },
  { route: 'bantuan', label: 'Bantuan' },
]

const BRAND = (
  <>
    <img src="/ikon.svg" alt="" className="size-[1.3em]" />
    <span className="bg-linear-to-r from-indigo-500 via-purple-500 to-cyan-500 bg-clip-text text-transparent">CodeUnical</span>
  </>
)

const INTRO = (
  <div className="grid gap-4">
    <p className="max-w-prose text-lg">Latihan dan ujian koding yang jawabannya diketik sendiri.</p>
    <ul className="grid gap-1.5 border-l-4 border-good bg-panel px-4 py-3 font-mono text-sm">
      <li><span className="text-good">&gt;</span> kode berjalan di peramban, bukan di server</li>
      <li><span className="text-good">&gt;</span> jawaban tersimpan sendiri, juga saat koneksi putus</li>
      <li><span className="text-good">&gt;</span> nilai ditentukan pengajar, bukan mesin saja</li>
    </ul>
  </div>
)

/** Halaman untuk sebuah alamat. `key` membuat halaman mulai dari awal saat nomornya berganti. */
function pageFor([route = '', item = '', section = '', detail = '']: string[], user: User, leave: () => void): ReactNode {
  const id = Number(item)
  const teaches = user.role !== 'student'
  switch (route) {
    case '': return <Dashboard user={user} />
    case 'kelas':
      if (!item) return <CoursesPage user={user} />
      return section === 'ujian-baru' ? <NewExam key={id} courseId={id} /> : <CoursePage key={id} id={id} />
    case 'soal':
      if (!teaches) break
      if (!item) return <ProblemsPage />
      return <ProblemPage key={item} id={item === 'baru' ? null : id} />
    case 'ujian':
      if (section === 'ubah') return <EditExam key={id} id={id} />
      if (section === 'kemiripan') return <SimilarityPage key={id} examId={id} />
      if (section === 'penilaian') return detail ? <ReviewPage key={detail} examId={id} attemptId={Number(detail)} /> : <GradingPage key={id} examId={id} />
      return <ExamPage key={id} id={id} />
    case 'kerjakan': return <Workspace key={id} id={id} />
    case 'hasil': return <ResultsPage />
    case 'akun':
      return <Account user={user} data={teaches ? 'Kelas, soal, ujian, dan semua jawaban di dalamnya' : 'Keanggotaan kelas, jawaban, dan nilai Anda'} onRemoved={leave} />
    case 'bantuan': return <Help user={user} />
    case 'admin': if (user.role === 'admin') return <Admin me={user} />
  }
  return <PageBody title="Tidak ditemukan"><Notice>Halaman ini tidak ada.</Notice></PageBody>
}

export default function App() {
  const route = useRoute()
  // undefined: masih diperiksa; null: belum masuk
  const [user, setUser] = useState<User | null>()
  const [error, setError] = useState('')

  useEffect(() => {
    baseApi.me().then(setUser, (reason: ApiError) => (reason.status === 401 ? setUser(null) : setError(reason.message)))
  }, [])

  /** Muat ulang halamannya, supaya tidak ada data orang sebelumnya yang tertinggal di memori. */
  function leave() {
    forgetDrafts()
    location.hash = '/'
    location.reload()
  }

  if (error) return <Notice>{error}</Notice>
  if (user === undefined) return null
  if (user === null) return <Login brand={BRAND} intro={INTRO} onSignedIn={setUser} />
  return (
    <Shell brand={BRAND} pages={PAGES} user={user} route={route[0] ?? ''} onLogout={() => void baseApi.logout().catch(() => undefined).then(leave)}>
      {pageFor(route, user, leave)}
    </Shell>
  )
}
