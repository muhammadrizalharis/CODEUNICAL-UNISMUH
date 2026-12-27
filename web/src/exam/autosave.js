// @ts-check
/**
 * Menyimpan satu jawaban secara otomatis. Tiap ketikan langsung ditulis ke draf di peramban, lalu dikirim ke
 * server setelah jeda sebentar. Bila koneksinya putus, pengiriman diulang sampai berhasil. Setelah dibuat,
 * panggil flush() sekali supaya draf yang tertinggal ikut terkirim.
 *
 * @typedef {'saved' | 'waiting' | 'retrying' | 'conflict' | 'closed'} Status
 *   saved: sama dengan server; waiting: menunggu dikirim; retrying: gagal dan akan diulang;
 *   conflict: tab lain sudah menyimpan versi yang lebih baru; closed: server tidak menerima jawaban lagi
 * @typedef {{ code: string, version: number }} Draft
 * @typedef {{ read: () => Draft | null, write: (draft: Draft) => void, clear: () => void }} Drafts
 * @typedef {{ status?: number, message: string }} Failure
 */

const PAUSE = 1500
/** Orang yang mengetik tanpa henti tetap disimpan sesering ini. */
const LONGEST = 5000
const RETRY = 3000

export class AutoSave {
  /** @type {Status} */
  status = 'saved'
  message = ''
  #sending = false
  #firstEdit = 0
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  #timer

  /**
   * @param {object} options
   * @param {Draft} options.saved jawaban yang ada di server
   * @param {(draft: Draft) => Promise<{ version: number }>} options.send
   * @param {Drafts} options.drafts
   * @param {() => void} options.onChange dipanggil saat status atau isinya berubah tanpa diketik
   */
  constructor({ saved, send, drafts, onChange }) {
    this.code = saved.code
    this.version = saved.version
    this.send = send
    this.drafts = drafts
    this.onChange = onChange
    const draft = drafts.read()
    if (!draft || draft.code === saved.code) drafts.clear()
    else {
      this.code = draft.code
      // Draf yang dibuat dari versi lama berarti ada tab atau perangkat lain yang menyimpan setelah itu.
      this.status = draft.version === saved.version ? 'waiting' : 'conflict'
    }
  }

  /** @param {string} code */
  edit(code) {
    this.code = code
    if (this.status === 'closed') return
    this.drafts.write({ code, version: this.version })
    if (this.status === 'conflict') return
    if (this.status !== 'waiting') this.#firstEdit = Date.now()
    this.#schedule(Math.min(PAUSE, Math.max(0, this.#firstEdit + LONGEST - Date.now())))
  }

  /** @param {number} delay */
  #schedule(delay) {
    clearTimeout(this.#timer)
    this.#set('waiting')
    this.#timer = setTimeout(() => void this.flush(), delay)
  }

  /** @param {Status} status @param {string} message */
  #set(status, message = '') {
    const changed = this.status !== status || this.message !== message
    this.status = status
    this.message = message
    if (changed) this.onChange()
  }

  /** Kirim sekarang juga. Hasilnya true bila isi editor sudah sama dengan server. @returns {Promise<boolean>} */
  async flush() {
    clearTimeout(this.#timer)
    if (this.status === 'saved') return true
    if (this.#sending || this.status === 'conflict' || this.status === 'closed') return false
    this.#sending = true
    const { code } = this
    try {
      const { version } = await this.send({ code, version: this.version })
      this.version = version
    } catch (error) {
      const { status, message } = /** @type {Failure} */ (error)
      this.#sending = false
      if (status === 409) this.#set('conflict', message)
      else if (status === 403) {
        this.drafts.clear()
        this.#set('closed', message)
      } else {
        this.#set('retrying', message)
        this.#timer = setTimeout(() => void this.flush(), RETRY)
      }
      return false
    }
    this.#sending = false
    if (this.code === code) {
      this.drafts.clear()
      this.#set('saved')
      return true
    }
    // Ada ketikan baru selama pengiriman tadi.
    this.drafts.write({ code: this.code, version: this.version })
    return this.flush()
  }

  /**
   * Selesaikan bentrok: pakai isi dari server, atau timpa dengan isi editor ini.
   *
   * @param {Draft} server jawaban terbaru di server
   * @param {boolean} keepMine
   */
  resolve(server, keepMine) {
    this.version = server.version
    if (keepMine) {
      this.drafts.write({ code: this.code, version: this.version })
      this.#schedule(0)
      return
    }
    this.code = server.code
    this.drafts.clear()
    this.#set('saved')
  }

  /** Hentikan pengiriman terjadwal saat halamannya ditutup. Drafnya tetap ada untuk dibuka lagi. */
  stop() {
    clearTimeout(this.#timer)
  }
}
