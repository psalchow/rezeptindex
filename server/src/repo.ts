import { randomBytes } from 'node:crypto'
import type Database from 'better-sqlite3'
import type { CookedEntry } from './types.js'

type Db = Database.Database
const now = () => new Date().toISOString()

// bookmarks
export function listBookmarks(db: Db): Set<string> {
  const rows = db.prepare('SELECT recipe_id FROM bookmark').all() as { recipe_id: string }[]
  return new Set(rows.map((r) => r.recipe_id))
}

export function setBookmark(db: Db, recipeId: string, on: boolean): void {
  if (on) db.prepare('INSERT OR IGNORE INTO bookmark(recipe_id, created_at) VALUES (?, ?)').run(recipeId, now())
  else db.prepare('DELETE FROM bookmark WHERE recipe_id = ?').run(recipeId)
}

// cooked
interface CookedRow { id: number; cooked_on: string; note: string | null }
const toEntry = (r: CookedRow): CookedEntry => ({ id: r.id, cookedOn: r.cooked_on, note: r.note ?? '' })

export function cookedCounts(db: Db): Map<string, number> {
  const rows = db.prepare('SELECT recipe_id, COUNT(*) AS n FROM cooked GROUP BY recipe_id').all() as { recipe_id: string; n: number }[]
  return new Map(rows.map((r) => [r.recipe_id, r.n]))
}

export function listCooked(db: Db, recipeId: string): CookedEntry[] {
  const rows = db
    .prepare('SELECT id, cooked_on, note FROM cooked WHERE recipe_id = ? ORDER BY cooked_on DESC, id DESC')
    .all(recipeId) as CookedRow[]
  return rows.map(toEntry)
}

export function addCooked(db: Db, recipeId: string, cookedOn: string, note: string): CookedEntry {
  const info = db
    .prepare('INSERT INTO cooked(recipe_id, cooked_on, note, created_at) VALUES (?, ?, ?, ?)')
    .run(recipeId, cookedOn, note, now())
  return { id: Number(info.lastInsertRowid), cookedOn, note }
}

export function updateCooked(db: Db, id: number, cookedOn: string, note: string): CookedEntry | undefined {
  const info = db.prepare('UPDATE cooked SET cooked_on = ?, note = ? WHERE id = ?').run(cookedOn, note, id)
  return info.changes ? { id, cookedOn, note } : undefined
}

export function deleteCooked(db: Db, id: number): boolean {
  return db.prepare('DELETE FROM cooked WHERE id = ?').run(id).changes > 0
}

// users
export function upsertUser(db: Db, username: string, hash: string): number {
  const row = db
    .prepare(
      `INSERT INTO user(username, password_hash) VALUES (?, ?)
       ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash
       RETURNING id`,
    )
    .get(username, hash) as { id: number }
  return row.id
}

export function findUser(db: Db, username: string): { id: number; username: string; password_hash: string } | undefined {
  return db.prepare('SELECT id, username, password_hash FROM user WHERE username = ?').get(username) as
    | { id: number; username: string; password_hash: string }
    | undefined
}

// sessions
export function createSession(db: Db, userId: number, ttlDays = 90): string {
  const token = randomBytes(32).toString('base64url')
  const created = new Date()
  const expires = new Date(created.getTime() + ttlDays * 86_400_000)
  db.prepare('INSERT INTO session(token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    token, userId, created.toISOString(), expires.toISOString(),
  )
  return token
}

export function getSessionUser(db: Db, token: string): { id: number; username: string } | undefined {
  const row = db
    .prepare('SELECT u.id, u.username, s.expires_at FROM session s JOIN user u ON u.id = s.user_id WHERE s.token = ?')
    .get(token) as { id: number; username: string; expires_at: string } | undefined
  if (!row) return undefined
  if (row.expires_at <= now()) {
    deleteSession(db, token)
    return undefined
  }
  return { id: row.id, username: row.username }
}

export function deleteSession(db: Db, token: string): void {
  db.prepare('DELETE FROM session WHERE token = ?').run(token)
}

export function deleteSessionsForUser(db: Db, userId: number): void {
  db.prepare('DELETE FROM session WHERE user_id = ?').run(userId)
}
