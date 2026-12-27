/** Deskripsi soal: paragraf, dan `kode` di antara tanda petik miring. Tidak ada HTML yang diterima. */
export function Description({ text }: { text: string }) {
  return (
    <div className="grid gap-3 leading-relaxed break-words">
      {text.split(/\n{2,}/).map((paragraph, i) => (
        <p key={i} className="whitespace-pre-line">
          {paragraph.split('`').map((part, j) => (j % 2 ? <code key={j} className="rounded-sm bg-raised px-1 py-0.5 font-mono text-[0.9em]">{part}</code> : part))}
        </p>
      ))}
    </div>
  )
}
