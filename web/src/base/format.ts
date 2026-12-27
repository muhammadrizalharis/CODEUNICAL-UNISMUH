import type { Role } from '../../../shared/base.ts'

const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

export const dateTime = (at: number) => dateFormat.format(at)
export const count = (value: number) => numberFormat.format(value)
export const percent = (part: number) => `${Math.round(part * 100)}%`

export const ROLE_NAMES: Record<Role, string> = { student: 'Mahasiswa', teacher: 'Pengajar', admin: 'Admin' }

/** Bentuk yang dipahami isian datetime-local, dalam zona waktu peramban. */
export const toInput = (at: number) => new Date(at - new Date(at).getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
