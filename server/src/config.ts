import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface Config {
  port: number
  dbPath: string
  dataDir: string
  webDist: string
  cookieSecure: boolean
}

// Package root: works from src/ (tsx/vitest) and dist/ (compiled).
const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: Number(env.PORT) || 3000,
    dbPath: env.DB_PATH || (env.NODE_ENV === 'production' ? '/data/rezeptindex.db' : './data/rezeptindex.db'),
    dataDir: env.DATA_DIR || resolve(pkgRoot, 'data'),
    webDist: env.WEB_DIST || resolve(pkgRoot, '../web/dist'),
    cookieSecure: env.COOKIE_SECURE !== 'false',
  }
}
