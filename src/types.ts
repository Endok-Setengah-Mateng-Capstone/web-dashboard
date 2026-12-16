// Mirrors backend/docs/guru-api.md. Times are server-formatted WIB strings; never convert them.
export type Role = 'ADMIN' | 'GURU'
export interface Me { id: string; name: string; role: Role }
export interface Account { id: string; username: string; name: string; role: Role; active: boolean }
export const roleLabel = (r: Role) => (r === 'ADMIN' ? 'Admin' : 'Guru')
export interface Student { nisn: string; name: string; className: string; active: boolean }
export interface RowError { line: number; message: string }
export interface ImportResult { imported: number }

export interface Exam {
  id: string
  title: string
  subject: string
  start: string // WIB "YYYY-MM-DDTHH:MM", for form prefill
  end: string
  startAt: number
  endAt: number
  startWib: string
  endWib: string
  status: 'DRAFT' | 'PUBLISHED'
  version: number
  token: string | null // null until first publish; kept after unpublish (status DRAFT with a token is valid)
  shuffleQuestions: boolean
  shuffleOptions: boolean
  className: string | null
  questionCount: number
}
export interface ExamInput {
  title: string
  subject: string
  start: string
  end: string
  shuffleQuestions: boolean
  shuffleOptions: boolean
  className: string
}

export interface QuestionOption { id: string; text: string; isCorrect: boolean }
export interface Question {
  id: string
  no: number
  text: string
  qtype: 'SINGLE' | 'MULTI'
  points: number
  options: QuestionOption[]
  hasImage: boolean
}

export interface ReviewRow {
  id: string
  startedAtWib: string
  nisn: string
  name: string
  className: string
  category: string
  isViolation: boolean
  durationMs: number
  questionNo: number
}
export interface ReviewStudent {
  nisn: string
  name: string
  className: string
  counts: Record<string, number>
  timeline: ReviewRow[]
}

export type Contact = 'TERHUBUNG' | 'TERPUTUS' | 'TIDAK_PERNAH'
export interface LiveRow {
  nisn: string
  name: string
  className: string
  violationCount: number
  lastCategory: string | null
  lastSeenWib: string | null
  contact: Contact
}
export interface LiveFeed { generatedAtWib: string; rows: LiveRow[] }

export interface ResultRow {
  nisn: string
  name: string
  className: string
  correct: number
  total: number
  scorePoints: number
  maxPoints: number
  nilai: number
  submittedAtWib: string | null
  status: 'SUDAH_KUMPUL' | 'BELUM_KUMPUL'
  violationCount: number
  noContactDuringExam: boolean
  clockUnverifiedCount: number
}

export interface ReadinessRow {
  nisn: string
  name: string
  className: string
  status: 'SIAP' | 'VERSI_LAMA' | 'BELUM'
  version: number | null
  alertDeviceShort: string | null
}
export interface Readiness { ready: number; total: number; rows: ReadinessRow[] }
