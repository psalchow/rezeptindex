// Service-worker route matchers. Must be self-contained (serialized into sw.js).
export const isImageRequest = ({ url }: { url: URL }): boolean => url.pathname.startsWith('/api/images/')
export const isAuthRequest = ({ url }: { url: URL }): boolean => url.pathname.startsWith('/api/auth/')
export const isApiRequest = ({ url }: { url: URL }): boolean => url.pathname.startsWith('/api/')
