import { useCallback, useState } from 'react'
import type { AttemptRow, ExamDetail, ScoreCell } from '../../../shared/api.ts'
import { count } from '../base/format.ts'
import { useAction, useData } from '../base/hooks.ts'
import { Icon } from '../base/icons.tsx'
import { PageBody } from '../base/Shell.tsx'
import { Badge, Button, Card, Empty, LinkButton, Meter, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'
import { gradeProblem, needsGrading } from './grade.js'

export function GradingPage({ examId }: { examId: number }) {
  const { data, error, reload } = useData(useCallback(() => Promise.all([api.exam(examId), api.grading(examId)]), [examId]))
  const [progress, setProgress] = useState<{ done: number; total: number }>()
  const [problems, setProblems] = useState<string[]>([])
  const grade = useAction()
  const publish = useAction()
  if (!data) return <PageBody title="Penilaian"><Notice>{error}</Notice></PageBody>
  const [exam, { attempts, absent }] = data
  const waiting = attempts.filter(needsGrading)

  const gradeAll = () => grade.run(async () => {
    const failed: string[] = []
    setProblems([])
    for (const [i, attempt] of waiting.entries()) {
      setProgress({ done: i, total: waiting.length })
      const review = await api.review(attempt.id)
      for (const [at, problem] of review.problems.entries()) {
        const score = attempt.scores[at]
        if (score && !score.stale) continue
        await gradeProblem(attempt.id, problem).catch((reason: Error) => failed.push(`${attempt.person.name}, ${problem.title}: ${reason.message}`))
      }
    }
    setProblems(failed)
    setProgress(undefined)
    await reload()
  })

  return (
    <PageBody
      title="Penilaian"
      path={[['ujian', `#/ujian/${examId}`]]}
      action={<LinkButton variant="quiet" href={`/api/exams/${examId}/csv`}><Icon name="download" />Unduh CSV</LinkButton>}
    >
      <Card title={exam.title}>
        <div className="grid gap-3">
          <p className="text-sm text-muted">
            Jawaban dijalankan di sandbox peramban Anda dengan semua kasus uji, termasuk yang tersembunyi. Hasil yang dilihat mahasiswa
            saat mencoba kodenya tidak ikut dihitung.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={grade.busy || waiting.length === 0} onClick={gradeAll}>
              <Icon name="play" />{waiting.length ? `Nilai ${waiting.length} pengerjaan` : 'Semua sudah dinilai'}
            </Button>
            <Button
              variant="quiet"
              disabled={publish.busy || (!exam.published && exam.state !== 'closed')}
              onClick={() => publish.run(async () => {
                await api.publish(examId, !exam.published)
                await reload()
              })}
            >
              {exam.published ? 'Tarik pengumuman' : 'Umumkan nilai'}
            </Button>
          </div>
          {progress && (
            <div role="status" className="grid gap-1 text-sm">
              Menilai {progress.done + 1} dari {progress.total}. Biarkan tab ini terbuka.
              <Meter label="Kemajuan penilaian" value={progress.done} max={progress.total} />
            </div>
          )}
          <Notice>{grade.error || publish.error}</Notice>
          <Notice tone="warning">{problems.length > 0 && problems.join(' ')}</Notice>
          <p className="text-sm text-muted">
            {exam.published ? 'Nilai sudah terlihat oleh mahasiswa.'
              : exam.state === 'closed' ? 'Nilai belum terlihat oleh mahasiswa.' : 'Nilai baru bisa diumumkan setelah ujian ditutup.'}
          </p>
        </div>
      </Card>
      <Card title={`Pengerjaan (${attempts.length})`}>
        {attempts.length === 0 ? <Empty>Belum ada yang mengerjakan.</Empty> : <ScoreTable exam={exam} attempts={attempts} />}
        {absent.length > 0 && <p className="mt-3 text-sm text-muted">Belum mulai: {absent.map(({ name }) => name).join(', ')}.</p>}
      </Card>
    </PageBody>
  )
}

function Cell({ score }: { score: ScoreCell | null }) {
  if (!score) return <span className="text-muted">–</span>
  return (
    <span className={score.stale ? 'text-warn' : ''} title={score.stale ? 'Berubah setelah dinilai. Nilai lagi.' : undefined}>
      {count(score.points)}{score.manual && '*'}{score.stale && ' (usang)'}
    </span>
  )
}

function ScoreTable({ exam, attempts }: { exam: ExamDetail; attempts: AttemptRow[] }) {
  return (
    <div className="overflow-x-auto" role="region" aria-label="Tabel nilai" tabIndex={0}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left align-bottom text-muted [&_th]:px-2 [&_th]:py-2 [&_th]:font-normal">
            <th>Nama</th>
            {exam.problems.map(({ problem_id, title, points }) => <th key={problem_id} className="min-w-24">{title} ({points})</th>)}
            <th>Jumlah ({exam.points})</th>
          </tr>
        </thead>
        <tbody>
          {attempts.map(({ id, person, open, submitted, scores, total }) => (
            <tr key={id} className="border-b border-line last:border-0 [&>*]:px-2 [&>*]:py-2.5">
              <th scope="row" className="min-w-36 text-left font-normal">
                <a className="text-brand hover:underline" href={`#/ujian/${exam.id}/penilaian/${id}`}>{person.name}</a>{' '}
                {open ? <Badge tone="accent">mengerjakan</Badge> : !submitted && <Badge>waktu habis</Badge>}
              </th>
              {scores.map((score, i) => <td key={i} className="font-mono"><Cell score={score} /></td>)}
              <td className="font-mono font-bold">{total === null ? '–' : count(total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {attempts.some(({ scores }) => scores.some((score) => score?.manual)) && <p className="mt-2 text-xs text-muted">* ditetapkan sendiri oleh pengajar</p>}
    </div>
  )
}
