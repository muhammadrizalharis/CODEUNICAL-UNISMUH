/** Kode yang hanya dibaca, dengan nomor baris. `marked` berisi nomor baris yang disorot. */
export function CodeView({ label, code, marked = [] }: { label: string; code: string; marked?: number[] }) {
  const highlighted = new Set(marked)
  return (
    <pre aria-label={label} role="region" tabIndex={0} className="kode max-h-[32rem] min-w-0 overflow-auto rounded-sm border border-line bg-ink py-2">
      {code.replace(/\n$/, '').split('\n').map((line, i) => (
        <span key={i} className={`flex w-max min-w-full ${highlighted.has(i + 1) ? 'bg-warn/20' : ''}`}>
          <span aria-hidden="true" className={`w-11 shrink-0 border-r pr-2 text-right select-none ${highlighted.has(i + 1) ? 'border-warn text-warn' : 'border-line text-muted'}`}>{i + 1}</span>
          <span className="px-3">{line || ' '}</span>
        </span>
      ))}
    </pre>
  )
}
