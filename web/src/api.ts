export interface RecipeTime { text: string; time: string; unit: string }
export interface Recipe {
  id: string; name: string; page: number; continent: string; land: string;
  portions: string; ingredients: string[]; times: RecipeTime[]; image: string; index: string
}
export interface RecipeSummary {
  id: string; name: string; page: number; continent: string; land: string;
  image: string; bookmarked: boolean; cookedCount: number
}
export interface CookedEntry { id: number; cookedOn: string; note: string }
export interface RecipeDetail extends Omit<Recipe, 'index'> { bookmarked: boolean; cooked: CookedEntry[] }
export interface RecipePage { total: number; items: RecipeSummary[] }

export class HttpError extends Error {
  readonly status: number
  constructor(status: number, message = `HTTP ${status}`) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

export class UnauthorizedError extends HttpError {
  constructor() {
    super(401, 'unauthorized')
    this.name = 'UnauthorizedError'
  }
}

export const httpStatus = (err: unknown): number | undefined => (err instanceof HttpError ? err.status : undefined)

/** Drop the service worker's per-user caches (api + images). */
export function clearSwCaches(): void {
  if (typeof window === 'undefined' || !('caches' in window)) return
  for (const name of ['api', 'images']) void caches.delete(name).catch(() => {})
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body !== undefined && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const res = await fetch(path, { ...init, headers, credentials: 'same-origin' })
  if (res.status === 401) throw new UnauthorizedError()
  if (!res.ok) throw new HttpError(res.status)
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export interface RecipeQuery { q?: string; bookmarked?: boolean; offset?: number; limit?: number }

export const api = {
  login: (username: string, password: string) =>
    request<{ username: string }>('/api/auth/login', json('POST', { username, password })),
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
  me: () => request<{ username: string }>('/api/auth/me'),
  recipes: ({ q, bookmarked, offset, limit }: RecipeQuery = {}) => {
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (bookmarked) p.set('bookmarked', 'true')
    if (offset !== undefined) p.set('offset', String(offset))
    if (limit !== undefined) p.set('limit', String(limit))
    const qs = p.toString()
    return request<RecipePage>(`/api/recipes${qs ? `?${qs}` : ''}`)
  },
  recipe: (id: string) => request<RecipeDetail>(`/api/recipes/${encodeURIComponent(id)}`),
  setBookmark: (id: string, on: boolean) =>
    request<void>(`/api/recipes/${encodeURIComponent(id)}/bookmark`, { method: on ? 'PUT' : 'DELETE' }),
  addCooked: (id: string, cookedOn: string, note: string) =>
    request<CookedEntry>(`/api/recipes/${encodeURIComponent(id)}/cooked`, json('POST', { cookedOn, note })),
  // server clears note when omitted, so always send it
  updateCooked: (cid: number, cookedOn: string, note: string) =>
    request<CookedEntry>(`/api/cooked/${cid}`, json('PUT', { cookedOn, note })),
  deleteCooked: (cid: number) => request<void>(`/api/cooked/${cid}`, { method: 'DELETE' }),
}

export const thumbUrl = (image: string) => `/api/images/thumb/${image}`
export const fullUrl = (image: string) => `/api/images/full/${image}`
