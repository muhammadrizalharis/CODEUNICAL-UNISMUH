import {
  useEffect, useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react'

const FIELD = 'w-full min-w-0 rounded-sm border border-line bg-ink px-3 py-2 text-base text-text placeholder:text-muted disabled:opacity-60 sm:text-sm'
const LABEL = 'grid min-w-0 content-start gap-1 text-sm text-muted'

/** Panel dengan bilah judul, seperti jendela editor. */
export function Card({ title, action, children }: { title?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-sm border border-line bg-panel">
      {title && (
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-raised/50 px-4 py-1.5">
          <h2 className="min-w-0 font-mono text-sm font-semibold break-words"><span aria-hidden="true" className="text-muted">// </span>{title}</h2>
          {action && <div className="flex flex-wrap gap-2">{action}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

const VARIANTS = {
  primary: 'bg-brand font-semibold text-on-brand hover:brightness-110',
  quiet: 'border border-line bg-panel hover:bg-raised',
  danger: 'border border-danger text-danger hover:bg-raised',
  plain: 'text-muted hover:bg-raised hover:text-text',
}

interface Look {
  variant?: keyof typeof VARIANTS
}

const button = ({ variant = 'primary' }: Look, className: string) =>
  `inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-sm px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`

export function Button({ variant, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & Look) {
  return <button type="button" className={button({ variant }, className)} {...props} />
}

export function LinkButton({ variant, className = '', ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & Look) {
  return <a className={button({ variant }, className)} {...props} />
}

export function Input({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className={LABEL}>{label}<input className={FIELD} {...props} /></label>
}

export function TextArea({ label, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return <label className={LABEL}>{label}<textarea className={`${FIELD} resize-y`} {...props} /></label>
}

export function Select({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className={LABEL}>{label}<select className={FIELD} {...props}>{children}</select></label>
}

export function Checkbox({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 shrink-0 accent-brand" {...props} />
      {label}
    </label>
  )
}

const TONES = {
  error: 'border-danger text-danger',
  success: 'border-good text-good',
  info: 'border-accent text-text',
  warning: 'border-warn text-warn',
}

export function Notice({ tone = 'error', children }: { tone?: keyof typeof TONES; children?: ReactNode }) {
  if (!children) return null
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`border-l-4 bg-panel px-3 py-2 text-sm ${TONES[tone]}`}>{children}</div>
}

const BADGES = {
  plain: 'border-line text-muted',
  good: 'border-good text-good',
  warn: 'border-warn text-warn',
  accent: 'border-accent text-accent',
}

export function Badge({ tone = 'plain', children }: { tone?: keyof typeof BADGES; children: ReactNode }) {
  return <span className={`inline-block rounded-sm border px-1.5 py-0.5 font-mono text-xs whitespace-nowrap ${BADGES[tone]}`}>{children}</span>
}

export function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <progress
      aria-label={label}
      className="h-2 w-full overflow-hidden rounded-sm [&::-moz-progress-bar]:bg-good [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:bg-good"
      max={Math.max(max, 1)}
      value={value}
    />
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-4 text-center text-sm text-muted">{children}</p>
}

/** Jendela di atas halaman. Fokus dan tombol Esc diurus peramban lewat elemen dialog. */
export function Modal({ title, onClose, className = '', children }: {
  title: string
  onClose: () => void
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current.close()}
      className={`max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-sm border border-line bg-panel p-0 text-text ${className || 'm-auto'}`}
    >
      {children}
    </dialog>
  )
}

/** Minta kepastian sebelum tindakan yang tidak bisa dibatalkan. */
export function Confirm({ title, action, busy, error, onConfirm, onClose, children }: {
  title: string
  action: string
  busy?: boolean
  error?: string
  onConfirm: () => void
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="grid gap-4 p-5">
        <h2 className="font-mono text-lg font-semibold">{title}</h2>
        <div className="text-sm text-muted">{children}</div>
        <Notice>{error}</Notice>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>Batal</Button>
          <Button variant="danger" disabled={busy} onClick={onConfirm}>{action}</Button>
        </div>
      </div>
    </Modal>
  )
}
