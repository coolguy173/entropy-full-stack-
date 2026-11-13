import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Button, Field, StarBorder } from '../components/ui'
import { useTheme } from '../lib/theme'

const interests = ['AI', 'Biology', 'Climate', 'Design', 'Economics', 'Hardware', 'Writing', 'Film', 'Astronomy', 'Maths', 'Music', 'Cities']

export default function Onboarding() {
  const { me, updateProfile, signOut } = useStore()
  const { theme, toggle } = useTheme()
  const [form, setForm] = useState({
    name: me?.name || '',
    handle: me?.handle || '',
    age: me?.age || '',
    city: me?.city || '',
    headline: me?.headline || '',
    bio: me?.bio || '',
  })
  const [picked, setPicked] = useState([])
  const [skills, setSkills] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async () => {
    setBusy(true)
    await updateProfile({
      ...form,
      age: Number(form.age) || null,
      interests: picked,
      skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
    })
    setBusy(false)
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
            <em>set up your profile</em>
          </span>
        </span>
        <div className="row">
          <button className="text-btn text-btn--quiet" onClick={signOut}>
            Sign out
          </button>
          <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </header>

      <div className="onboard">
        <div className="onboard__head">
          <Avatar user={me} size={54} />
          <div>
            <div className="eyebrow">Step one of one</div>
            <h1>Give people something to find.</h1>
            <p className="dim">
              A handle, a sentence about what you are into, and one thing you are building. You can change all of it
              later.
            </p>
          </div>
        </div>

        <div className="onboard__form">
          <div className="form-grid">
            <Field label="Name">
              <input className="input" value={form.name} onChange={set('name')} maxLength={40} />
            </Field>
            <Field label="Handle" hint="lowercase, 3–20 chars">
              <input
                className="input"
                value={form.handle}
                onChange={(e) => setForm((f) => ({ ...f, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') }))}
                maxLength={20}
              />
            </Field>
            <Field label="Age" hint="13–19">
              <input className="input" type="number" min="13" max="19" value={form.age} onChange={set('age')} />
            </Field>
            <Field label="City">
              <input className="input" value={form.city} onChange={set('city')} maxLength={40} />
            </Field>
          </div>

          <Field label="Headline" hint="one line, no job titles">
            <input className="input" value={form.headline} onChange={set('headline')} maxLength={90} placeholder="Building small tools for people with bad wifi." />
          </Field>

          <Field label="About" hint={`${(form.bio || '').length}/280`}>
            <textarea className="textarea" value={form.bio} onChange={set('bio')} maxLength={280} rows={3} placeholder="What are you curious about right now?" />
          </Field>

          <Field label="Skills" hint="comma separated">
            <input className="input" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Python, Illustration" />
          </Field>

          <div className="onboard__interests">
            <div className="field__label">Interests <span className="field__hint">pick a few</span></div>
            <div className="chips">
              {interests.map((i) => (
                <button
                  key={i}
                  type="button"
                  className={`pill ${picked.includes(i) ? 'is-active' : ''}`}
                  onClick={() => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>

          <div className="onboard__foot">
            <span className="mono dim">You can stay anonymous-ish. Just not to us.</span>
            <StarBorder onClick={submit} disabled={busy || !form.name.trim() || form.handle.length < 3}>
              Enter entropy <ArrowRight size={14} />
            </StarBorder>
          </div>
        </div>
      </div>
    </div>
  )
}
