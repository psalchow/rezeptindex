import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface Config {
  port: number
  dbPath: string
  dataDir: string
  webDist: string
  cookieSecure: boolean
  // Number of trusted proxy hops in front of the app (Fastify trustProxy).
  trustProxy: number
}

// Package root: works from src/ (tsx/vitest) and dist/ (compiled).
const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function parseHops(v: string | undefined): number {
  const n = Number(v)
  return v !== undefined && v.trim() !== '' && Number.isInteger(n) && n >= 0 ? n : 1
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: Number(env.PORT) || 3000,
    dbPath: env.DB_PATH || (env.NODE_ENV === 'production' ? '/data/rezeptindex.db' : resolve(pkgRoot, '../data/rezeptindex.db')),
    dataDir: env.DATA_DIR || resolve(pkgRoot, 'data'),
    webDist: env.WEB_DIST || resolve(pkgRoot, '../web/dist'),
    cookieSecure: env.COOKIE_SECURE !== 'false',
    trustProxy: parseHops(env.TRUST_PROXY),
  }
}
