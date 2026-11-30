import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'

export default function LoginPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const login = useMutation({
    mutationFn: () => api.login(username, password),
    onSuccess: (me) => {
      qc.setQueryData(['me'], me)
      navigate('/', { replace: true })
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    login.mutate()
  }

  const field = 'mt-1 w-full rounded-xl border border-line bg-paper/60 px-3.5 py-2.5 outline-none transition focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/15'

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-primary px-4 py-10">
      <div className="mb-8 text-center text-[#f6efe0]">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#f6efe0]/70">1000 Rezepte aus aller Welt</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold tracking-tight">
          Rezept<span className="font-normal italic">Index</span>
        </h1>
      </div>
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-surface p-7 shadow-2xl shadow-black/25">
        <label className="block text-sm font-medium text-ink/80">
          Benutzername
          <input
            className={field}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            required
          />
        </label>
        <label className="block text-sm font-medium text-ink/80">
          Passwort
          <input
            className={field}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {login.isError && (
          <p role="alert" className="text-sm text-accent">Anmeldung fehlgeschlagen</p>
        )}
        <button
          type="submit"
          disabled={login.isPending}
          className="w-full rounded-full bg-primary py-3 font-medium text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-60"
        >
          Anmelden
        </button>
      </form>
    </div>
  )
}
