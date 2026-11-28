import { useState } from 'react'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom'
import { api, clearSwCaches, UnauthorizedError } from './api'
import Header from './components/Header'
import DetailPage from './pages/DetailPage'
import ListPage from './pages/ListPage'
import LoginPage from './pages/LoginPage'

function RequireAuth() {
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  if (me.isPending) return <p className="p-6 text-center text-gray-500">Laden…</p>
  if (me.isError) {
    if (me.error instanceof UnauthorizedError) return <Navigate to="/login" replace />
    // Offline/network error: keep cached content readable.
  }
  return (
    <>
      <Header username={me.data?.username ?? ''} />
      <main className="mx-auto max-w-[1100px] p-4">
        <Outlet />
      </main>
    </>
  )
}

export default function App() {
  const navigate = useNavigate()
  const [client] = useState(() => {
    const onError = (err: unknown) => {
      if (err instanceof UnauthorizedError) {
        clearSwCaches()
        client.removeQueries({ queryKey: ['me'] })
        navigate('/login', { replace: true })
      }
    }
    const client: QueryClient = new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: {
        queries: { retry: (n, err) => !(err instanceof UnauthorizedError) && n < 2, staleTime: 30_000 },
      },
    })
    return client
  })

  return (
    <QueryClientProvider client={client}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<ListPage />} />
          <Route path="/rezept/:id" element={<DetailPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </QueryClientProvider>
  )
}
