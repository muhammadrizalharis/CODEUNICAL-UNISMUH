/** Jalur API milik kelas, soal, ujian, dan penilaian. */
import type {
  Attempt, BankItem, Comparison, Course, CourseDetail, Exam, ExamDetail, ExamInput, Grading, Problem, ProblemInput, ProblemSummary,
  Result, Review, Saved, Similarity,
} from '../../shared/api.ts'
import { request } from './base/api.ts'

export interface RunSummary {
  passed: number
  total: number
  version: number
  cases_version: number
}

export const api = {
  courses: () => request<Course[]>('/courses'),
  course: (id: number) => request<CourseDetail>(`/courses/${id}`),
  createCourse: (name: string) => request<Course>('/courses', 'POST', { name }),
  joinCourse: (code: string) => request<Course>('/courses/join', 'POST', { code }),
  renameCourse: (id: number, name: string) => request(`/courses/${id}`, 'PUT', { name }),
  changeCode: (id: number, open: boolean) => request(`/courses/${id}/code`, 'PUT', { open }),
  deleteCourse: (id: number) => request(`/courses/${id}`, 'DELETE'),
  removeMember: (id: number, member: number) => request(`/courses/${id}/members/${member}`, 'DELETE'),

  problems: () => request<ProblemSummary[]>('/problems'),
  problem: (id: number) => request<Problem>(`/problems/${id}`),
  saveProblem: (id: number | null, input: ProblemInput) =>
    request<Problem>(id === null ? '/problems' : `/problems/${id}`, id === null ? 'POST' : 'PUT', input),
  deleteProblem: (id: number) => request(`/problems/${id}`, 'DELETE'),
  bank: () => request<BankItem[]>('/bank'),
  copyFromBank: (id: number) => request<Problem>(`/bank/${id}`, 'POST'),

  exams: () => request<Exam[]>('/exams'),
  exam: (id: number) => request<ExamDetail>(`/exams/${id}`),
  createExam: (courseId: number, input: ExamInput) => request<Exam>(`/courses/${courseId}/exams`, 'POST', input),
  updateExam: (id: number, input: ExamInput) => request(`/exams/${id}`, 'PUT', input),
  deleteExam: (id: number) => request(`/exams/${id}`, 'DELETE'),
  publish: (id: number, published: boolean) => request(`/exams/${id}/published`, 'PUT', { published }),

  start: (examId: number) => request<Attempt>(`/exams/${examId}/start`, 'POST'),
  attempt: (id: number) => request<Attempt>(`/attempts/${id}`),
  saveAnswer: (id: number, problemId: number, code: string, version: number) =>
    request<Saved>(`/attempts/${id}/answers/${problemId}`, 'PUT', { code, version }),
  submit: (id: number) => request(`/attempts/${id}/submit`, 'POST'),
  results: () => request<Result[]>('/results'),

  grading: (examId: number) => request<Grading>(`/exams/${examId}/grading`),
  review: (attemptId: number) => request<Review>(`/attempts/${attemptId}/review`),
  saveRun: (attemptId: number, problemId: number, run: RunSummary) => request(`/attempts/${attemptId}/scores/${problemId}`, 'PUT', run),
  adjust: (attemptId: number, problemId: number, points: number | null, note: string) =>
    request(`/attempts/${attemptId}/scores/${problemId}/manual`, 'PUT', { points, note }),

  similarity: (examId: number, problemId: number) => request<Similarity>(`/exams/${examId}/similarity?problem=${problemId}`),
  compare: (examId: number, problemId: number, first: number, second: number) =>
    request<Comparison>(`/exams/${examId}/similarity/pair?problem=${problemId}&first=${first}&second=${second}`),
}
