import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { openDb } from '../src/db.js'
import { loadConfig } from '../src/config.js'
import { RecipeStore } from '../src/recipes.js'
import { buildApp } from '../src/app.js'
import { hashPassword } from '../src/auth.js'
import { upsertUser } from '../src/repo.js'
import type { Recipe } from '../src/types.js'

const mk = (id: string, name: string): Recipe => ({
  id, name, page: 1, continent: 'Europa', land: 'Italien', portions: '4',
  ingredients: ['Nudeln'], times: [], image: `${id}.jpg`, index: name.toLowerCase(),
})

let app: FastifyInstance
let cookie: string
const auth = () => ({ cookie })

beforeEach(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'rzp-'))
  const dataDir = join(dir, 'data')
  const webDist = join(dir, 'web')
  mkdirSync(join(dataDir, 'images', 'thumb'), { recursive: true })
  mkdirSync(join(dataDir, 'images', 'full'), { recursive: true })
  mkdirSync(webDist)
  writeFileSync(join(dataDir, 'images', 'thumb', '000001.jpg'), 'JPEGDATA')
  writeFileSync(join(dir, 'secret.jpg'), 'SECRET')
  writeFileSync(join(webDist, 'index.html'), '<html>spa</html>')
  const db = openDb(':memory:')
  upsertUser(db, 'anna', await hashPassword('secret-pw-1'))
  const store = new RecipeStore([mk('000001', 'Pasta'), mk('000002', 'Pizza'), mk('000003', 'Suppe')])
  app = await buildApp({ config: { ...loadConfig({}), dataDir, webDist }, db, store })
  const res = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 'anna', password: 'secret-pw-1' } })
  cookie = `sid=${res.cookies.find((c) => c.name === 'sid')!.value}`
})
afterEach(async () => { await app.close() })

describe('auth required', () => {
  it.each([
    ['GET', '/api/recipes'],
    ['GET', '/api/recipes/000001'],
    ['PUT', '/api/recipes/000001/bookmark'],
    ['DELETE', '/api/recipes/000001/bookmark'],
    ['POST', '/api/recipes/000001/cooked'],
    ['PUT', '/api/cooked/1'],
    ['DELETE', '/api/cooked/1'],
    ['GET', '/api/images/thumb/000001.jpg'],
  ])('%s %s -> 401', async (method, url) => {
    const res = await app.inject({ method: method as 'GET', url })
    expect(res.statusCode).toBe(401)
  })
  it('healthz and static need no auth', async () => {
    const h = await app.inject({ url: '/healthz' })
    expect(h.statusCode).toBe(200)
    expect(h.body).toBe('ok')
    expect((await app.inject({ url: '/' })).body).toContain('spa')
  })
})

describe('recipes', () => {
  it('pages', async () => {
    const a = (await app.inject({ url: '/api/recipes?limit=2', headers: auth() })).json()
    expect(a.total).toBe(3)
    expect(a.items).toHaveLength(2)
    const b = (await app.inject({ url: '/api/recipes?limit=2&offset=2', headers: auth() })).json()
    expect(b.items).toHaveLength(1)
    expect(b.items[0]).toMatchObject({ id: '000003', bookmarked: false, cookedCount: 0 })
  })
  it('search and invalid paging', async () => {
    const r = (await app.inject({ url: '/api/recipes?q=pizza', headers: auth() })).json()
    expect(r.items.map((i: { id: string }) => i.id)).toEqual(['000002'])
    for (const q of ['limit=0', 'limit=101', 'offset=-1', 'limit=abc']) {
      expect((await app.inject({ url: `/api/recipes?${q}`, headers: auth() })).statusCode).toBe(400)
    }
  })
  it('detail and 404', async () => {
    const d = (await app.inject({ url: '/api/recipes/000001', headers: auth() })).json()
    expect(d).toMatchObject({ id: '000001', bookmarked: false, cooked: [] })
    expect(d.index).toBeUndefined()
    const n = await app.inject({ url: '/api/recipes/nope', headers: auth() })
    expect(n.statusCode).toBe(404)
  })
  it('bookmark set, filter, unset, 404', async () => {
    const put = await app.inject({ method: 'PUT', url: '/api/recipes/000002/bookmark', headers: auth() })
    expect(put.statusCode).toBe(204)
    const all = (await app.inject({ url: '/api/recipes', headers: auth() })).json()
    expect(all.items.find((i: { id: string }) => i.id === '000002').bookmarked).toBe(true)
    for (const v of ['true', '1']) {
      const f = (await app.inject({ url: `/api/recipes?bookmarked=${v}`, headers: auth() })).json()
      expect(f.items.map((i: { id: string }) => i.id)).toEqual(['000002'])
    }
    expect((await app.inject({ method: 'DELETE', url: '/api/recipes/000002/bookmark', headers: auth() })).statusCode).toBe(204)
    expect((await app.inject({ url: '/api/recipes?bookmarked=true', headers: auth() })).json().total).toBe(0)
    expect((await app.inject({ method: 'PUT', url: '/api/recipes/nope/bookmark', headers: auth() })).statusCode).toBe(404)
    expect((await app.inject({ method: 'DELETE', url: '/api/recipes/nope/bookmark', headers: auth() })).statusCode).toBe(404)
  })
})

describe('cooked', () => {
  const post = (payload: unknown, id = '000001') =>
    app.inject({ method: 'POST', url: `/api/recipes/${id}/cooked`, headers: auth(), payload: payload as object })

  it('create, update, delete', async () => {
    const c = await post({ cookedOn: '2026-02-28', note: 'gut' })
    expect(c.statusCode).toBe(201)
    const entry = c.json()
    expect(entry).toMatchObject({ cookedOn: '2026-02-28', note: 'gut' })
    const list = (await app.inject({ url: '/api/recipes', headers: auth() })).json()
    expect(list.items[0].cookedCount).toBe(1)
    expect((await app.inject({ url: '/api/recipes/000001', headers: auth() })).json().cooked).toEqual([entry])
    const u = await app.inject({ method: 'PUT', url: `/api/cooked/${entry.id}`, headers: auth(), payload: { cookedOn: '2026-03-01' } })
    expect(u.statusCode).toBe(200)
    expect(u.json()).toEqual({ id: entry.id, cookedOn: '2026-03-01', note: '' })
    expect((await app.inject({ method: 'DELETE', url: `/api/cooked/${entry.id}`, headers: auth() })).statusCode).toBe(204)
    expect((await app.inject({ method: 'DELETE', url: `/api/cooked/${entry.id}`, headers: auth() })).statusCode).toBe(404)
  })
  it('invalid input -> 400', async () => {
    for (const cookedOn of ['2026-13-40', '', '2026-02-30', '26-01-01']) {
      expect((await post({ cookedOn })).statusCode).toBe(400)
    }
    expect((await post({ cookedOn: '2026-01-01', note: 'x'.repeat(2001) })).statusCode).toBe(400)
    const u = await app.inject({ method: 'PUT', url: '/api/cooked/1', headers: auth(), payload: { cookedOn: '2026-13-40' } })
    expect(u.statusCode).toBe(400)
  })
  it('unknown ids -> 404', async () => {
    expect((await post({ cookedOn: '2026-01-01' }, 'nope')).statusCode).toBe(404)
    const u = await app.inject({ method: 'PUT', url: '/api/cooked/999', headers: auth(), payload: { cookedOn: '2026-01-01' } })
    expect(u.statusCode).toBe(404)
    const bad = await app.inject({ method: 'PUT', url: '/api/cooked/abc', headers: auth(), payload: { cookedOn: '2026-01-01' } })
    expect(bad.statusCode).toBe(400)
  })
})

describe('images', () => {
  it('serves valid jpeg with cache header', async () => {
    const res = await app.inject({ url: '/api/images/thumb/000001.jpg', headers: auth() })
    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toBe('image/jpeg')
    expect(res.headers['cache-control']).toBe('private, max-age=31536000, immutable')
    expect(res.body).toBe('JPEGDATA')
  })
  it.each([
    '/api/images/thumb/..%2F..%2Fsecret.jpg',
    '/api/images/thumb/..%2F..%2Fetc%2Fpasswd',
    '/api/images/thumb/x.png',
    '/api/images/huge/000001.jpg',
    '/api/images/full/000001.jpg',
    '/api/images/thumb/000009.jpg',
  ])('rejects %s', async (url) => {
    const res = await app.inject({ url, headers: auth() })
    expect([400, 404]).toContain(res.statusCode)
    expect(res.body).not.toContain('SECRET')
  })
})

describe('not found', () => {
  it('/api/* -> json 404, even unauthenticated', async () => {
    const res = await app.inject({ url: '/api/unknown', headers: auth() })
    expect(res.statusCode).toBe(404)
    expect(res.json()).toEqual({ error: 'not_found' })
  })
  it('SPA fallback', async () => {
    const res = await app.inject({ url: '/rezept/abc' })
    expect(res.statusCode).toBe(200)
    expect(res.body).toContain('spa')
    expect(res.headers['content-type']).toContain('text/html')
  })
  it('non-GET unknown -> 404 json', async () => {
    expect((await app.inject({ method: 'POST', url: '/foo' })).statusCode).toBe(404)
  })
})

describe('without webDist', () => {
  it('404 for non-api', async () => {
    const db = openDb(':memory:')
    const a = await buildApp({ config: { ...loadConfig({}), webDist: '/nonexistent-xyz' }, db, store: new RecipeStore([]) })
    expect((await a.inject({ url: '/rezept/abc' })).statusCode).toBe(404)
    expect((await a.inject({ url: '/healthz' })).statusCode).toBe(200)
    await a.close()
  })
})
