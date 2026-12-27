// @ts-check
/** Hitung mundur yang mengikuti jam server, karena jam komputer mahasiswa bisa salah atau sengaja diubah. */

/**
 * @param {number} serverNow jam server saat jawabannya dibuat
 * @param {number} deadline
 * @returns {() => number} sisa waktu dalam milidetik, tidak pernah negatif
 */
export function countdown(serverNow, deadline) {
  // performance.now() tidak ikut berubah saat jam komputer diganti.
  const received = performance.now()
  return () => Math.max(0, deadline - serverNow - (performance.now() - received))
}

/** @param {number} milliseconds */
export function writeDuration(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000)
  const days = Math.floor(seconds / 86_400)
  if (days) return `${days} hari ${Math.floor((seconds % 86_400) / 3600)} jam`
  /** @param {number} value */
  const two = (value) => String(value).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  const rest = `${two(Math.floor((seconds % 3600) / 60))}:${two(seconds % 60)}`
  return hours ? `${hours}:${rest}` : rest
}
