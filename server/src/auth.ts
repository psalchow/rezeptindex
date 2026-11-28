import argon2 from 'argon2'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import type Database from 'better-sqlite3'
import { z } from 'zod'
import { createSession, deleteSession, findUser, getSessionUser } from './repo.js'

declare module 'fastify' {
  interface FastifyRequest {
    user?: { id: number; username: string }
  }
  interface FastifyInstance {
    db: Database.Database
  }
}

const GLOBAL_LOGIN_MAX_PER_MIN = 20
export const COOKIE_NAME = 'sid'
const COOKIE_MAX_AGE_S = 90 * 24 * 60 * 60

export const hashPassword = (pw: string): Promise<string> => argon2.hash(pw, { type: argon2.argon2id })

export async function verifyPassword(hash: string, pw: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, pw)
  } catch {
    return false
  }
}

// Verified against when the user does not exist, to keep timing similar.
const dummyHash = hashPassword('dummy-password-for-timing')

// preHandler; reads the DB decorated on the app by buildApp (app.db).
export async function requireSession(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const token = request.cookies[COOKIE_NAME]
  const user = token ? getSessionUser(request.server.db, token) : undefined
  if (!user) return reply.code(401).send({ error: 'unauthorized' })
  request.user = user
}

const loginBody = z.object({ username: z.string().min(1).max(100), password: z.string().min(1).max(1000) })

export async function authRoutes(
  app: FastifyInstance,
  opts: { db: Database.Database; cookieSecure: boolean },
): Promise<void> {
  const { db, cookieSecure } = opts
  // Global cap across all IPs (fixed 1-minute window), on top of per-IP 5/min.
  let windowStart = 0
  let count = 0
  const globalLoginCap = async (_req: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const now = Date.now()
    if (now - windowStart >= 60_000) { windowStart = now; count = 0 }
    if (++count > GLOBAL_LOGIN_MAX_PER_MIN) {
      return reply.code(429).header('Retry-After', '60').send({ error: 'too_many_requests' })
    }
  }

  app.post(
    '/api/auth/login',
    { config: { rateLimit: { max: 5, timeWindow: '1 minute' } }, preHandler: globalLoginCap },
    async (request, reply) => {
      const parsed = loginBody.safeParse(request.body)
      if (!parsed.success) return reply.code(400).send({ error: 'bad_request' })
      const { username, password } = parsed.data
      const user = findUser(db, username)
      const ok = user
        ? await verifyPassword(user.password_hash, password)
        : (await verifyPassword(await dummyHash, password), false)
      if (!user || !ok) return reply.code(401).send({ error: 'invalid_credentials' })
      const token = createSession(db, user.id)
      reply.setCookie(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
        maxAge: COOKIE_MAX_AGE_S,
        secure: cookieSecure,
      })
      return { username: user.username }
    },
  )

  app.post('/api/auth/logout', async (request, reply) => {
    const token = request.cookies[COOKIE_NAME]
    if (token) deleteSession(db, token)
    reply.clearCookie(COOKIE_NAME, { path: '/', httpOnly: true, sameSite: 'strict', secure: cookieSecure })
    return reply.code(204).send()
  })

  app.get('/api/auth/me', { preHandler: requireSession }, async (request) => ({
    username: request.user!.username,
  }))
}
