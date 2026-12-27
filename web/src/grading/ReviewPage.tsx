import { useCallback, useState, type FormEvent } from 'react'
import type { Review, ReviewProblem } from '../../../shared/api.ts'
import { count, dateTime } from '../base/format.ts'
import { useAction, useData } from '../base/hooks.ts'
import { Icon } from '../base/icons.tsx'
import { PageBody } from '../base/Shell.tsx'
import { Badge, Button, Card, Input, Notice, TextArea } from '../base/ui.tsx'
import { CodeView } from '../editor/CodeView.tsx'
import { api } from '../lib.ts'
import type { CaseResult } from '../sandbox/judge.js'
import { Results } from '../sandbox/Results.tsx'
import { gradeProblem } from './grade.js'

/** Jawaban satu orang: baca kodenya, jalankan ulang, dan tetapkan poin sendiri bila perlu. */
export function ReviewPage({ examId, attemptId }: { examId: number; attemptId: number }) {
  const { data, error, reload } = useData(useCallback(() => api.review(attemptId), [attemptId]))
  if (!data) return <PageBody title="Jawaban"><Notice>{error}</Notice></PageBody>
  return (
    <PageBody title={data.person.name} path={[['ujian', `#/ujian/${examId}`], ['penilaian', `#/ujian/${examId}/penilaian`]]}>
      <Notice tone="info">
        {data.open ? 'Masih mengerjakan, jadi belum bisa dinilai.' : `${data.submitted ? 'Dikumpulkan' : 'Waktu habis'} ${dateTime(data.finished_at)}.`}
      </Notice>
      {data.problems.map((problem) => <Answer key={problem.id} review={data} problem={problem} reload={reload} />)}
    </PageBody>
  )
}

function Answer({ review, problem, reload }: { review: Review; problem: ReviewProblem; reload: () => Promise<void> }) {
  const [results, setResults] = useState<CaseResult[]>()
  const run = useAction()
  const { score } = problem
  return (
    <Card
      title={problem.title}
      action={<Badge tone={score && !score.stale ? 'good' : 'plain'}>{score ? `${count(score.points)} dari ${problem.points}` : 'belum dinilai'}</Badge>}
    >
      <div className="grid gap-3 [&>*]:min-w-0">
        {score?.stale && <Notice tone="warning">Jawaban atau kasus ujinya berubah setelah dinilai. Jalankan lagi.</Notice>}
        {problem.version === 0 && <p className="text-sm text-muted">Tidak dijawab. Yang tampil adalah kode awalnya.</p>}
        <CodeView label={`Jawaban ${problem.title}`} code={problem.code} />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            disabled={review.open || run.busy}
            onClick={() => run.run(async () => {
              setResults(undefined)
              try {
                setResults(await gradeProblem(review.id, problem))
              } finally {
                await reload()
              }
            })}
          >
            <Icon name="play" />{run.busy ? 'Menjalankan…' : 'Jalankan dan nilai'}
          </Button>
          {score && <span className="text-sm text-muted">{score.passed} dari {score.total} kasus lulus</span>}
        </div>
        <Notice>{run.error}</Notice>
        {results && <Results results={results} hidden={problem.cases.map(({ hidden }) => hidden)} />}
        {!review.open && <Adjust review={review} problem={problem} reload={reload} />}
      </div>
    </Card>
  )
}

function Adjust({ review, problem, reload }: { review: Review; problem: ReviewProblem; reload: () => Promise<void> }) {
  const { busy, error, run } = useAction()
  const { score } = problem
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const points = String(form.get('points'))
    void run(async () => {
      await api.adjust(review.id, problem.id, points === '' ? null : Number(points), String(form.get('note')))
      await reload()
    })
  }
  return (
    <details className="border-t border-line pt-3">
      <summary className="cursor-pointer text-sm text-muted">Tetapkan poin sendiri atau beri catatan</summary>
      <form key={`${score?.manual}${score?.points}${score?.note}`} className="mt-3 grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end" onSubmit={submit}>
        <Input label={`Poin, 0 sampai ${problem.points}`} name="points" type="number" min={0} max={problem.points} defaultValue={score?.manual ? score.points : ''} placeholder="dari kasus uji" />
        <TextArea label="Catatan untuk mahasiswa" name="note" rows={1} maxLength={1000} defaultValue={score?.note} />
        <Button type="submit" variant="quiet" disabled={busy}>Simpan</Button>
      </form>
      <Notice>{error}</Notice>
    </details>
  )
}
