import { useState } from 'react'
import { useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Empty, LinkButton, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'

export function ProblemsPage() {
  const { data, error, reload } = useData(api.problems)
  return (
    <PageBody title="Soal" action={<LinkButton href="#/soal/baru">Soal baru</LinkButton>}>
      <Notice>{error}</Notice>
      <Card title="Soal saya">
        {data?.length === 0 && <Empty>Belum ada soal. Buat sendiri, atau salin dari bank soal di bawah.</Empty>}
        <ul className="daftar">
          {data?.map(({ id, title, function_name, visible, hidden, used }) => (
            <li key={id} className="py-2.5">
              <a className="font-medium break-words text-brand hover:underline" href={`#/soal/${id}`}>{title}</a>
              <p className="text-sm break-words text-muted">
                <code className="font-mono">{function_name}</code> · {visible} contoh, {hidden} tersembunyi{used > 0 && ` · dipakai di ${used} ujian`}
              </p>
            </li>
          ))}
        </ul>
      </Card>
      <Bank onCopied={reload} />
    </PageBody>
  )
}

function Bank({ onCopied }: { onCopied: () => Promise<void> }) {
  const { data, error } = useData(api.bank)
  const [copied, setCopied] = useState('')
  const action = useAction()
  return (
    <Card title="Bank soal bawaan">
      <p className="mb-2 text-sm text-muted">
        Salin lalu ubah sesuka Anda. Kunci dan kasus tersembunyinya terbuka untuk umum di repositori proyek ini, jadi pakailah untuk
        latihan, bukan ujian.
      </p>
      <Notice>{error || action.error}</Notice>
      <Notice tone="success">{copied && `${copied} disalin ke soal Anda.`}</Notice>
      <ul className="daftar">
        {data?.map(({ id, title, description }) => (
          <li key={id} className="flex items-center justify-between gap-3 py-2">
            <p className="min-w-0">
              {title}
              <span className="line-clamp-1 text-sm break-all text-muted">{description.replaceAll('`', '')}</span>
            </p>
            <Button
              variant="quiet"
              aria-label={`Salin ${title}`}
              disabled={action.busy}
              onClick={() => action.run(async () => {
                setCopied((await api.copyFromBank(id)).title)
                await onCopied()
              })}
            >
              Salin
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
