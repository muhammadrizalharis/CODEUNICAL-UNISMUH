// @ts-check
import { judge } from './judge.js'

/** Batas tiap kasus. Lihat docs/SANDBOX.md sebelum mengubahnya. */
const LIMIT = 2000

/**
 * Jalankan kode di sandbox. Tiap pemanggilan memakai iframe baru, jadi kode satu orang tidak bisa meninggalkan
 * apa pun untuk orang berikutnya.
 *
 * @param {string} code
 * @param {string} name nama fungsi yang dipanggil
 * @param {{ args: string, expected: string }[]} cases
 * @returns {Promise<import('./judge.js').CaseResult[]>}
 */
export function runCases(code, name, cases) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.title = 'Sandbox'
    frame.hidden = true
    frame.src = '/sandbox'

    /** @param {() => void} settle */
    function finish(settle) {
      clearTimeout(timer)
      removeEventListener('message', listen)
      frame.remove()
      settle()
    }

    /** @param {MessageEvent} event */
    function listen({ source, data }) {
      if (source !== frame.contentWindow) return
      finish(() => {
        try {
          resolve(judge(name, cases, data, LIMIT))
        } catch (error) {
          reject(error)
        }
      })
    }

    // Jaga-jaga bila seluruh sandbox mati, misalnya karena kodenya menghabiskan memori.
    const timer = setTimeout(
      () => finish(() => reject(new Error('Sandbox tidak merespons. Kodenya mungkin memakai terlalu banyak memori.'))),
      cases.length * LIMIT + 10_000,
    )
    addEventListener('message', listen)
    // Halaman sandbox berasal dari origin buram, jadi tujuannya tidak bisa ditulis selain '*'.
    frame.onload = () => frame.contentWindow?.postMessage({ code, name, args: cases.map(({ args }) => args), limit: LIMIT }, '*')
    document.body.append(frame)
  })
}
