import { useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Checkbox, Input } from '../../components/ui'
import { useAuth } from '../../contexts/authContext'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login: signIn, isAuthenticated } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Remember me is preserved as a UI-only checkbox. The backend currently has no
  // rememberMe / persistent-session functionality, so it is not wired to the API
  // and does not affect the auth session (see completion report).
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const validate = () => {
    const next: typeof errors = {}
    if (!email.trim()) next.email = 'Email or username is required.'
    if (!password) next.password = 'Password is required.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    setErrors({})
    try {
      await signIn(email.trim(), password)
      navigate('/', { replace: true })
    } catch {
      // Backend returns a generic "Invalid email or password" for failed
      // logins; surface it without logging credentials or tokens.
      setErrors({ form: 'Unable to sign in. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md p-6">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-md bg-primary text-white">
            <span className="text-lg font-semibold">Q</span>
          </div>
          <h1 className="text-xl font-semibold text-text-primary">Qubsitu Cooperative Inventory Management System</h1>
          <p className="mt-1 text-sm text-text-secondary">Sign in to continue</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="space-y-1">
            <label htmlFor="email" className="text-sm font-medium text-text-primary">Email or username</label>
            <Input
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && <p className="text-sm text-error">{errors.email}</p>}
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-medium text-text-primary">Password</label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-sm text-error">{errors.password}</p>}
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              id="remember"
            />
            <label htmlFor="remember" className="text-sm text-text-primary">Remember me</label>
          </div>

          {errors.form && <p className="text-sm text-error">{errors.form}</p>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
