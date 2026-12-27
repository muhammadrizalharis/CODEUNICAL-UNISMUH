import { useId, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react'
import { closeBracket, enter, tab, type Change } from './edit.js'

interface Props {
  label: string
  value: string
  onChange: (code: string) => void
  maxLength: number
  /** Menolak tempel dan jatuhkan. Ini pengingat untuk mengetik sendiri, bukan pengaman. */
  typedOnly?: boolean
  readOnly?: boolean
  rows?: number
}

/** Editor kecil di atas textarea: nomor baris, indentasi otomatis, dan tetap bisa ditinggalkan dengan papan ketik. */
export function Editor({ label, value, onChange, maxLength, typedOnly = false, readOnly = false, rows = 18 }: Props) {
  const help = useId()
  const gutter = useRef<HTMLPreElement>(null)
  // Setelah Esc, tombol Tab berpindah ke isian berikutnya, bukan menyisipkan spasi.
  const [leaving, setLeaving] = useState(false)
  const [refused, setRefused] = useState(false)

  function perform(area: HTMLTextAreaElement, { from, to, insert, start, end }: Change) {
    area.setSelectionRange(from, to)
    // Cara lama ini satu-satunya yang membuat Ctrl+Z tetap mengingat perubahannya.
    document.execCommand(insert ? 'insertText' : 'delete', false, insert)
    area.setSelectionRange(start, end)
  }

  function press(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey || readOnly) return
    const area = event.currentTarget
    const state = { text: area.value, start: area.selectionStart, end: area.selectionEnd }
    const change = event.key === 'Tab' && !leaving ? tab(state, event.shiftKey)
      : event.key === 'Enter' ? enter(state)
        : '}])'.includes(event.key) ? closeBracket(state, event.key)
          : null
    if (event.key === 'Escape') setLeaving(true)
    else if (event.key !== 'Shift') setLeaving(false)
    if (!change) return
    event.preventDefault()
    perform(area, change)
  }

  function refuse(event: SyntheticEvent) {
    if (!typedOnly) return
    event.preventDefault()
    setRefused(true)
  }

  return (
    <div className="grid min-w-0 gap-1">
      <div className="relative flex min-w-0 rounded-sm border border-line bg-ink focus-within:border-accent">
        <pre ref={gutter} aria-hidden="true" className="kode w-11 shrink-0 overflow-hidden border-r border-line py-2 pr-2 text-right text-muted select-none">
          {Array.from({ length: value.split('\n').length }, (_, i) => i + 1).join('\n')}{'\n\n'}
        </pre>
        <textarea
          aria-label={label}
          aria-describedby={help}
          className="kode min-w-0 flex-1 resize-y overflow-auto bg-transparent px-3 py-2 whitespace-pre text-text outline-none"
          wrap="off"
          rows={rows}
          maxLength={maxLength}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          readOnly={readOnly}
          value={value}
          onChange={(event) => { setRefused(false); onChange(event.target.value) }}
          onKeyDown={press}
          onPaste={refuse}
          onDrop={refuse}
          onScroll={(event) => { if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop }}
        />
      </div>
      <p id={help} className="text-xs text-muted">
        Tab menggeser baris. Untuk keluar dari editor, tekan Esc lalu Tab.{typedOnly && ' Tempel dimatikan selama ujian.'}
      </p>
      <p role="status" className="text-sm text-warn empty:hidden">
        {refused && 'Tempel dan seret-lepas dimatikan selama ujian. Ketik jawabannya sendiri.'}
      </p>
    </div>
  )
}
