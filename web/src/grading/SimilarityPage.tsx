import { useCallback, useState } from 'react'
import type { ComparedCode, ExamDetail, Pair } from '../../../shared/api.ts'
import { percent } from '../base/format.ts'
import { useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Empty, Notice, Select } from '../base/ui.tsx'
import { CodeView } from '../editor/CodeView.tsx'
import { api } from '../lib.ts'

export function SimilarityPage({ examId }: { examId: number }) {
  const { data: exam, error } = useData(useCallback(() => api.exam(examId), [examId]))
  if (!exam) return <PageBody title="Kemiripan"><Notice>{error}</Notice></PageBody>
  return <Pairs exam={exam} />
}

function Pairs({ exam }: { exam: ExamDetail }) {
  const [problemId, setProblemId] = useState(exam.problems[0]?.problem_id ?? 0)
  const [open, setOpen] = useState<Pair>()
  const { data, error } = useData(useCallback(() => api.similarity(exam.id, problemId), [exam.id, problemId]))
  return (
    <PageBody title="Kemiripan" path={[['ujian', `#/ujian/${exam.id}`]]}>
      <Notice tone="warning">
        <b>Kemiripan bukan bukti kecurangan.</b> Soal pendek sering punya satu cara yang wajar, dan dua orang bisa menulisnya sendiri-sendiri.
        Pakai daftar ini untuk memilih jawaban yang perlu dibaca, lalu bicaralah dengan orangnya.
      </Notice>
      <Card title={exam.title}>
        <Select label="Soal" value={problemId} onChange={(event) => { setProblemId(Number(event.target.value)); setOpen(undefined) }}>
          {exam.problems.map(({ problem_id, title }) => <option key={problem_id} value={problem_id}>{title}</option>)}
        </Select>
        <Notice>{error}</Notice>
        {data && (
          <>
            <p className="mt-3 text-sm text-muted">
              {data.compared} jawaban dibandingkan{data.too_short > 0 && `, ${data.too_short} terlalu pendek untuk dibandingkan`}.
              {data.pairs.length > 0 && ` Nilai tengah semua pasangan: ${percent(data.median)}.`}
            </p>
            {data.pairs.length === 0 && <Empty>Tidak ada pasangan yang mirip.</Empty>}
            <ul className="mt-2 daftar">
              {data.pairs.map((pair) => (
                <li key={`${pair.first.attempt_id}-${pair.second.attempt_id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                  <p className="min-w-0 flex-1 basis-60 text-sm break-words">
                    <b className="font-mono">{percent(pair.first_share)}</b> dari {pair.first.name},{' '}
                    <b className="font-mono">{percent(pair.second_share)}</b> dari {pair.second.name}
                  </p>
                  <Button variant="quiet" aria-pressed={pair === open} onClick={() => setOpen(pair)}>Bandingkan</Button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      {open && <Compared key={`${problemId}-${open.first.attempt_id}-${open.second.attempt_id}`} examId={exam.id} problemId={problemId} pair={open} />}
    </PageBody>
  )
}

function Compared({ examId, problemId, pair: { first, second } }: { examId: number; problemId: number; pair: Pair }) {
  const { data, error } = useData(useCallback(
    () => api.compare(examId, problemId, first.attempt_id, second.attempt_id), [examId, problemId, first.attempt_id, second.attempt_id],
  ))
  const side = ({ name, code, lines }: ComparedCode) => (
    <div className="grid min-w-0 content-start gap-2">
      <h3 className="font-mono text-sm font-semibold break-words">{name}</h3>
      <CodeView label={`Jawaban ${name}`} code={code} marked={lines} />
    </div>
  )
  return (
    <Card title="Berdampingan">
      <Notice>{error}</Notice>
      {data && (
        <>
          <p className="mb-3 text-sm text-muted">Baris yang disorot memuat potongan yang sama setelah nama variabel dan komentarnya diabaikan.</p>
          <div className="grid gap-4 md:grid-cols-2">{side(data.first)}{side(data.second)}</div>
        </>
      )}
    </Card>
  )
}
