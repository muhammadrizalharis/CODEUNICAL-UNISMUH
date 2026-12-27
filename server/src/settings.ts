/** Pengaturan aplikasi. Penjelasan tiap variabel ada di docs/PENGATURAN.md. */
import { baseSettings, type BaseSettings, type Env } from './base/settings.ts'

export type Settings = BaseSettings

export const loadSettings = (env: Env = process.env): Settings => baseSettings('codeunical', env)
