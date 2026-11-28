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

  const field = 'w-full rounded border border-gray-300 px-3 py-2 focus:border-primary focus:outline-none'

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg bg-white p-6 shadow">
        <h1 className="text-center text-2xl font-semibold text-primary">RezeptIndex</h1>
        <label className="block text-sm">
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
        <label className="block text-sm">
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
          <p role="alert" className="text-sm text-red-600">Anmeldung fehlgeschlagen</p>
        )}
        <button
          type="submit"
          disabled={login.isPending}
          className="w-full rounded bg-primary py-2 font-medium text-white hover:bg-primary-dark disabled:opacity-60"
        >
          Anmelden
        </button>
      </form>
    </div>
  )
}
