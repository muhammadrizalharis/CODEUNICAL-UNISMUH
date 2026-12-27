import { count, dateTime } from '../base/format.ts'
import { useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Badge, Card, Empty, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'

export function ResultsPage() {
  const { data, error } = useData(api.results)
  return (
    <PageBody title="Hasil">
      <Notice>{error}</Notice>
      <Card title="Yang sudah selesai">
        {data?.length === 0 && <Empty>Belum ada ujian atau latihan yang selesai.</Empty>}
        <ul className="daftar">
          {data?.map(({ attempt_id, title, course, finished_at, points, max }) => (
            <li key={attempt_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <p className="min-w-0 flex-1 basis-60 break-words">
                <a className="font-medium text-brand hover:underline" href={`#/kerjakan/${attempt_id}`}>{title}</a>
                <span className="block text-sm text-muted">{course} · selesai {dateTime(finished_at)}</span>
              </p>
              {points === null
                ? <Badge>belum diumumkan</Badge>
                : <span className="font-mono text-lg font-bold">{count(points)}<span className="text-sm font-normal text-muted"> / {max}</span></span>}
            </li>
          ))}
        </ul>
      </Card>
    </PageBody>
  )
}
