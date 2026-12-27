import { useCallback, useState } from 'react'
import type { Exam, ExamDetail } from '../../../shared/api.ts'
import { dateTime } from '../base/format.ts'
import { useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Badge, Button, Card, Confirm, LinkButton, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'

export function ExamPage({ id }: { id: number }) {
  const { data, error } = useData(useCallback(() => api.exam(id), [id]))
  if (!data) return <PageBody title="Ujian"><Notice>{error}</Notice></PageBody>
  return data.mine ? <TeacherView exam={data} /> : <StudentView exam={data} />
}

function Facts({ exam }: { exam: Exam }) {
  const facts = [
    ['Jenis', exam.kind === 'exam' ? 'Ujian, tempel dimatikan' : 'Latihan, tempel boleh'],
    ['Mulai', dateTime(exam.starts_at)],
    ['Selesai', dateTime(exam.ends_at)],
    ['Waktu tiap orang', exam.minutes === null ? 'Sampai ujian ditutup' : `${exam.minutes} menit sejak mulai`],
    ['Soal', `${exam.problem_count} soal, ${exam.points} poin`],
  ]
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
      {facts.map(([name, value]) => <div key={name} className="contents"><dt className="text-muted">{name}</dt><dd>{value}</dd></div>)}
    </dl>
  )
}

const classPath = ({ course, course_id }: Exam): [string, string][] => [['kelas', '#/kelas'], [course, `#/kelas/${course_id}`]]

function StudentView({ exam }: { exam: Exam }) {
  const { busy, error, run } = useAction()
  const start = () => run(async () => { location.hash = `/kerjakan/${(await api.start(exam.id)).id}` })
  return (
    <PageBody title={exam.title} path={classPath(exam)}>
      <Card title="Sebelum mulai">
        <div className="grid gap-4">
          <Facts exam={exam} />
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Waktu dihitung oleh server dan terus berjalan walau tabnya ditutup.</li>
            <li>Jawaban disimpan otomatis. Bila koneksi putus, tetaplah di halaman itu sampai tersambung lagi.</li>
            <li>Yang Anda lihat saat menjalankan kode hanya hasil contoh. Nilai resminya dari pengajar.</li>
            {exam.kind === 'exam' && <li>Tempel dan seret-lepas dimatikan. Ketik jawabannya sendiri.</li>}
          </ul>
          <Notice>{error}</Notice>
          {exam.attempt
            ? <LinkButton className="justify-self-start" href={`#/kerjakan/${exam.attempt.id}`}>{exam.attempt.open ? 'Lanjutkan' : 'Lihat jawaban saya'}</LinkButton>
            : <Button className="justify-self-start" disabled={busy || exam.state !== 'open'} onClick={start}>
                {exam.state === 'upcoming' ? 'Belum dimulai' : exam.state === 'open' ? 'Mulai mengerjakan' : 'Sudah ditutup'}
              </Button>}
        </div>
      </Card>
    </PageBody>
  )
}

function TeacherView({ exam }: { exam: ExamDetail }) {
  const [deleting, setDeleting] = useState(false)
  const { busy, error, run } = useAction()
  return (
    <PageBody
      title={exam.title}
      path={classPath(exam)}
      action={(
        <>
          <LinkButton href={`#/ujian/${exam.id}/penilaian`}>Penilaian{exam.waiting > 0 && ` (${exam.waiting})`}</LinkButton>
          <LinkButton variant="quiet" href={`#/ujian/${exam.id}/kemiripan`}>Kemiripan</LinkButton>
          <LinkButton variant="quiet" href={`#/ujian/${exam.id}/ubah`}>Ubah</LinkButton>
        </>
      )}
    >
      <Card title="Ringkasan" action={exam.published && <Badge tone="good">nilai diumumkan</Badge>}>
        <Facts exam={exam} />
        <p className="mt-3 text-sm text-muted">{exam.started} orang sudah mulai mengerjakan.</p>
      </Card>
      <Card title="Soal">
        <ol className="grid gap-2">
          {exam.problems.map(({ problem_id, title, points }, i) => (
            <li key={problem_id} className="flex justify-between gap-3">
              <span className="min-w-0 break-words">{i + 1}. <a className="text-brand hover:underline" href={`#/soal/${problem_id}`}>{title}</a></span>
              <span className="shrink-0 text-muted">{points} poin</span>
            </li>
          ))}
        </ol>
      </Card>
      <Button variant="danger" className="justify-self-start" onClick={() => setDeleting(true)}>Hapus ujian</Button>
      {deleting && (
        <Confirm
          title={`Hapus ${exam.title}?`}
          action="Hapus selamanya"
          busy={busy}
          error={error}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            if (await run(() => api.deleteExam(exam.id))) location.hash = `/kelas/${exam.course_id}`
          }}
        >
          Jawaban dan nilai {exam.started} orang ikut terhapus. Soalnya tidak.
        </Confirm>
      )}
    </PageBody>
  )
}
