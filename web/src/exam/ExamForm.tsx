import { useCallback, useState, type FormEvent } from 'react'
import type { ExamDetail, ExamInput, ExamKind, ExamProblem, ProblemSummary } from '../../../shared/api.ts'
import { toInput } from '../base/format.ts'
import { useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Checkbox, Input, LinkButton, Notice, Select } from '../base/ui.tsx'
import { api } from '../lib.ts'

const HOUR = 3_600_000

/** Buat ujian di sebuah kelas. */
export function NewExam({ courseId }: { courseId: number }) {
  const { data, error } = useData(useCallback(() => Promise.all([api.course(courseId), api.problems()]), [courseId]))
  if (!data) return <PageBody title="Ujian baru"><Notice>{error}</Notice></PageBody>
  const [course, problems] = data
  const start = Math.ceil(Date.now() / HOUR) * HOUR
  return (
    <PageBody title="Ujian baru" path={[['kelas', '#/kelas'], [course.name, `#/kelas/${course.id}`]]}>
      <ExamForm
        initial={{ title: '', kind: 'exam', starts_at: start, ends_at: start + 2 * HOUR, minutes: null, problems: [] }}
        problems={problems}
        locked={false}
        save={async (input) => { location.hash = `/ujian/${(await api.createExam(courseId, input)).id}` }}
      />
    </PageBody>
  )
}

export function EditExam({ id }: { id: number }) {
  const { data, error } = useData(useCallback(() => Promise.all([api.exam(id), api.problems()]), [id]))
  if (!data) return <PageBody title="Ubah ujian"><Notice>{error}</Notice></PageBody>
  const [exam, problems] = data as [ExamDetail, ProblemSummary[]]
  return (
    <PageBody title="Ubah ujian" path={[['ujian', `#/ujian/${id}`]]}>
      <ExamForm
        initial={exam}
        problems={problems}
        locked={exam.started > 0}
        save={async (input) => {
          await api.updateExam(id, input)
          location.hash = `/ujian/${id}`
        }}
      />
    </PageBody>
  )
}

function ExamForm({ initial, problems, locked, save }: {
  initial: ExamInput
  problems: ProblemSummary[]
  /** true bila sudah ada yang mengerjakan, sehingga daftar soalnya tidak bisa diubah. */
  locked: boolean
  save: (input: ExamInput) => Promise<void>
}) {
  const [chosen, setChosen] = useState<ExamProblem[]>(initial.problems.map(({ problem_id, points }) => ({ problem_id, points })))
  const { busy, error, run } = useAction()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '')
    const minutes = value('minutes')
    void run(() => save({
      title: value('title'),
      kind: value('kind') as ExamKind,
      starts_at: new Date(value('starts_at')).getTime(),
      ends_at: new Date(value('ends_at')).getTime(),
      minutes: minutes ? Number(minutes) : null,
      problems: chosen,
    }))
  }

  const toggle = (id: number) => setChosen(chosen.some(({ problem_id }) => problem_id === id)
    ? chosen.filter(({ problem_id }) => problem_id !== id)
    : [...chosen, { problem_id: id, points: 20 }])

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <Card title="Waktu dan jenis">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Judul" name="title" defaultValue={initial.title} minLength={3} maxLength={100} required />
          <Select label="Jenis" name="kind" defaultValue={initial.kind}>
            <option value="exam">Ujian (tempel dimatikan)</option>
            <option value="practice">Latihan (tempel boleh)</option>
          </Select>
          <Input label="Dibuka" name="starts_at" type="datetime-local" defaultValue={toInput(initial.starts_at)} required />
          <Input label="Ditutup" name="ends_at" type="datetime-local" defaultValue={toInput(initial.ends_at)} required />
          <Input label="Menit untuk tiap orang (kosong: sampai ditutup)" name="minutes" type="number" min={1} max={600} defaultValue={initial.minutes ?? ''} />
        </div>
      </Card>
      <Card title={`Soal: ${chosen.length} dipilih, ${chosen.reduce((sum, { points }) => sum + points, 0)} poin`}>
        {locked && <p className="mb-3 text-sm text-muted">Sudah ada yang mengerjakan, jadi soal dan poinnya terkunci.</p>}
        {problems.length === 0 && <p className="text-sm">Belum ada soal. <LinkButton variant="quiet" href="#/soal">Buat soal dulu</LinkButton></p>}
        <ul className="daftar">
          {problems.map(({ id, title, visible, hidden }) => {
            const item = chosen.find(({ problem_id }) => problem_id === id)
            return (
              <li key={id} className="flex flex-wrap items-center gap-x-4 py-1.5">
                <div className="min-w-0 flex-1 basis-60">
                  <Checkbox label={`${title} (${visible} contoh, ${hidden} tersembunyi)`} checked={Boolean(item)} disabled={locked} onChange={() => toggle(id)} />
                </div>
                {item && (
                  <input
                    type="number"
                    aria-label={`Poin untuk ${title}`}
                    className="w-20 rounded-sm border border-line bg-ink px-2 py-1 disabled:opacity-60"
                    min={1}
                    max={100}
                    required
                    disabled={locked}
                    value={item.points || ''}
                    onChange={(event) => setChosen(chosen.map((each) => (each === item ? { ...item, points: Number(event.target.value) } : each)))}
                  />
                )}
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-sm text-muted">Urutan di ujian mengikuti urutan Anda mencentang.</p>
      </Card>
      <Notice>{error}</Notice>
      <Button type="submit" className="justify-self-start" disabled={busy || chosen.length === 0}>Simpan ujian</Button>
    </form>
  )
}
