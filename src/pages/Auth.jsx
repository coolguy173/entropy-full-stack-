import { useState } from 'react'
import { Loader2, Moon, Sun } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Button, Field } from '../components/ui'
import { useTheme } from '../lib/theme'

const SUSPICIOUS = /^[a-z0-9_]{3,20}$/

export default function Auth() {
  const [mode, setMode] = useState('signin')
  const [who, setWho] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const { theme, toggle } = useTheme()

  const isEmail = who.includes('@')

  const submit = async (e) => {
    e.preventDefault()
    setError(null)

    if (mode === 'signup' && !SUSPICIOUS.test(who.trim().toLowerCase())) {
      setError('Username must be 3–20 characters: lowercase letters, numbers or underscores.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'signup') {
        const uname = who.trim().toLowerCase()
        const { data: email, error: signupError } = await supabase.rpc('signup_username', {
          uname,
          pass: password,
        })
        if (signupError) throw signupError
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
        if (loginError) throw loginError
      } else {
        const email = isEmail ? who.trim().toLowerCase() : `${who.trim().toLowerCase()}@entropy.local`
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
        if (loginError) throw loginError
      }
    } catch (err) {
      setError(err.message || 'Could not sign you in')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <header className="auth__top">
        <span className="wordmark wordmark--auth">
          <span className="wordmark__mark" aria-hidden="true">
            <span />
          </span>
          <span className="wordmark__text">
            entropy
            <em>a network for curious teens</em>
          </span>
        </span>
        <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </header>

      <div className="auth__grid">
        <section className="auth__pitch">
          <h1>
            A quieter place
            <br />
            to build things
            <br />
            <em>with other people.</em>
          </h1>
          <p>
            Post what you are actually thinking about. Find a collaborator who is already halfway to your idea. Argue
            about something that matters without it turning into a fight.
          </p>
          <ul className="auth__facts">
            <li>No follower counts, no algorithm, no streak to protect.</li>
            <li>Your profile is yours: projects, skills, the unserious facts too.</li>
            <li>Small rooms instead of one loud public square.</li>
          </ul>
        </section>

        <section className="auth__card">
          <div className="segmented">
            <button className={`seg ${mode === 'signin' ? 'is-active' : ''}`} onClick={() => setMode('signin')} type="button">
              Sign in
            </button>
            <button className={`seg ${mode === 'signup' ? 'is-active' : ''}`} onClick={() => setMode('signup')} type="button">
              Create account
            </button>
          </div>

          <form onSubmit={submit}>
            <Field
              label={mode === 'signup' ? 'Username' : 'Username or email'}
              hint={mode === 'signup' ? '3–20 chars, a–z 0–9 _' : 'the one you signed up with'}
            >
              <input
                className="input"
                required
                value={who}
                onChange={(e) => setWho(e.target.value)}
                placeholder={mode === 'signup' ? 'aaravm' : 'aaravm'}
                autoComplete="username"
                spellCheck={false}
              />
            </Field>
            <Field label="Password" hint={mode === 'signup' ? 'at least 6 characters' : ''}>
              <input
                className="input"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
            </Field>

            {error && <div className="warning">{error}</div>}

            <Button variant="primary" className="full auth__submit" disabled={busy} type="submit">
              {busy && <Loader2 size={14} className="spin" />}
              {mode === 'signup' ? 'Create my account' : 'Sign in'}
            </Button>
          </form>

          <p className="auth__fine mono">
            {mode === 'signup'
              ? 'No email, no confirmation link. Pick a username, pick a password, you are in.'
              : 'Your password is checked by Supabase Auth and never touches this app.'}
          </p>
        </section>
      </div>
    </div>
  )
}
