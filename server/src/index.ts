import { join } from 'node:path'
import { buildApp } from './app.js'
import { loadConfig } from './config.js'
import { openDb } from './db.js'
import { RecipeStore } from './recipes.js'

const config = loadConfig()
const db = openDb(config.dbPath)
const store = RecipeStore.fromFile(join(config.dataDir, 'recipes.json'))
const app = await buildApp({ config, db, store, logger: true })
await app.listen({ host: '0.0.0.0', port: config.port })

const shutdown = async () => {
  await app.close()
  db.close()
  process.exit(0)
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
