// @ts-check
/** Draf jawaban yang belum sampai ke server, disimpan di peramban ini. */

const PREFIX = 'draf:'

/**
 * @param {number} attemptId
 * @param {number} problemId
 * @returns {import('./autosave.js').Drafts}
 */
export function draftsFor(attemptId, problemId) {
  const key = `${PREFIX}${attemptId}:${problemId}`
  return {
    read: () => JSON.parse(localStorage.getItem(key) ?? 'null'),
    write: (draft) => localStorage.setItem(key, JSON.stringify(draft)),
    clear: () => localStorage.removeItem(key),
  }
}

/** Dipanggil saat keluar, supaya jawaban tidak tertinggal di komputer bersama. */
export function forgetDrafts() {
  for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key)
}
