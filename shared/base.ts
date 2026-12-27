/** Bentuk data dasar yang dikirim server dan dipakai tampilan. */
/** Urutannya penting: tiap peran bisa melakukan semua hal yang bisa dilakukan peran sebelumnya. */
export const ROLES = ['student', 'teacher', 'admin'] as const
export type Role = (typeof ROLES)[number]

export interface User {
  id: number
  username: string
  name: string
  role: Role
  active: boolean
  created_at: number
}

export interface AuditEntry {
  id: number
  at: number
  actor: string
  action: string
  detail: string
}
