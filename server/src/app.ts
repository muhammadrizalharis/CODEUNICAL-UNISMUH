/** Merakit aplikasi dari bagian dasar dan fitur-fiturnya. */
import { readFileSync } from 'node:fs'
import type { Server } from 'node:http'
import { Database } from './base/database.ts'
import { createApp, route, type Route } from './base/http.ts'
import { authRoutes } from './base/routes/auth.ts'
import { manageRoutes } from './base/routes/manage.ts'
import { Assets } from './base/static.ts'
import { courseRoutes } from './courses/routes.ts'
import { examRoutes } from './exams/routes.ts'
import { problemRoutes } from './problems/routes.ts'
import { sandboxPage } from './sandbox.js'
import type { Settings } from './settings.ts'
import { similarityRoutes } from './similarity/routes.ts'

const schema = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8')

export const openDatabase = (path: string) => new Database(path, schema('base/schema.sql'), schema('schema.sql'))

export interface App {
  server: Server
  db: Database
  routes: Route[]
  close(): void
}

export function build(settings: Settings): App {
  const db = openDatabase(settings.databasePath)
  const routes = [
    route({
      method: 'GET',
      path: '/api/health',
      access: 'public',
      summary: 'Tanda bahwa aplikasi berjalan.',
      handle: () => ({ ok: true }),
    }),
    ...authRoutes(db, settings),
    ...courseRoutes(db),
    ...problemRoutes(db),
    ...examRoutes(db),
    ...similarityRoutes(db),
    ...manageRoutes(db),
  ]
  const assets = new Assets(settings.assetsPath, { '/sandbox': sandboxPage() })
  const server = createApp({ settings, db, routes, assets })
  return {
    server,
    db,
    routes,
    close() {
      server.close(() => db.close())
      server.closeIdleConnections()
    },
  }
}
