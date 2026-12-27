/** Bentuk data kelas, soal, ujian, dan nilai. Dipakai server dan tampilan. */
export interface Course {
  id: number
  name: string
  teacher: string
  /** true bila kelas ini diajar oleh yang bertanya. */
  mine: boolean
  members: number
  /** Hanya dikirim ke pengajarnya. null berarti kelas tidak menerima anggota baru. */
  code?: string | null
}

export interface Person {
  id: number
  username: string
  name: string
}

export interface CourseDetail extends Course {
  exams: Exam[]
  /** Kosong untuk mahasiswa. */
  people: Person[]
}

/** `args` dan `expected` adalah teks JSON. `args` selalu berupa array. */
export interface Case {
  args: string
  expected: string
  hidden: boolean
}

export interface ProblemSummary {
  id: number
  title: string
  function_name: string
  visible: number
  hidden: number
  /** Banyaknya ujian yang memakai soal ini. */
  used: number
}

export interface ProblemInput {
  title: string
  description: string
  function_name: string
  starter: string
  /** Jawaban pengajar untuk memeriksa soalnya. Tidak pernah dikirim ke mahasiswa. */
  solution: string
  cases: Case[]
}

export interface Problem extends ProblemInput {
  id: number
}

export interface BankItem {
  id: number
  title: string
  description: string
}

export type ExamKind = 'practice' | 'exam'
export type ExamState = 'upcoming' | 'open' | 'closed'

export interface ExamProblem {
  problem_id: number
  points: number
}

export interface ExamInput {
  title: string
  kind: ExamKind
  starts_at: number
  ends_at: number
  /** Batas tiap peserta sejak ia mulai. null berarti sampai ujiannya ditutup. */
  minutes: number | null
  problems: ExamProblem[]
}

export interface Exam extends Omit<ExamInput, 'problems'> {
  id: number
  course_id: number
  course: string
  mine: boolean
  state: ExamState
  published: boolean
  problem_count: number
  points: number
  /** Pengerjaan milik yang bertanya. */
  attempt: { id: number; open: boolean } | null
  /** Banyaknya pengerjaan selesai yang masih perlu dinilai. Selalu 0 untuk mahasiswa. */
  waiting: number
}

export interface ExamDetail extends Exam {
  /** Kosong untuk mahasiswa: soalnya baru terlihat setelah mulai. */
  problems: (ExamProblem & { title: string })[]
  /** Banyaknya orang yang sudah mulai. Daftar soal tidak bisa diubah lagi bila lebih dari 0. */
  started: number
}

export interface Score {
  /** Poin yang didapat, dari hitungan kasus atau dari ketetapan pengajar. */
  points: number
  passed: number
  total: number
  manual: boolean
  note: string
}

export interface AttemptProblem extends Omit<ProblemInput, 'solution' | 'cases'> {
  id: number
  points: number
  examples: Omit<Case, 'hidden'>[]
  code: string
  version: number
  /** null sampai nilainya diumumkan. */
  score: Score | null
}

export interface Attempt {
  id: number
  title: string
  course: string
  kind: ExamKind
  /** Jam server saat jawaban ini dibuat. Hitung mundur di tampilan mengikuti jam ini. */
  now: number
  deadline: number
  open: boolean
  submitted: boolean
  published: boolean
  problems: AttemptProblem[]
}

export interface Saved {
  version: number
}

export interface Result {
  attempt_id: number
  title: string
  course: string
  kind: ExamKind
  finished_at: number
  /** null bila belum diumumkan atau belum dinilai seluruhnya. */
  points: number | null
  max: number
}

export interface ScoreCell extends Score {
  /** true bila jawaban atau kasus ujinya berubah setelah dinilai. */
  stale: boolean
}

export interface AttemptRow {
  id: number
  person: Person
  open: boolean
  submitted: boolean
  finished_at: number
  /** Urutannya sama dengan urutan soal di ujian. null berarti belum dinilai. */
  scores: (ScoreCell | null)[]
  /** null bila masih ada soal yang belum dinilai. */
  total: number | null
}

export interface Grading {
  attempts: AttemptRow[]
  /** Anggota kelas yang belum pernah mulai. */
  absent: Person[]
}

export interface ReviewProblem {
  id: number
  title: string
  function_name: string
  points: number
  cases: Case[]
  cases_version: number
  code: string
  version: number
  score: ScoreCell | null
}

export interface Review extends AttemptRow {
  problems: ReviewProblem[]
}

export interface Pair {
  first: { attempt_id: number; name: string }
  second: { attempt_id: number; name: string }
  /** Bagian sidik jawaban pertama yang juga ada di jawaban kedua, 0 sampai 1. */
  first_share: number
  second_share: number
}

export interface Similarity {
  /** Banyaknya jawaban yang cukup panjang untuk dibandingkan. */
  compared: number
  too_short: number
  /** Nilai tengah kemiripan semua pasangan, sebagai pembanding. */
  median: number
  pairs: Pair[]
}

export interface ComparedCode {
  name: string
  code: string
  /** Nomor baris, mulai dari 1, yang potongannya juga ada di jawaban lain. */
  lines: number[]
}

export interface Comparison {
  first: ComparedCode
  second: ComparedCode
}
