import { join } from 'node:path'
import { buildApp } from './app.js'
import { loadConfig } from './config.js'
import { openDb } from './db.js'
import { RecipeStore } from './recipes.js'

const config = loadConfig()
let db: ReturnType<typeof openDb>
try {
  db = openDb(config.dbPath)
} catch (err) {
  console.error(
    `DB_PATH ${config.dbPath} nicht beschreibbar – Ordner muss uid 1000 gehören (${(err as Error).message})`,
  )
  process.exit(1)
}
let store: RecipeStore
try {
  store = RecipeStore.fromFile(join(config.dataDir, 'recipes.json'))
} catch (err) {
  console.error(
    `DATA_DIR ${config.dataDir}: recipes.json nicht lesbar – Rezeptdaten mounten (${(err as Error).message})`,
  )
  process.exit(1)
}
const app = await buildApp({ config, db, store, logger: true })
await app.listen({ host: '0.0.0.0', port: config.port })

const shutdown = async () => {
  await app.close()
  db.close()
  process.exit(0)
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
