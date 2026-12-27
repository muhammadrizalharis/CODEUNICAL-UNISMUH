import { useEffect, useState, type ReactNode } from 'react'
import { ROLES, type Role, type User } from '../../../shared/base.ts'
import { ROLE_NAMES } from './format.ts'
import { Icon } from './icons.tsx'
import { useTheme } from './theme.ts'
import { Button, Modal } from './ui.tsx'

export interface Page {
  route: string
  label: string
  /** Peran paling rendah yang melihat menu ini. */
  from?: Role
  /** Hanya untuk peran ini. */
  only?: Role
}

interface Props {
  brand: ReactNode
  pages: Page[]
  user: User
  route: string
  onLogout: () => void
  children: ReactNode
}

const visible = ({ from = 'student', only }: Page, role: Role) =>
  only ? only === role : ROLES.indexOf(role) >= ROLES.indexOf(from)

/** Kerangka halaman: bilah atas dengan tab seperti di editor kode, dan menu terpisah di layar sempit. */
export function Shell({ brand, pages, user, route, onLogout, children }: Props) {
  const [open, setOpen] = useState(false)
  const [light, toggleTheme] = useTheme()
  const key = location.hash
  useEffect(() => setOpen(false), [key])

  const links = (style: string) => pages.filter((page) => visible(page, user.role)).map((page) => (
    <a key={page.route} href={`#/${page.route}`} aria-current={route === page.route ? 'page' : undefined} className={style}>
      {page.label}
    </a>
  ))
  const account = (
    <div className="flex items-center gap-1 text-sm">
      <span className="min-w-0 flex-1 truncate px-2 text-right" title={user.username}>
        {user.name} <span className="text-muted">({ROLE_NAMES[user.role]})</span>
      </span>
      <Button variant="plain" aria-label={light ? 'Pakai tema gelap' : 'Pakai tema terang'} onClick={toggleTheme}>
        <Icon name={light ? 'moon' : 'sun'} />
      </Button>
      <Button variant="plain" onClick={onLogout}>Keluar</Button>
    </div>
  )

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="garis-warna sticky top-0 z-10 border-b-2 bg-panel">
        <div className="mx-auto flex max-w-[96rem] items-stretch gap-4 px-3 lg:px-5">
          <a href="#/" className="flex items-center gap-2 py-2.5 font-mono text-lg font-bold">{brand}</a>
          <nav aria-label="Menu utama" className="hidden items-stretch font-mono text-sm lg:flex">
            {links('flex items-center border-x border-b-2 border-transparent px-3.5 text-muted hover:text-text aria-[current]:border-x-line aria-[current]:border-b-good aria-[current]:bg-ink aria-[current]:text-text')}
          </nav>
          <div className="ml-auto hidden min-w-0 items-center lg:flex">{account}</div>
          <Button variant="quiet" className="my-2 ml-auto lg:hidden" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <Icon name="menu" />Menu
          </Button>
        </div>
      </header>
      {open && (
        <Modal title="Menu" onClose={() => setOpen(false)} className="mx-auto mt-3 mb-auto">
          <nav aria-label="Menu utama" className="grid grid-cols-2 gap-1 p-3 font-mono">
            {links('border-l-2 border-transparent px-3 py-2.5 text-muted hover:bg-raised aria-[current]:border-good aria-[current]:bg-raised aria-[current]:text-text')}
          </nav>
          <div className="border-t border-line p-2">{account}</div>
        </Modal>
      )}
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-3 lg:px-5">{children}</main>
    </div>
  )
}

/** Halaman biasa. `path` adalah letaknya, ditulis seperti alamat folder dan bisa diklik. */
export function PageBody({ title, path = [], action, children }: {
  title: string
  path?: [label: string, href: string][]
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="mx-auto grid max-w-5xl gap-4 py-6 [&>*]:min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-mono text-sm text-muted">
            <a href="#/" className="text-good hover:underline">~</a>
            {path.map(([label, href]) => <span key={href}>/<a href={href} className="hover:text-text hover:underline">{label}</a></span>)}/
          </p>
          <h1 className="kursor font-mono text-xl font-bold break-words sm:text-2xl">{title}</h1>
        </div>
        {action && <div className="flex flex-wrap gap-2">{action}</div>}
      </div>
      {children}
    </div>
  )
}
