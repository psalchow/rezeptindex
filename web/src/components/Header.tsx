import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'

export default function Header({ username }: { username: string }) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const logout = useMutation({
    mutationFn: api.logout,
    onSettled: () => {
      qc.clear()
      if ('caches' in window) {
        for (const name of ['api', 'images']) void caches.delete(name).catch(() => {})
      }
      navigate('/login', { replace: true })
    },
  })

  return (
    <header className="sticky top-0 z-10 bg-primary text-white shadow">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between h-[52px] px-4">
        <Link to="/" className="text-lg font-semibold">RezeptIndex</Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden sm:inline">{username}</span>
          <button
            type="button"
            onClick={() => logout.mutate()}
            className="rounded bg-white/20 px-3 py-1 hover:bg-white/30"
          >
            Abmelden
          </button>
        </div>
      </div>
    </header>
  )
}
