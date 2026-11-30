import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type Database from 'better-sqlite3'
import { openDb } from '../src/db.js'
import { loadConfig } from '../src/config.js'
import {
  addCooked, cookedCounts, createSession, deleteCooked, deleteSession, deleteSessionsForUser,
  findUser, getSessionUser, listBookmarks, listCooked, setBookmark, updateCooked, upsertUser,
} from '../src/repo.js'

let db: Database.Database
beforeEach(() => { db = openDb(':memory:') })

describe('openDb', () => {
  it('legt Verzeichnis an und aktiviert WAL + foreign_keys', () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'rz-')), 'sub', 'dir')
    const d = openDb(join(dir, 'x.db'))
    expect(existsSync(dir)).toBe(true)
    expect(d.pragma('journal_mode', { simple: true })).toBe('wal')
    expect(d.pragma('foreign_keys', { simple: true })).toBe(1)
    d.close()
  })
})

describe('loadConfig TRUST_PROXY', () => {
  it('overrides and falls back to 1 when invalid', () => {
    expect(loadConfig({ TRUST_PROXY: '2' }).trustProxy).toBe(2)
    expect(loadConfig({ TRUST_PROXY: '0' }).trustProxy).toBe(0)
    for (const bad of ['', 'abc', '-1', '1.5']) expect(loadConfig({ TRUST_PROXY: bad }).trustProxy).toBe(1)
  })
})

describe('loadConfig', () => {
  it('Defaults', () => {
    const c = loadConfig({})
    expect(c.port).toBe(3000)
    expect(c.cookieSecure).toBe(true)
    expect(c.trustProxy).toBe(1)
    expect(c.dataDir.endsWith('server/data')).toBe(true)
  })
  it('Default-DB-Pfad ist absolut (Repo-Root data/), unabhängig vom cwd', () => {
    const c = loadConfig({})
    expect(isAbsolute(c.dbPath)).toBe(true)
    expect(c.dbPath).toBe(resolve(dirname(fileURLToPath(import.meta.url)), '../../data/rezeptindex.db'))
  })
  it('Env überschreibt', () => {
    const c = loadConfig({ PORT: '8080', DB_PATH: '/x/db', DATA_DIR: '/d', WEB_DIST: '/w', COOKIE_SECURE: 'false' })
    expect(c).toEqual({ port: 8080, dbPath: '/x/db', dataDir: '/d', webDist: '/w', cookieSecure: false, trustProxy: 1 })
  })
})

describe('bookmarks', () => {
  it('an/aus idempotent', () => {
    setBookmark(db, 'a', true)
    setBookmark(db, 'a', true)
    setBookmark(db, 'b', true)
    expect(listBookmarks(db)).toEqual(new Set(['a', 'b']))
    setBookmark(db, 'a', false)
    setBookmark(db, 'a', false)
    expect(listBookmarks(db)).toEqual(new Set(['b']))
  })
})

describe('cooked', () => {
  it('add/list/update/delete/counts', () => {
    const e1 = addCooked(db, 'r1', '2026-01-10', 'lecker')
    const e2 = addCooked(db, 'r1', '2026-03-01', '')
    const e3 = addCooked(db, 'r1', '2026-03-01', 'nochmal')
    addCooked(db, 'r2', '2026-02-02', '')
    expect(e1).toEqual({ id: e1.id, cookedOn: '2026-01-10', note: 'lecker' })
    expect(listCooked(db, 'r1').map((e) => e.id)).toEqual([e3.id, e2.id, e1.id])
    expect(cookedCounts(db)).toEqual(new Map([['r1', 3], ['r2', 1]]))

    expect(updateCooked(db, e1.id, '2026-04-04', 'neu')).toEqual({ id: e1.id, cookedOn: '2026-04-04', note: 'neu' })
    expect(updateCooked(db, 9999, '2026-04-04', '')).toBeUndefined()
    expect(listCooked(db, 'r1')[0].id).toBe(e1.id)

    expect(deleteCooked(db, e1.id)).toBe(true)
    expect(deleteCooked(db, e1.id)).toBe(false)
    expect(listCooked(db, 'r1')).toHaveLength(2)
  })

  it('note null in DB wird zu leerem String', () => {
    db.prepare("INSERT INTO cooked(recipe_id, cooked_on, note, created_at) VALUES ('r', '2026-01-01', NULL, 'x')").run()
    expect(listCooked(db, 'r')[0].note).toBe('')
  })
})

describe('users & sessions', () => {
  it('upsertUser legt an und ersetzt Hash, gleiche id', () => {
    const id = upsertUser(db, 'anna', 'h1')
    expect(upsertUser(db, 'anna', 'h2')).toBe(id)
    expect(findUser(db, 'anna')).toEqual({ id, username: 'anna', password_hash: 'h2' })
    expect(findUser(db, 'nobody')).toBeUndefined()
  })

  it('Session gültig, Token 32 Byte base64url', () => {
    const id = upsertUser(db, 'anna', 'h')
    const t = createSession(db, id)
    expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(getSessionUser(db, t)).toEqual({ id, username: 'anna' })
    expect(getSessionUser(db, 'unknown')).toBeUndefined()
  })

  it('abgelaufene Session → undefined und gelöscht', () => {
    const id = upsertUser(db, 'anna', 'h')
    const t = createSession(db, id, -1)
    expect(getSessionUser(db, t)).toBeUndefined()
    expect(db.prepare('SELECT COUNT(*) c FROM session').get()).toEqual({ c: 0 })
  })

  it('deleteSession / deleteSessionsForUser', () => {
    const a = upsertUser(db, 'a', 'h')
    const b = upsertUser(db, 'b', 'h')
    const t1 = createSession(db, a)
    const t2 = createSession(db, a)
    const t3 = createSession(db, b)
    deleteSession(db, t1)
    expect(getSessionUser(db, t1)).toBeUndefined()
    deleteSessionsForUser(db, a)
    expect(getSessionUser(db, t2)).toBeUndefined()
    expect(getSessionUser(db, t3)?.username).toBe('b')
  })
})
