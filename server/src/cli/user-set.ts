import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { hashPassword } from '../auth.js'
import { loadConfig } from '../config.js'
import { openDb } from '../db.js'
import { deleteSessionsForUser, upsertUser } from '../repo.js'

const MIN_LENGTH = 8

function prompt(question: string): Promise<string> {
  let muted = false
  const output = new Writable({
    write(chunk, _enc, cb) {
      if (!muted) process.stderr.write(chunk)
      cb()
    },
  })
  const rl = createInterface({ input: process.stdin, output, terminal: true })
  process.stderr.write(question)
  muted = true
  return new Promise((resolve) => {
    rl.question('', (answer) => {
      rl.close()
      process.stderr.write('\n')
      resolve(answer)
    })
  })
}

async function main(): Promise<void> {
  const username = process.argv[2]
  if (!username) {
    console.error('Usage: user-set <username>   (password via PASSWORD env or prompt)')
    process.exit(1)
  }
  let password = process.env.PASSWORD
  if (password === undefined) {
    password = await prompt('Password: ')
    const again = await prompt('Repeat password: ')
    if (password !== again) {
      console.error('Passwords do not match.')
      process.exit(1)
    }
  }
  if (password.length < MIN_LENGTH) {
    console.error(`Password must be at least ${MIN_LENGTH} characters.`)
    process.exit(1)
  }
  const db = openDb(loadConfig().dbPath)
  const id = upsertUser(db, username, await hashPassword(password))
  deleteSessionsForUser(db, id)
  db.close()
  console.log(`User "${username}" saved; existing sessions revoked.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
