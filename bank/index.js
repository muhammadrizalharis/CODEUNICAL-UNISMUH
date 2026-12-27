// @ts-check
/**
 * Bank soal bawaan. Pengajar menyalinnya menjadi soal sendiri, lalu bebas mengubahnya.
 * Kunci dan kasus tersembunyinya terbuka di repositori ini, jadi cocok untuk latihan, bukan untuk ujian.
 */
import { LISTS } from './lists.js'
import { NUMBERS } from './numbers.js'
import { TEXTS } from './texts.js'

export const BANK = [...NUMBERS, ...TEXTS, ...LISTS]
