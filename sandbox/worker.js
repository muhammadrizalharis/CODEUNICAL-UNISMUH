/**
 * Bagian awal yang ditempel di atas kode mahasiswa di dalam Web Worker. Worker itu tidak pernah menerima hasil
 * yang diharapkan, hanya masukannya. Jadi kode yang sengaja merusak bagian ini paling jauh hanya bisa mengirim
 * jawaban yang salah.
 *
 * Naskah fungsi ini ditempel apa adanya, jadi hanya boleh memakai argumennya dan hal bawaan Worker.
 *
 * @param {(value: unknown, max: number) => string} writeValue
 * @param {number} maxText
 */
export function prepareWorker(writeValue, maxText) {
  const send = self.postMessage.bind(self)
  /** @type {string[]} */
  const logs = []
  let room = maxText

  /** @param {unknown[]} items */
  function log(...items) {
    if (room <= 0) return
    let line
    try {
      line = items.map((item) => (typeof item === 'string' ? item : writeValue(item, maxText))).join(' ')
    } catch (error) {
      line = `[${/** @type {Error} */ (error).message}]`
    }
    logs.push(line.slice(0, room))
    room -= line.length + 1
  }
  Object.assign(self.console, { log, info: log, warn: log, error: log, debug: log })

  /** @param {unknown} error */
  function describe(error) {
    if (!(error instanceof Error)) return { error: `Kode melempar ${String(error).slice(0, 200)}`, line: 0 }
    const line = /blob:[^\s)]*?:(\d+):\d+/.exec(error.stack ?? '')
    return { error: `${error.name}: ${error.message}`.slice(0, 500), line: Number(line?.[1] ?? 0) }
  }

  /**
   * Panggil fungsi mahasiswa. Fungsi yang mengembalikan Promise ditunggu.
   *
   * @param {unknown} answer
   * @param {string} name
   * @param {unknown[]} args
   */
  return async function run(answer, name, args) {
    try {
      if (typeof answer !== 'function') throw new TypeError(`Fungsi ${name} belum ada.`)
      send({ value: writeValue(await answer(...args), maxText), logs })
    } catch (error) {
      send({ ...describe(error), logs })
    }
  }
}
