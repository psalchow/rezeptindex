import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import { requireSession } from './auth.js'
import type { Config } from './config.js'
import type { RecipeStore } from './recipes.js'
import {
  addCooked, cookedCounts, deleteCooked, listBookmarks, listCooked, setBookmark, updateCooked,
} from './repo.js'
import type { RecipeDetail, RecipePage, RecipeSummary } from './types.js'

const isRealDate = (s: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

const listQuery = z.object({
  q: z.string().max(200).default(''),
  bookmarked: z.enum(['true', '1', 'false', '0']).optional(),
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
})
const cookedBody = z.object({
  cookedOn: z.string().refine(isRealDate),
  note: z.string().max(2000).default(''),
})
const idParam = z.object({ id: z.string().min(1).max(100) })
const cookedIdParam = z.object({ id: z.coerce.number().int().positive() })
const imageParams = z.object({ size: z.enum(['thumb', 'full']), file: z.string().regex(/^[0-9]+\.jpg$/) })

const badRequest = (reply: FastifyReply) => reply.code(400).send({ error: 'bad_request' })
const notFound = (reply: FastifyReply) => reply.code(404).send({ error: 'not_found' })

export async function apiRoutes(
  app: FastifyInstance,
  opts: { config: Config; store: RecipeStore },
): Promise<void> {
  const { config, store } = opts
  const db = app.db
  app.addHook('preHandler', requireSession)

  app.get('/api/recipes', async (request, reply): Promise<RecipePage | void> => {
    const parsed = listQuery.safeParse(request.query)
    if (!parsed.success) return badRequest(reply)
    const { q, bookmarked, offset, limit } = parsed.data
    const bookmarks = listBookmarks(db)
    const filter = bookmarked === 'true' || bookmarked === '1' ? bookmarks : undefined
    const found = store.search(q, filter)
    const counts = cookedCounts(db)
    const items: RecipeSummary[] = found.slice(offset, offset + limit).map((r) => ({
      id: r.id, name: r.name, page: r.page, continent: r.continent, land: r.land, image: r.image,
      bookmarked: bookmarks.has(r.id), cookedCount: counts.get(r.id) ?? 0,
    }))
    return { total: found.length, items }
  })

  app.get('/api/recipes/:id', async (request, reply): Promise<RecipeDetail | void> => {
    const p = idParam.safeParse(request.params)
    if (!p.success) return badRequest(reply)
    const recipe = store.get(p.data.id)
    if (!recipe) return notFound(reply)
    const { index: _index, ...rest } = recipe
    return { ...rest, bookmarked: listBookmarks(db).has(recipe.id), cooked: listCooked(db, recipe.id) }
  })

  for (const [method, on] of [['PUT', true], ['DELETE', false]] as const) {
    app.route({
      method,
      url: '/api/recipes/:id/bookmark',
      handler: async (request, reply) => {
        const p = idParam.safeParse(request.params)
        if (!p.success) return badRequest(reply)
        if (!store.get(p.data.id)) return notFound(reply)
        setBookmark(db, p.data.id, on)
        return reply.code(204).send()
      },
    })
  }

  app.post('/api/recipes/:id/cooked', async (request, reply) => {
    const p = idParam.safeParse(request.params)
    const b = cookedBody.safeParse(request.body)
    if (!p.success || !b.success) return badRequest(reply)
    if (!store.get(p.data.id)) return notFound(reply)
    return reply.code(201).send(addCooked(db, p.data.id, b.data.cookedOn, b.data.note))
  })

  app.put('/api/cooked/:id', async (request, reply) => {
    const p = cookedIdParam.safeParse(request.params)
    const b = cookedBody.safeParse(request.body)
    if (!p.success || !b.success) return badRequest(reply)
    const entry = updateCooked(db, p.data.id, b.data.cookedOn, b.data.note)
    return entry ?? notFound(reply)
  })

  app.delete('/api/cooked/:id', async (request, reply) => {
    const p = cookedIdParam.safeParse(request.params)
    if (!p.success) return badRequest(reply)
    if (!deleteCooked(db, p.data.id)) return notFound(reply)
    return reply.code(204).send()
  })

  app.get('/api/images/:size/:file', async (request, reply) => {
    const p = imageParams.safeParse(request.params)
    if (!p.success) return badRequest(reply)
    const path = join(config.dataDir, 'images', p.data.size, p.data.file)
    const st = await stat(path).catch(() => undefined)
    if (!st?.isFile()) return notFound(reply)
    return reply
      .header('Cache-Control', 'private, max-age=31536000, immutable')
      .type('image/jpeg')
      .send(createReadStream(path))
  })
}
