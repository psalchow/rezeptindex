import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, httpStatus, request, thumbUrl, UnauthorizedError } from './api'

function mockFetch(res: Response) {
  const f = vi.fn().mockResolvedValue(res)
  vi.stubGlobal('fetch', f)
  return f
}

afterEach(() => vi.unstubAllGlobals())

describe('request', () => {
  it('401 -> UnauthorizedError', async () => {
    mockFetch(new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 }))
    await expect(request('/api/auth/me')).rejects.toBeInstanceOf(UnauthorizedError)
  })
  it('500 -> Error (not Unauthorized)', async () => {
    mockFetch(new Response('boom', { status: 500 }))
    const p = request('/api/recipes')
    await expect(p).rejects.toBeInstanceOf(Error)
    await expect(p).rejects.not.toBeInstanceOf(UnauthorizedError)
  })
  it('non-ok -> HttpError with numeric status', async () => {
    mockFetch(new Response('nope', { status: 404 }))
    await expect(request('/api/recipes/x')).rejects.toMatchObject({ status: 404 })
    expect(httpStatus(new UnauthorizedError())).toBe(401)
    expect(httpStatus(new Error('x'))).toBeUndefined()
  })
  it('200 -> parsed JSON', async () => {
    mockFetch(new Response(JSON.stringify({ username: 'a' }), { status: 200 }))
    await expect(request('/api/auth/me')).resolves.toEqual({ username: 'a' })
  })
  it('204 -> undefined', async () => {
    mockFetch(new Response(null, { status: 204 }))
    await expect(request('/api/auth/logout', { method: 'POST' })).resolves.toBeUndefined()
  })
  it('sends same-origin credentials', async () => {
    const f = mockFetch(new Response('{}', { status: 200 }))
    await request('/api/x')
    expect(f.mock.calls[0][1].credentials).toBe('same-origin')
  })
})

describe('api', () => {
  it('updateCooked always sends note', async () => {
    const f = mockFetch(new Response('{}', { status: 200 }))
    await api.updateCooked(3, '2026-01-02', '')
    const [url, init] = f.mock.calls[0]
    expect(url).toBe('/api/cooked/3')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body)).toEqual({ cookedOn: '2026-01-02', note: '' })
  })
  it('recipes builds query string', async () => {
    const f = mockFetch(new Response('{"total":0,"items":[]}', { status: 200 }))
    await api.recipes({ q: 'a b', bookmarked: true, offset: 30, limit: 30 })
    expect(f.mock.calls[0][0]).toBe('/api/recipes?q=a+b&bookmarked=true&offset=30&limit=30')
  })
  it('setBookmark uses PUT/DELETE', async () => {
    const f = mockFetch(new Response(null, { status: 204 }))
    await api.setBookmark('1', true)
    expect(f.mock.calls[0][1].method).toBe('PUT')
    f.mockResolvedValue(new Response(null, { status: 204 }))
    await api.setBookmark('1', false)
    expect(f.mock.calls[1][1].method).toBe('DELETE')
  })
  it('thumbUrl', () => expect(thumbUrl('5.jpg')).toBe('/api/images/thumb/5.jpg'))
})
