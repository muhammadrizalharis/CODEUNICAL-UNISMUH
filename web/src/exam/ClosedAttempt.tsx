import type { Attempt } from '../../../shared/api.ts'
import { count } from '../base/format.ts'
import { PageBody } from '../base/Shell.tsx'
import { Badge, Card, Notice } from '../base/ui.tsx'
import { CodeView } from '../editor/CodeView.tsx'
import { Description } from '../problems/Description.tsx'

/** Pengerjaan yang sudah selesai: jawaban sendiri, dan nilainya bila sudah diumumkan. */
export function ClosedAttempt({ attempt }: { attempt: Attempt }) {
  return (
    <PageBody title={attempt.title} path={[['hasil', '#/hasil']]}>
      <Notice tone="info">
        {attempt.submitted ? 'Jawaban sudah dikumpulkan.' : 'Waktu sudah habis. Yang dinilai adalah jawaban terakhir yang tersimpan.'}{' '}
        {attempt.published ? 'Nilainya sudah diumumkan.' : 'Nilainya belum diumumkan.'}
      </Notice>
      {attempt.problems.map(({ id, title, description, points, code, score }) => (
        <Card
          key={id}
          title={title}
          action={score ? <Badge tone={score.points === points ? 'good' : 'plain'}>{count(score.points)} dari {points}</Badge> : <Badge>{points} poin</Badge>}
        >
          <div className="grid gap-3 [&>*]:min-w-0">
            <details>
              <summary className="cursor-pointer text-sm text-muted">Lihat soalnya</summary>
              <div className="mt-2"><Description text={description} /></div>
            </details>
            <CodeView label={`Jawaban Anda untuk ${title}`} code={code} />
            {score && (
              <p className="text-sm text-muted">
                {score.manual ? 'Poin ditetapkan oleh pengajar.' : `${score.passed} dari ${score.total} kasus uji lulus.`}
              </p>
            )}
            {score?.note && <Notice tone="info"><span className="whitespace-pre-line">Catatan pengajar: {score.note}</span></Notice>}
          </div>
        </Card>
      ))}
    </PageBody>
  )
}
