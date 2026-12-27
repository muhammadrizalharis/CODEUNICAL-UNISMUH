import { type FormEvent } from 'react'
import type { Course } from '../../../shared/api.ts'
import type { User } from '../../../shared/base.ts'
import { useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Empty, Input, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'

/** Satu isian dan satu tombol: nama kelas untuk pengajar, kode gabung untuk mahasiswa. */
function AddCourse({ label, action, add, ...input }: { label: string; action: string; add: (value: string) => Promise<Course>; maxLength: number; minLength?: number; placeholder?: string }) {
  const { busy, error, run } = useAction()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get('value'))
    void run(async () => { location.hash = `/kelas/${(await add(value)).id}` })
  }
  return (
    <form className="grid gap-3" onSubmit={submit}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-52"><Input label={label} name="value" autoComplete="off" required {...input} /></div>
        <Button type="submit" disabled={busy}>{action}</Button>
      </div>
      <Notice>{error}</Notice>
    </form>
  )
}

export function JoinCourse() {
  return <AddCourse label="Kode gabung dari pengajar" action="Gabung" add={api.joinCourse} maxLength={20} placeholder="ABCD-EFGH" />
}

export function CoursesPage({ user }: { user: User }) {
  const { data, error } = useData(api.courses)
  const teaches = user.role !== 'student'
  return (
    <PageBody title="Kelas">
      <Card title={teaches ? 'Buat kelas' : 'Gabung kelas'}>
        {teaches
          ? <AddCourse label="Nama kelas" action="Buat kelas" add={api.createCourse} minLength={3} maxLength={80} />
          : <JoinCourse />}
      </Card>
      <Notice>{error}</Notice>
      <Card title="Daftar kelas">
        {data?.length === 0 && <Empty>Belum ada kelas.</Empty>}
        <ul className="daftar">
          {data?.map(({ id, name, teacher, mine, members }) => (
            <li key={id} className="py-3">
              <a className="font-medium break-words text-brand hover:underline" href={`#/kelas/${id}`}>{name}</a>
              <p className="text-sm text-muted">{mine ? 'Anda mengajar' : teacher} · {members} mahasiswa</p>
            </li>
          ))}
        </ul>
      </Card>
    </PageBody>
  )
}
