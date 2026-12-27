import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Attempt, AttemptProblem } from '../../../shared/api.ts'
import { useAction, useData } from '../base/hooks.ts'
import { Icon } from '../base/icons.tsx'
import { PageBody } from '../base/Shell.tsx'
import { Badge, Button, Card, Confirm, Notice } from '../base/ui.tsx'
import { Editor } from '../editor/Editor.tsx'
import { api } from '../lib.ts'
import { Description } from '../problems/Description.tsx'
import { countPassed, type CaseResult } from '../sandbox/judge.js'
import { Results } from '../sandbox/Results.tsx'
import { runCases } from '../sandbox/run.js'
import type { AutoSave, Status } from './autosave.js'
import { ClosedAttempt } from './ClosedAttempt.tsx'
import { countdown, writeDuration } from './clock.js'
import { useSavers } from './useSavers.ts'

const MAX_CODE = 10_000
/** Kiriman terakhir berangkat sedikit sebelum waktunya habis, karena server menolak yang terlambat. */
const LAST_CALL = 2000

const STATUS: Record<Status, string> = {
  saved: 'Tersimpan di server',
  waiting: 'Menyimpan…',
  retrying: 'Belum tersimpan',
  conflict: 'Ada versi lain',
  closed: 'Ditutup',
}

export function Workspace({ id }: { id: number }) {
  const { data, error, reload } = useData(useCallback(() => api.attempt(id), [id]))
  if (!data) {
    return (
      <PageBody title="Pengerjaan">
        <Notice>{error}</Notice>
        {error && <Button variant="quiet" className="justify-self-start" onClick={reload}>Coba lagi</Button>}
      </PageBody>
    )
  }
  return data.open ? <OpenAttempt attempt={data} reload={reload} /> : <ClosedAttempt attempt={data} />
}

function OpenAttempt({ attempt, reload }: { attempt: Attempt; reload: () => Promise<void> }) {
  const { savers, redraw } = useSavers(attempt)
  const [current, setCurrent] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const submit = useAction()
  const problem = attempt.problems[current]!
  const saver = savers.get(problem.id)!
  const flushAll = async () => (await Promise.all([...savers.values()].map((each) => each.flush()))).every(Boolean)

  return (
    <div className="grid gap-3 py-3 [&>*]:min-w-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="min-w-0 flex-1 basis-full font-mono sm:basis-0 text-lg font-bold break-words">
          {attempt.title} <span className="block text-sm font-normal text-muted">{attempt.course}</span>
        </h1>
        <Clock attempt={attempt} onLastCall={flushAll} onEnd={reload} />
        <Button className="ml-auto sm:ml-0" onClick={() => setSubmitting(true)}><Icon name="up" />Kumpulkan</Button>
      </div>
      <div role="group" aria-label="Pilih soal" className="flex flex-wrap gap-1 border-b border-line">
        {attempt.problems.map(({ id, title }, i) => (
          <button
            key={id}
            type="button"
            aria-pressed={i === current}
            onClick={() => setCurrent(i)}
            className="max-w-full cursor-pointer truncate rounded-t-sm border border-b-0 border-line px-3 py-2 font-mono text-sm text-muted hover:text-text aria-pressed:bg-panel aria-pressed:text-text aria-pressed:shadow-[inset_0_2px_0_var(--good)]"
          >
            {i + 1}. {title}{savers.get(id)?.status === 'saved' ? '' : ' •'}
          </button>
        ))}
      </div>
      <ProblemPanel key={problem.id} attempt={attempt} problem={problem} saver={saver} redraw={redraw} />
      {submitting && (
        <Confirm
          title="Kumpulkan jawaban?"
          action="Kumpulkan"
          busy={submit.busy}
          error={submit.error}
          onClose={() => setSubmitting(false)}
          onConfirm={() => submit.run(async () => {
            if (!(await flushAll())) throw new Error('Masih ada jawaban yang belum tersimpan. Periksa koneksi Anda, lalu coba lagi.')
            await api.submit(attempt.id)
            await reload()
          })}
        >
          Setelah dikumpulkan, jawaban semua soal tidak bisa diubah lagi.
        </Confirm>
      )}
    </div>
  )
}

function Clock({ attempt, onLastCall, onEnd }: { attempt: Attempt; onLastCall: () => void; onEnd: () => void }) {
  const remaining = useMemo(() => countdown(attempt.now, attempt.deadline), [attempt])
  const [left, setLeft] = useState(remaining)
  useEffect(() => {
    const timer = setInterval(() => setLeft(remaining()), 500)
    return () => clearInterval(timer)
  }, [remaining])

  const ending = left <= LAST_CALL
  const ended = left === 0
  useEffect(() => { if (ending) onLastCall() }, [ending])
  // Jam server yang memutuskan. Bila ternyata masih terbuka, halaman ini memuat ulang sisa waktunya.
  useEffect(() => {
    if (!ended) return
    const timer = setTimeout(onEnd, 500)
    return () => clearTimeout(timer)
  }, [ended, attempt])

  const minutes = Math.ceil(left / 60_000)
  return (
    <div className={`flex items-center gap-2 font-mono ${left < 300_000 ? 'text-warn' : ''}`}>
      <Icon name="clock" />
      <span role="timer" aria-label="Sisa waktu" className="text-lg font-bold tabular-nums">{writeDuration(left)}</span>
      <span className="sr-only" role="status">{[1, 5, 10].includes(minutes) && `Sisa waktu ${minutes} menit.`}</span>
    </div>
  )
}

function ProblemPanel({ attempt, problem, saver, redraw }: {
  attempt: Attempt
  problem: AttemptProblem
  saver: AutoSave
  redraw: () => void
}) {
  const [results, setResults] = useState<CaseResult[]>()
  const run = useAction()
  const exam = attempt.kind === 'exam'

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Card title={problem.title} action={<Badge>{problem.points} poin</Badge>}>
        <div className="grid gap-4">
          <Description text={problem.description} />
          <div>
            <h3 className="mb-2 font-mono text-sm font-semibold">Contoh</h3>
            <ul className="grid gap-1 font-mono text-sm">
              {problem.examples.map(({ args, expected }, i) => (
                <li key={i} className="overflow-x-auto bg-ink px-3 py-1.5 whitespace-pre">
                  {problem.function_name}({args.trim().slice(1, -1)}) <span className="text-muted">→</span> <span className="text-good">{expected}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-muted">
            Lulus semua contoh belum tentu benar seluruhnya. Pengajar menilai dengan kasus lain yang tidak ditampilkan di sini.
          </p>
        </div>
      </Card>
      <Card
        title="Jawaban"
        action={<span role="status" className={`self-center text-xs ${saver.status === 'saved' ? 'text-good' : 'text-warn'}`}>{STATUS[saver.status]}</span>}
      >
        <div className="grid gap-3">
          {saver.status === 'conflict' && <Conflict attemptId={attempt.id} problemId={problem.id} saver={saver} />}
          <Notice tone="warning">
            {saver.status === 'retrying' && `${saver.message} Jawaban ini disimpan di peramban dan dikirim lagi otomatis. Jangan tutup tabnya.`}
          </Notice>
          <Editor
            label={`Jawaban ${problem.title}`}
            value={saver.code}
            maxLength={MAX_CODE}
            typedOnly={exam}
            rows={14}
            onChange={(code) => {
              saver.edit(code)
              redraw()
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={run.busy}
              onClick={() => run.run(async () => {
                setResults(undefined)
                setResults(await runCases(saver.code, problem.function_name, problem.examples))
              })}
            >
              <Icon name="play" />{run.busy ? 'Menjalankan…' : 'Jalankan contoh'}
            </Button>
            <span role="status" className="text-sm">{results && `${countPassed(results)} dari ${results.length} contoh cocok`}</span>
          </div>
          <Notice>{run.error}</Notice>
          {results && <Results results={results} />}
        </div>
      </Card>
    </div>
  )
}

/** Jawaban yang sama diubah di dua tempat. Orangnya sendiri yang memilih mana yang dipakai. */
function Conflict({ attemptId, problemId, saver }: { attemptId: number; problemId: number; saver: AutoSave }) {
  const { busy, error, run } = useAction()
  const choose = (keepMine: boolean) => run(async () => {
    const { problems } = await api.attempt(attemptId)
    saver.resolve(problems.find(({ id }) => id === problemId)!, keepMine)
  })
  return (
    <Notice tone="warning">
      <p className="mb-2">Jawaban ini juga diubah di tab atau perangkat lain. Pilih yang akan dipakai.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="quiet" disabled={busy} onClick={() => choose(true)}>Pakai yang di sini</Button>
        <Button variant="quiet" disabled={busy} onClick={() => choose(false)}>Pakai yang di server</Button>
      </div>
      {error}
    </Notice>
  )
}
