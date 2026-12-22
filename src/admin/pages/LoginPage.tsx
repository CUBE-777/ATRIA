import { useId, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { localePath } from '../../i18n/paths'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { Button } from '../../shared/ui/Button'
import { Logo } from '../../shared/ui/Logo'
import { useAdminAuth } from '../auth/AuthContext'
import { AdminLangSwitcher } from '../layout/AdminLangSwitcher'
import { safeAdminPath } from '../paths'
import { useAdminT } from '../i18n/useAdminT'

type Phase = 'idle' | 'submitting' | 'waiting'
type FieldErrors = { email?: string; password?: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  const { lang } = useI18n()
  const a = useAdminT()
  const text = a.login
  usePageTitle(text.title)
  const { state, notice, signIn } = useAdminAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const ids = { email: useId(), password: useId(), emailError: useId(), passwordError: useId() }

  if (state.status === 'admin') {
    const from = (location.state as { from?: unknown } | null)?.from
    return <Navigate to={safeAdminPath(from)} replace />
  }

  // After a successful sign-in the access check still runs; keep the form busy until it ends.
  const busy = phase === 'submitting' || (phase === 'waiting' && state.status === 'loading')
  const unavailable = state.status === 'unconfigured'

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy || unavailable) return
    const trimmed = email.trim()
    const errors: FieldErrors = {}
    if (!trimmed) errors.email = text.errors.emailRequired
    else if (!EMAIL_RE.test(trimmed)) errors.email = text.errors.emailInvalid
    if (!password) errors.password = text.errors.passwordRequired
    setFieldErrors(errors)
    setFormError(null)
    if (errors.email || errors.password) {
      ;(errors.email ? emailRef : passwordRef).current?.focus()
      return
    }
    setPhase('submitting')
    const outcome = await signIn(trimmed, password)
    if (outcome === 'ok') {
      setPhase('waiting')
      return
    }
    setPhase('idle')
    setPassword('') // never keep a rejected password in the form
    setFormError(text.errors[outcome])
    passwordRef.current?.focus()
  }

  const noticeText = notice ? text.notices[notice] : null

  return (
    <main className="admin-login">
      <div className="admin-login__card">
        <div className="admin-login__top">
          <Logo />
          <AdminLangSwitcher />
        </div>
        <h1 className="admin-login__title">{text.title}</h1>

        {unavailable ? (
          <div className="status-notice" role="alert">
            <p className="status-notice__title">{a.unconfigured.title}</p>
            <p>{a.unconfigured.body}</p>
          </div>
        ) : (
          <>
            <p>{text.intro}</p>
            {noticeText && (
              <div className="status-notice" role="status" data-notice={notice}>
                <p>{noticeText}</p>
              </div>
            )}
            {formError && (
              <div className="status-notice form-alert" role="alert">
                <p>{formError}</p>
              </div>
            )}
            <form className="contact-form admin-login__form" onSubmit={onSubmit} noValidate aria-busy={busy}>
              <div className="field">
                <label htmlFor={ids.email}>{text.email}</label>
                <input
                  ref={emailRef}
                  id={ids.email}
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  dir="ltr"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-required="true"
                  aria-invalid={fieldErrors.email ? 'true' : undefined}
                  aria-describedby={fieldErrors.email ? ids.emailError : undefined}
                />
                {fieldErrors.email && (
                  <p id={ids.emailError} className="field__error">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
              <div className="field">
                <label htmlFor={ids.password}>{text.password}</label>
                <input
                  ref={passwordRef}
                  id={ids.password}
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-required="true"
                  aria-invalid={fieldErrors.password ? 'true' : undefined}
                  aria-describedby={fieldErrors.password ? ids.passwordError : undefined}
                />
                {fieldErrors.password && (
                  <p id={ids.passwordError} className="field__error">
                    {fieldErrors.password}
                  </p>
                )}
              </div>
              <Button type="submit" disabled={busy}>
                {busy ? text.submitting : text.submit}
              </Button>
            </form>
          </>
        )}
        <p className="admin-login__back">
          <Link to={localePath(lang)}>{text.backToSite}</Link>
        </p>
      </div>
    </main>
  )
}
