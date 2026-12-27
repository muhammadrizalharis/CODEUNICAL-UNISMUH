import type { Exam } from '../../../shared/api.ts'
import type { User } from '../../../shared/base.ts'
import { useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Card, Empty, LinkButton, Notice } from '../base/ui.tsx'
import { JoinCourse } from '../courses/CoursesPage.tsx'
import { ExamItem } from '../exam/ExamItem.tsx'
import { api } from '../lib.ts'

export function Dashboard({ user }: { user: User }) {
  const { data: exams, error } = useData(api.exams)
  const firstName = user.name.split(' ')[0]
  return (
    <PageBody title={`Halo, ${firstName}`}>
      <Notice>{error}</Notice>
      {exams && (user.role === 'student' ? <Student exams={exams} /> : <Teacher exams={exams.filter(({ mine }) => mine)} />)}
    </PageBody>
  )
}

function Group({ title, exams, empty }: { title: string; exams: Exam[]; empty?: string }) {
  if (exams.length === 0 && !empty) return null
  return (
    <Card title={title}>
      {exams.length === 0 && <Empty>{empty}</Empty>}
      <ul className="daftar">{exams.map((exam) => <ExamItem key={exam.id} exam={exam} showCourse />)}</ul>
    </Card>
  )
}

function Student({ exams }: { exams: Exam[] }) {
  const open = exams.filter(({ state, attempt }) => state === 'open' && (!attempt || attempt.open))
  return (
    <>
      <Group title="Bisa dikerjakan sekarang" exams={open} empty="Tidak ada ujian atau latihan yang sedang dibuka." />
      <Group title="Akan datang" exams={exams.filter(({ state }) => state === 'upcoming').reverse()} />
      <Card title="Gabung kelas"><JoinCourse /></Card>
    </>
  )
}

function Teacher({ exams }: { exams: Exam[] }) {
  if (exams.length === 0) return <FirstSteps />
  return (
    <>
      <Group title="Perlu dinilai" exams={exams.filter(({ waiting }) => waiting > 0)} empty="Semua pengerjaan sudah dinilai." />
      <Group title="Sedang dibuka" exams={exams.filter(({ state }) => state === 'open')} />
      <Group title="Akan datang" exams={exams.filter(({ state }) => state === 'upcoming').reverse()} />
    </>
  )
}

function FirstSteps() {
  const steps = [
    ['Siapkan soal', 'Tulis sendiri, atau salin dari bank soal bawaan.', '#/soal', 'Buka soal'],
    ['Buat kelas', 'Bagikan kode gabungnya ke mahasiswa.', '#/kelas', 'Buka kelas'],
    ['Buat ujian atau latihan', 'Pilih soal dan jendela waktunya dari halaman kelas.', '#/bantuan', 'Baca bantuan'],
  ] as const
  return (
    <Card title="Mulai mengajar">
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map(([title, text, href, action], i) => (
          <li key={title} className="grid content-between gap-3 border-l-4 border-brand bg-ink p-3">
            <div><b className="font-mono">{i + 1}. {title}</b><p className="text-sm text-muted">{text}</p></div>
            <LinkButton variant="quiet" className="justify-self-start" href={href}>{action}</LinkButton>
          </li>
        ))}
      </ol>
    </Card>
  )
}
