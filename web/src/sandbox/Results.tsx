import { Icon } from '../base/icons.tsx'
import { Badge } from '../base/ui.tsx'
import type { CaseResult } from './judge.js'

/** Hasil tiap kasus uji. `hidden` menandai kasus yang tidak dilihat mahasiswa. */
export function Results({ results, hidden = [] }: { results: CaseResult[]; hidden?: boolean[] }) {
  return (
    <ul className="grid gap-2" aria-label="Hasil kasus uji">
      {results.map(({ ok, call, expected, got, line, logs, ms }, i) => (
        <li key={i} className={`min-w-0 border-l-4 bg-ink px-3 py-2 text-sm ${ok ? 'border-good' : 'border-danger'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Icon name={ok ? 'check' : 'cross'} className={`size-4 ${ok ? 'text-good' : 'text-danger'}`} />
            <b className="font-medium">{ok ? 'Cocok' : 'Belum cocok'}</b>
            {hidden[i] && <Badge>tersembunyi</Badge>}
            <span className="ml-auto text-xs text-muted">{ms} ms</span>
          </div>
          <dl className="mt-1 grid gap-x-3 font-mono text-xs leading-5 sm:grid-cols-[5.5rem_1fr] [&_dd]:max-h-40 [&_dd]:overflow-auto [&_dd]:break-all [&_dd]:whitespace-pre-wrap [&_dt]:text-muted">
            <dt>Panggil</dt><dd>{call}</dd>
            {!ok && <><dt>Harusnya</dt><dd>{expected}</dd></>}
            {!ok && <><dt>Hasil</dt><dd>{got}{line > 0 && ` (baris ${line})`}</dd></>}
            {logs.length > 0 && <><dt>console.log</dt><dd>{logs.join('\n')}</dd></>}
          </dl>
        </li>
      ))}
    </ul>
  )
}
