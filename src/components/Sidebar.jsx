import { useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Compass,
  Gamepad2,
  Home,
  ImagePlus,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  Rabbit,
  Settings2,
  Swords,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Button, Modal, StarBorder, Field, Input } from './ui'
import { useTheme } from '../lib/theme'

const nav = [
  { to: '/', label: 'Feed', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/communities', label: 'Communities', icon: Users },
  { to: '/messages', label: 'Messages', icon: MessageSquare },
  { to: '/arena', label: 'The arena', icon: Swords },
  { to: '/arcade', label: 'Arcade', icon: Gamepad2 },
  { to: '/rabbit-hole', label: 'Rabbit hole', icon: Rabbit },
]

export default function Sidebar() {
  const { me, state, addPost, signOut } = useStore()
  const { theme, toggle } = useTheme()
  const [compose, setCompose] = useState(false)
  const [body, setBody] = useState('')
  const [tags, setTags] = useState('')
  const [kind, setKind] = useState('thought')
  const [image, setImage] = useState(null)
  const fileRef = useRef(null)
  const navigate = useNavigate()
  const requests = state.conversations.filter((c) => c.status === 'request').length
  const unread = state.conversations.reduce((n, c) => n + (c.unread || 0), 0)

  const publish = async () => {
    await addPost({ kind, body, tags: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 4), imageFile: image?.file })
    setBody('')
    setTags('')
    setImage(null)
    setCompose(false)
    navigate('/')
  }

  return (
    <>
      <aside className="sidebar">
        <NavLink to="/" className="wordmark">
          <span className="wordmark__mark" aria-hidden="true">
            <span />
          </span>
          <span className="wordmark__text">
            entropy
            <em>a network for curious teens</em>
          </span>
        </NavLink>

        <nav className="nav">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav__item ${isActive ? 'is-active' : ''}`}>
              <Icon size={17} strokeWidth={1.7} />
              <span>{label}</span>
              {to === '/messages' && unread + requests > 0 && <span className="nav__badge">{unread + requests}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__spacer" />

        <StarBorder className="sidebar__cta" onClick={() => setCompose(true)} speed="5s">
          <Plus size={15} /> New post
        </StarBorder>

        <div className="sidebar__tools">
          <button className="icon-btn" onClick={toggle} aria-label="Toggle dark mode" title="Toggle dark mode">
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button className="icon-btn" onClick={signOut} aria-label="Sign out" title="Sign out">
            <LogOut size={15} />
          </button>
        </div>

        <NavLink to="/me" className={({ isActive }) => `me-card ${isActive ? 'is-active' : ''}`}>
          <Avatar user={me} size={34} status />
          <span className="me-card__text">
            <strong>{me.name}</strong>
            <em>@{me.handle}</em>
          </span>
          <Settings2 size={15} className="me-card__cog" />
        </NavLink>
      </aside>

      <Modal open={compose} onClose={() => setCompose(false)} title="Say something worth reading" eyebrow="New post">
        <div className="segmented">
          {['thought', 'discovery', 'question', 'opinion'].map((k) => (
            <button key={k} className={`seg ${kind === k ? 'is-active' : ''}`} onClick={() => setKind(k)}>
              {k}
            </button>
          ))}
        </div>
        <textarea
          className="textarea textarea--tall"
          autoFocus
          value={body}
          maxLength={900}
          onChange={(e) => setBody(e.target.value)}
          placeholder="A half-formed idea is fine. That is what this place is for."
        />
        {image && (
          <div className="compose-image">
            <img src={image.url} alt="Attachment preview" />
            <button className="icon-btn icon-btn--sm" onClick={() => setImage(null)} aria-label="Remove image">
              <X size={13} />
            </button>
          </div>
        )}
        <div className="row compose-row">
          <button className="text-btn" onClick={() => fileRef.current?.click()} type="button">
            <ImagePlus size={14} /> Add an image
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) setImage({ file: f, url: URL.createObjectURL(f) })
            }}
          />
        </div>
        <Field label="Tags" hint="comma separated, up to 4">
          <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="biology, papers" />
        </Field>
        <div className="modal__foot">
          <span className="mono dim">{body.length}/900</span>
          <div className="row">
            <Button variant="ghost" onClick={() => setCompose(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={publish} disabled={!body.trim() && !image}>
              Publish
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
