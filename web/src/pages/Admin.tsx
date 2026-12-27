import type { User } from '../../../shared/base.ts'
import { Audit } from '../base/Audit.tsx'
import { PageBody } from '../base/Shell.tsx'
import { Card } from '../base/ui.tsx'
import { Users } from '../base/Users.tsx'

export function Admin({ me }: { me: User }) {
  return (
    <PageBody title="Admin">
      <Card title="Pengguna">
        <p className="text-sm text-muted">Yang mendaftar sendiri selalu menjadi mahasiswa. Ubah perannya di sini untuk menjadikannya pengajar.</p>
        <Users me={me} />
      </Card>
      <Card title="Catatan audit"><Audit /></Card>
    </PageBody>
  )
}
