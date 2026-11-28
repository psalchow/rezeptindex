import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import type Database from 'better-sqlite3'
import { openDb } from '../src/db.js'
import { loadConfig } from '../src/config.js'
import { RecipeStore } from '../src/recipes.js'
import { buildApp } from '../src/app.js'
import { hashPassword } from '../src/auth.js'
import { deleteSessionsForUser, upsertUser } from '../src/repo.js'

let app: FastifyInstance
let db: Database.Database
let userId: number

beforeEach(async () => {
  db = openDb(':memory:')
  userId = upsertUser(db, 'anna', await hashPassword('secret-pw-1'))
  app = await buildApp({ config: loadConfig({}), db, store: new RecipeStore([]) })
})
afterEach(async () => { await app.close() })

const login = (password = 'secret-pw-1', username = 'anna') =>
  app.inject({ method: 'POST', url: '/api/auth/login', payload: { username, password } })

async function sidCookie(): Promise<string> {
  const res = await login()
  const c = res.cookies.find((x) => x.name === 'sid')!
  return `sid=${c.value}`
}

describe('auth', () => {
  it('login ok sets hardened cookie', async () => {
    const res = await login()
    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ username: 'anna' })
    const raw = String(res.headers['set-cookie'])
    expect(raw).toContain('sid=')
    expect(raw).toContain('HttpOnly')
    expect(raw).toContain('SameSite=Strict')
    expect(raw).toContain('Max-Age=7776000')
    expect(raw).toContain('Path=/')
  })

  it('wrong password and unknown user -> 401', async () => {
    const a = await login('wrong-password')
    expect(a.statusCode).toBe(401)
    expect(a.json()).toEqual({ error: 'invalid_credentials' })
    expect((await login('whatever-1', 'nobody')).statusCode).toBe(401)
  })

  it('invalid body -> 400', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 'x' } })
    expect(res.statusCode).toBe(400)
  })

  it('me requires session', async () => {
    const none = await app.inject({ method: 'GET', url: '/api/auth/me' })
    expect(none.statusCode).toBe(401)
    expect(none.json()).toEqual({ error: 'unauthorized' })
    const ok = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie: await sidCookie() } })
    expect(ok.statusCode).toBe(200)
    expect(ok.json()).toEqual({ username: 'anna' })
  })

  it('logout invalidates session', async () => {
    const cookie = await sidCookie()
    const out = await app.inject({ method: 'POST', url: '/api/auth/logout', headers: { cookie } })
    expect(out.statusCode).toBe(204)
    expect(String(out.headers['set-cookie'])).toMatch(/sid=;/)
    const me = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie } })
    expect(me.statusCode).toBe(401)
  })

  it('password reset (deleteSessionsForUser) invalidates session', async () => {
    const cookie = await sidCookie()
    deleteSessionsForUser(db, userId)
    const me = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie } })
    expect(me.statusCode).toBe(401)
  })

  it('6th login attempt within a minute -> 429', async () => {
    const codes: number[] = []
    for (let i = 0; i < 6; i++) codes.push((await login('wrong-password')).statusCode)
    expect(codes).toEqual([401, 401, 401, 401, 401, 429])
  })

  it('spoofed leftmost X-Forwarded-For does not bypass rate limit', async () => {
    const codes: number[] = []
    for (let i = 0; i < 6; i++) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        headers: { 'x-forwarded-for': `1.2.3.${i}, 203.0.113.9` },
        payload: { username: 'anna', password: 'wrong-password' },
      })
      codes.push(res.statusCode)
    }
    expect(codes).toEqual([401, 401, 401, 401, 401, 429])
  })
})
