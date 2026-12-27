import { useCallback, useState, type FormEvent } from 'react'
import type { CourseDetail, Person } from '../../../shared/api.ts'
import { useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Confirm, Empty, Input, LinkButton, Notice } from '../base/ui.tsx'
import { ExamItem } from '../exam/ExamItem.tsx'
import { api } from '../lib.ts'

export function CoursePage({ id }: { id: number }) {
  const { data: course, error, reload } = useData(useCallback(() => api.course(id), [id]))
  if (!course) return <PageBody title="Kelas"><Notice>{error}</Notice></PageBody>
  return (
    <PageBody
      title={course.name}
      path={[['kelas', '#/kelas']]}
      action={course.mine && <LinkButton href={`#/kelas/${id}/ujian-baru`}>Buat ujian atau latihan</LinkButton>}
    >
      {!course.mine && <p className="text-muted">Pengajar: {course.teacher}</p>}
      <Card title="Ujian dan latihan">
        {course.exams.length === 0 && <Empty>Belum ada ujian atau latihan.</Empty>}
        <ul className="daftar">{course.exams.map((exam) => <ExamItem key={exam.id} exam={exam} />)}</ul>
      </Card>
      {course.mine && <Manage course={course} reload={reload} />}
    </PageBody>
  )
}

function Manage({ course, reload }: { course: CourseDetail; reload: () => Promise<void> }) {
  return (
    <>
      <Card title="Kode gabung"><JoinCode course={course} reload={reload} /></Card>
      <Card title={`Mahasiswa (${course.people.length})`}><People course={course} reload={reload} /></Card>
      <Card title="Pengaturan kelas"><Settings course={course} reload={reload} /></Card>
    </>
  )
}

function JoinCode({ course: { id, code }, reload }: { course: CourseDetail; reload: () => Promise<void> }) {
  const { busy, error, run } = useAction()
  const change = (open: boolean) => run(async () => {
    await api.changeCode(id, open)
    await reload()
  })
  return (
    <div className="grid gap-3">
      {code
        ? <p className="font-mono text-2xl font-bold tracking-widest" aria-label="Kode gabung">{code.slice(0, 4)}-{code.slice(4)}</p>
        : <p>Kelas ini tidak menerima anggota baru.</p>}
      <p className="text-sm text-muted">
        Siapa pun yang punya kode ini bisa bergabung. Tutup pendaftarannya sebelum ujian, supaya tidak ada yang masuk dengan akun kedua.
      </p>
      <Notice>{error}</Notice>
      <div className="flex flex-wrap gap-2">
        <Button variant="quiet" disabled={busy} onClick={() => change(true)}>{code ? 'Ganti kode' : 'Terima anggota lagi'}</Button>
        {code && <Button variant="quiet" disabled={busy} onClick={() => change(false)}>Tutup pendaftaran</Button>}
      </div>
    </div>
  )
}

function People({ course, reload }: { course: CourseDetail; reload: () => Promise<void> }) {
  const [leaving, setLeaving] = useState<Person>()
  const { busy, error, run } = useAction()
  if (course.people.length === 0) return <Empty>Belum ada yang bergabung. Bagikan kode gabungnya.</Empty>
  return (
    <>
      <ul className="daftar">
        {course.people.map((person) => (
          <li key={person.id} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 break-words">{person.name} <span className="text-sm text-muted">{person.username}</span></span>
            <Button variant="plain" aria-label={`Keluarkan ${person.name}`} onClick={() => setLeaving(person)}>Keluarkan</Button>
          </li>
        ))}
      </ul>
      {leaving && (
        <Confirm
          title={`Keluarkan ${leaving.name}?`}
          action="Keluarkan"
          busy={busy}
          error={error}
          onClose={() => setLeaving(undefined)}
          onConfirm={() => run(async () => {
            await api.removeMember(course.id, leaving.id)
            await reload()
            setLeaving(undefined)
          })}
        >
          Ia tidak bisa membuka kelas ini lagi. Jawaban yang sudah ada tetap tersimpan.
        </Confirm>
      )}
    </>
  )
}

function Settings({ course, reload }: { course: CourseDetail; reload: () => Promise<void> }) {
  const [deleting, setDeleting] = useState(false)
  const rename = useAction()
  const remove = useAction()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name'))
    void rename.run(async () => {
      await api.renameCourse(course.id, name)
      await reload()
    })
  }
  return (
    <div className="grid gap-4">
      <form className="flex flex-wrap items-end gap-3" onSubmit={submit}>
        <div className="min-w-0 flex-1 basis-52"><Input label="Nama kelas" name="name" defaultValue={course.name} minLength={3} maxLength={80} required /></div>
        <Button type="submit" variant="quiet" disabled={rename.busy}>Ganti nama</Button>
      </form>
      <Notice>{rename.error}</Notice>
      <Button variant="danger" className="justify-self-start" onClick={() => setDeleting(true)}>Hapus kelas</Button>
      {deleting && (
        <Confirm
          title={`Hapus ${course.name}?`}
          action="Hapus selamanya"
          busy={remove.busy}
          error={remove.error}
          onClose={() => setDeleting(false)}
          onConfirm={async () => { if (await remove.run(() => api.deleteCourse(course.id))) location.hash = '/kelas' }}
        >
          Semua ujian, jawaban, dan nilai di kelas ini ikut terhapus. Soalnya tidak.
        </Confirm>
      )}
    </div>
  )
}
