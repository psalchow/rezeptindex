import { describe, expect, it } from 'vitest'
import { isApiRequest, isAuthRequest, isImageRequest } from './sw-routes'

const u = (s: string) => ({ url: new URL(s) })

describe('sw-routes', () => {
  it('matches image paths only as image + api', () => {
    const r = u('https://x/api/images/thumb/000001.jpg')
    expect([isImageRequest(r), isAuthRequest(r), isApiRequest(r)]).toEqual([true, false, true])
  })
  it('matches auth', () => {
    const r = u('https://x/api/auth/me')
    expect([isImageRequest(r), isAuthRequest(r), isApiRequest(r)]).toEqual([false, true, true])
  })
  it('matches plain api', () => {
    const r = u('https://x/api/recipes?q=a')
    expect([isImageRequest(r), isAuthRequest(r), isApiRequest(r)]).toEqual([false, false, true])
  })
  it('ignores app routes', () => {
    const r = u('https://x/rezept/1')
    expect([isImageRequest(r), isAuthRequest(r), isApiRequest(r)]).toEqual([false, false, false])
  })
})
