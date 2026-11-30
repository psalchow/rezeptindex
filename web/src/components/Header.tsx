import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { api, clearSwCaches } from '../api'
import { LogoutIcon } from './Icons'

export default function Header() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const logout = useMutation({
    mutationFn: api.logout,
    onSettled: () => {
      qc.clear()
      clearSwCaches()
      navigate('/login', { replace: true })
    },
  })

  return (
    <header className="sticky top-0 z-20 bg-primary text-[#f6efe0] shadow-[0_1px_0_rgba(0,0,0,0.15)]">
      <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between px-4">
        <Link to="/" className="font-serif text-xl font-semibold tracking-tight">
          Rezept<span className="italic font-normal">Index</span>
        </Link>
        <button
          type="button"
          onClick={() => logout.mutate()}
          aria-label="Abmelden"
          title="Abmelden"
          className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-[#f6efe0]/85 transition hover:bg-white/10 hover:text-white"
        >
          <LogoutIcon size={18} />
          <span className="hidden sm:inline">Abmelden</span>
        </button>
      </div>
    </header>
  )
}
