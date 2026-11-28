import fastifyCookie from '@fastify/cookie'
import fastifyRateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import Fastify, { type FastifyInstance } from 'fastify'
import type Database from 'better-sqlite3'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { authRoutes } from './auth.js'
import type { Config } from './config.js'
import type { RecipeStore } from './recipes.js'
import { apiRoutes } from './routes.js'

export interface AppOptions {
  config: Config
  db: Database.Database
  store: RecipeStore
  logger?: boolean
}

export async function buildApp(opts: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: opts.logger ?? false,
    // Fastify >=5.12 fails closed for a numeric trustProxy, so trust the first N hops explicitly.
    trustProxy: (_addr: string, hop: number) => hop < opts.config.trustProxy,
  })
  app.addHook('onSend', async (_req, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff')
    reply.header('X-Frame-Options', 'DENY')
    reply.header('Referrer-Policy', 'same-origin')
    reply.header('Content-Security-Policy', "frame-ancestors 'none'")
  })
  await app.register(fastifyCookie)
  await app.register(fastifyRateLimit, { global: false })
  app.decorate('db', opts.db)
  await app.register(authRoutes, { db: opts.db, cookieSecure: opts.config.cookieSecure })
  await app.register(apiRoutes, { config: opts.config, store: opts.store })
  app.get('/healthz', async (_req, reply) => reply.type('text/plain').send('ok'))

  const hasWeb = existsSync(join(opts.config.webDist, 'index.html'))
  if (hasWeb) await app.register(fastifyStatic, { root: opts.config.webDist, wildcard: false })
  app.setNotFoundHandler((request, reply) => {
    if (request.method === 'GET' && hasWeb && !request.url.startsWith('/api/')) {
      return reply.sendFile('index.html')
    }
    return reply.code(404).send({ error: 'not_found' })
  })
  return app
}
