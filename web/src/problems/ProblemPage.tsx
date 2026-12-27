import { useCallback, useState, type FormEvent } from 'react'
import type { Case, Problem, ProblemInput } from '../../../shared/api.ts'
import { useAction, useData } from '../base/hooks.ts'
import { Icon } from '../base/icons.tsx'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Checkbox, Confirm, Input, Notice, TextArea } from '../base/ui.tsx'
import { Editor } from '../editor/Editor.tsx'
import { api } from '../lib.ts'
import { countPassed, type CaseResult } from '../sandbox/judge.js'
import { Results } from '../sandbox/Results.tsx'
import { runCases } from '../sandbox/run.js'

const EMPTY: ProblemInput = {
  title: '',
  description: '',
  function_name: 'jawab',
  starter: 'function jawab(a, b) {\n  // Tulis jawaban Anda di sini.\n}\n',
  solution: '',
  cases: [{ args: '[1, 2]', expected: '3', hidden: false }],
}

/** `id` null berarti soal baru. */
export function ProblemPage({ id }: { id: number | null }) {
  const { data, error } = useData<ProblemInput>(useCallback(async () => (id === null ? EMPTY : api.problem(id)), [id]))
  if (!data) return <PageBody title="Soal"><Notice>{error}</Notice></PageBody>
  return (
    <PageBody title={id === null ? 'Soal baru' : data.title} path={[['soal', '#/soal']]}>
      <ProblemForm initial={data} id={id} />
    </PageBody>
  )
}

function ProblemForm({ initial, id }: { initial: ProblemInput; id: number | null }) {
  const [problem, setProblem] = useState<ProblemInput>(() => {
    const { title, description, function_name, starter, solution, cases } = initial
    return { title, description, function_name, starter, solution, cases }
  })
  const [saved, setSaved] = useState(false)
  const [results, setResults] = useState<CaseResult[]>()
  const [deleting, setDeleting] = useState(false)
  const save = useAction()
  const check = useAction()
  const remove = useAction()

  function change(part: Partial<ProblemInput>) {
    setProblem((old) => ({ ...old, ...part }))
    setSaved(false)
    setResults(undefined)
  }
  const changeCase = (at: number, part: Partial<Case>) =>
    change({ cases: problem.cases.map((each, i) => (i === at ? { ...each, ...part } : each)) })

  async function submit(event: FormEvent) {
    event.preventDefault()
    let result: Problem | undefined
    const done = await save.run(async () => { result = await api.saveProblem(id, problem) })
    setSaved(done)
    if (done && id === null && result) location.hash = `/soal/${result.id}`
  }

  const visible = problem.cases.filter(({ hidden }) => !hidden).length
  return (
    <form className="grid gap-4 [&>*]:min-w-0" onSubmit={submit}>
      <Card title="Yang dilihat mahasiswa">
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Judul" value={problem.title} onChange={(e) => change({ title: e.target.value })} minLength={3} maxLength={100} required />
            <Input
              label="Nama fungsi yang harus ditulis"
              className="w-full min-w-0 rounded-sm border border-line bg-ink px-3 py-2 font-mono text-base text-text sm:text-sm"
              value={problem.function_name}
              onChange={(e) => change({ function_name: e.target.value })}
              maxLength={40}
              required
            />
          </div>
          <TextArea label="Deskripsi. Kode ditulis di antara tanda `." rows={7} value={problem.description} onChange={(e) => change({ description: e.target.value })} maxLength={8000} required />
          <p className="text-sm text-muted">Kode awal di editor mahasiswa</p>
          <Editor label="Kode awal" rows={6} value={problem.starter} maxLength={4000} onChange={(starter) => change({ starter })} />
        </div>
      </Card>

      <Card title={`Kasus uji: ${visible} contoh, ${problem.cases.length - visible} tersembunyi`}>
        <p className="mb-3 text-sm text-muted">
          Masukan ditulis sebagai array JSON berisi semua argumen: <code className="font-mono">[3, "halo"]</code> berarti{' '}
          <code className="font-mono">{problem.function_name || 'f'}(3, "halo")</code>. Kasus tersembunyi tidak pernah dikirim ke mahasiswa.
        </p>
        <ol className="grid gap-3 [&_textarea]:font-mono">
          {problem.cases.map((item, i) => (
            <li key={i} className="grid items-end gap-3 border-l-4 border-line pl-3 sm:grid-cols-[1fr_1fr_auto]">
              <TextArea label={`Masukan ${i + 1}`} rows={1} value={item.args} onChange={(e) => changeCase(i, { args: e.target.value })} maxLength={1500} spellCheck={false} required />
              <TextArea label={`Hasil ${i + 1}`} rows={1} value={item.expected} onChange={(e) => changeCase(i, { expected: e.target.value })} maxLength={1500} spellCheck={false} required />
              <div className="flex items-center justify-between gap-3">
                <Checkbox label="Tersembunyi" checked={item.hidden} onChange={(e) => changeCase(i, { hidden: e.target.checked })} />
                <Button variant="plain" aria-label={`Hapus kasus ${i + 1}`} disabled={problem.cases.length === 1} onClick={() => change({ cases: problem.cases.filter((_, at) => at !== i) })}>
                  <Icon name="trash" />
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <Button
          variant="quiet"
          className="mt-3"
          disabled={problem.cases.length >= 30}
          onClick={() => change({ cases: [...problem.cases, { args: '[]', expected: '', hidden: true }] })}
        >
          <Icon name="plus" />Tambah kasus
        </Button>
        {visible === 0 && <div className="mt-3"><Notice tone="warning">Belum ada contoh yang terlihat, jadi mahasiswa tidak bisa mencoba kodenya.</Notice></div>}
      </Card>

      <Card title="Jawaban Anda">
        <div className="grid gap-3">
          <p className="text-sm text-muted">Dipakai untuk memeriksa bahwa soalnya bisa diselesaikan. Tidak pernah dikirim ke mahasiswa.</p>
          <Editor label="Jawaban pengajar" rows={10} value={problem.solution} maxLength={10_000} onChange={(solution) => change({ solution })} />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="quiet"
              disabled={check.busy}
              onClick={() => check.run(async () => setResults(await runCases(problem.solution, problem.function_name, problem.cases)))}
            >
              <Icon name="play" />Periksa semua kasus
            </Button>
            <span role="status" className="text-sm">{results && `${countPassed(results)} dari ${results.length} kasus cocok`}</span>
          </div>
          <Notice>{check.error && `Belum bisa diperiksa: ${check.error}`}</Notice>
          {results && <Results results={results} hidden={problem.cases.map(({ hidden }) => hidden)} />}
        </div>
      </Card>

      <Notice>{save.error}</Notice>
      <Notice tone="success">{saved && 'Soal tersimpan.'}</Notice>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.busy}>Simpan soal</Button>
        {id !== null && <Button variant="danger" onClick={() => setDeleting(true)}>Hapus soal</Button>}
      </div>
      {deleting && id !== null && (
        <Confirm
          title="Hapus soal ini?"
          action="Hapus selamanya"
          busy={remove.busy}
          error={remove.error}
          onClose={() => setDeleting(false)}
          onConfirm={async () => { if (await remove.run(() => api.deleteProblem(id))) location.hash = '/soal' }}
        >
          Soal yang masih dipakai di sebuah ujian tidak bisa dihapus.
        </Confirm>
      )}
    </form>
  )
}
