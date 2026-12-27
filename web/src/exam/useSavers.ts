import { useEffect, useReducer, useState } from 'react'
import type { Attempt } from '../../../shared/api.ts'
import { api } from '../lib.ts'
import { AutoSave } from './autosave.js'
import { draftsFor } from './drafts.js'

/** Satu penyimpan otomatis untuk tiap soal. Komponen digambar ulang tiap kali statusnya berubah. */
export function useSavers(attempt: Attempt): { savers: Map<number, AutoSave>; redraw: () => void } {
  const [, redraw] = useReducer((count: number) => count + 1, 0)
  const [savers] = useState(() => new Map(attempt.problems.map(({ id, code, version }) => [
    id,
    new AutoSave({
      saved: { code, version },
      send: (draft) => api.saveAnswer(attempt.id, id, draft.code, draft.version),
      drafts: draftsFor(attempt.id, id),
      onChange: redraw,
    }),
  ])))

  useEffect(() => {
    const flushAll = () => savers.forEach((saver) => void saver.flush())
    const warn = (event: BeforeUnloadEvent) => {
      if ([...savers.values()].some(({ status }) => status !== 'saved' && status !== 'closed')) event.preventDefault()
    }
    flushAll()
    addEventListener('online', flushAll)
    addEventListener('beforeunload', warn)
    return () => {
      removeEventListener('online', flushAll)
      removeEventListener('beforeunload', warn)
      // Pindah halaman di dalam aplikasi: kirim yang tersisa. Bila gagal, drafnya masih ada.
      savers.forEach((saver) => void saver.flush().then(() => saver.stop()))
    }
  }, [savers])

  return { savers, redraw }
}
