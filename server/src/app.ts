import fastifyCookie from '@fastify/cookie'
import fastifyRateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyInstance } from 'fastify'
import type Database from 'better-sqlite3'
import { authRoutes } from './auth.js'
import type { Config } from './config.js'
import type { RecipeStore } from './recipes.js'

export interface AppOptions {
  config: Config
  db: Database.Database
  store: RecipeStore
  logger?: boolean
}

export async function buildApp(opts: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: opts.logger ?? false,
    // Hop count is supported at runtime; Fastify's typings omit number.
    trustProxy: opts.config.trustProxy as unknown as boolean,
  })
  await app.register(fastifyCookie)
  await app.register(fastifyRateLimit, { global: false })
  app.decorate('db', opts.db)
  await app.register(authRoutes, { db: opts.db, cookieSecure: opts.config.cookieSecure })
  // Task 4: recipe/image routes (use requireSession) and static serving.
  return app
}
