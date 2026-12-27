/**
 * Isi halaman sandbox. Tiap kasus uji dijalankan di Worker baru, dan Worker itu dihentikan bila melewati batas waktu.
 * Halaman ini tidak tahu jawaban yang benar: ia mengembalikan hasilnya, lalu aplikasi yang membandingkan.
 *
 * @typedef {{ code: string, name: string, args: string[], limit: number }} Job
 *   `args` berisi satu teks JSON berupa array untuk tiap kasus. `limit` dalam milidetik.
 * @typedef {{ value?: string, error?: string, line?: number, logs: string[], timeout?: boolean, ms: number }} Outcome
 */

/**
 * @param {string} prelude bagian awal dari worker.js, disusun oleh server/src/sandbox.js
 * @param {number} maxText
 */
export function startRunner(prelude, maxText) {
  const LANES = 4
  const application = new URL(location.href).origin
  const before = prelude.split('\n').length

  /** @param {Job} job @param {string} args @returns {Promise<Outcome>} */
  function runCase({ code, name, limit }, args) {
    return new Promise((resolve) => {
      const call = `;__run(typeof ${name} === 'undefined' ? undefined : ${name}, ${JSON.stringify(name)}, ${args})`
      const address = URL.createObjectURL(new Blob([prelude, '\n', code, '\n', call], { type: 'text/javascript' }))
      const worker = new Worker(address)
      const started = performance.now()

      /** @param {Omit<Outcome, 'ms'>} outcome */
      function finish(outcome) {
        clearTimeout(timer)
        worker.terminate()
        URL.revokeObjectURL(address)
        const line = Math.max(0, (outcome.line ?? 0) - before)
        // Baris di luar kode mahasiswa berarti kurung atau tanda petiknya belum ditutup.
        resolve({ ...outcome, line: line > code.split('\n').length ? 0 : line, ms: Math.round(performance.now() - started) })
      }

      const timer = setTimeout(() => finish({ timeout: true, logs: [] }), limit)
      worker.onmessage = ({ data }) => finish(readReply(data))
      worker.onerror = (event) => {
        event.preventDefault()
        finish({ error: (event.message || 'Kode tidak bisa dibaca.').replace(/^Uncaught /, '').slice(0, 500), line: event.lineno, logs: [] })
      }
    })
  }

  /** Kode mahasiswa bisa mengirim pesan apa saja, jadi bentuknya diperiksa. @param {any} data */
  function readReply(data) {
    /** @param {unknown} text */
    const short = (text) => (typeof text === 'string' && text.length <= maxText ? text : undefined)
    const logs = Array.isArray(data?.logs) ? data.logs.slice(0, 200).map(short).filter((/** @type {unknown} */ line) => line !== undefined) : []
    const value = short(data?.value)
    if (value !== undefined) return { value, logs }
    return { error: short(data?.error) ?? 'Hasilnya tidak bisa dibaca.', line: Number(data?.line) || 0, logs }
  }

  addEventListener('message', async ({ data, source }) => {
    if (source !== parent) return
    /** @type {Job} */
    const job = data
    /** @type {Outcome[]} */
    const outcomes = []
    let next = 0
    await Promise.all(Array.from({ length: LANES }, async () => {
      while (next < job.args.length) {
        const i = next++
        outcomes[i] = await runCase(job, /** @type {string} */ (job.args[i]))
      }
    }))
    parent.postMessage(outcomes, application)
  })
}
