import type { Exam } from '../../../shared/api.ts'
import { dateTime } from '../base/format.ts'
import { Badge } from '../base/ui.tsx'

function StateBadge({ exam }: { exam: Exam }) {
  if (exam.attempt?.open) return <Badge tone="accent">sedang dikerjakan</Badge>
  if (exam.attempt) return <Badge tone="good">selesai</Badge>
  if (exam.state === 'upcoming') return <Badge>belum mulai</Badge>
  return exam.state === 'open' ? <Badge tone="good">dibuka</Badge> : <Badge>ditutup</Badge>
}

/** Satu baris ujian di dasbor dan halaman kelas. */
export function ExamItem({ exam, showCourse = false }: { exam: Exam; showCourse?: boolean }) {
  const { id, title, kind, course, state, starts_at, ends_at, minutes, problem_count, waiting } = exam
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1 basis-60 break-words">
        <a className="font-medium text-brand hover:underline" href={`#/ujian/${id}`}>{title}</a>
        <p className="text-sm text-muted">
          {showCourse && `${course} · `}{kind === 'exam' ? 'Ujian' : 'Latihan'} · {problem_count} soal
          {minutes !== null && ` · ${minutes} menit`} · {state === 'upcoming' ? `mulai ${dateTime(starts_at)}` : `sampai ${dateTime(ends_at)}`}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {waiting > 0 && <Badge tone="warn">{waiting} perlu dinilai</Badge>}
        {exam.mine && exam.published && <Badge tone="good">nilai diumumkan</Badge>}
        <StateBadge exam={exam} />
      </div>
    </li>
  )
}
