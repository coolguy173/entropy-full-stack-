import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { avatarStyle, initials } from '../lib/utils'

/* Avatar — flat pastel initials, no photographs. */
export function Avatar({ user, size = 38, status = false, className = '' }) {
  if (!user) return null
  return (
    <span className={`avatar-wrap ${className}`} style={{ width: size, height: size }}>
      {user.avatar ? (
        <img
          className="avatar avatar--img"
          src={user.avatar}
          alt={`${user.name} profile photo`}
          style={{ width: size, height: size }}
          loading="lazy"
        />
      ) : (
        <span className="avatar" style={{ ...avatarStyle(user.hue), width: size, height: size, fontSize: size * 0.36 }}>
          {initials(user.name)}
        </span>
      )}
      {status && <span className={`presence presence--${user.status}`} />}
    </span>
  )
}

/* React Bits style star-border button: two glowing dots sweeping the edges. */
export function StarBorder({
  children,
  color = 'var(--accent)',
  speed = '4.5s',
  className = '',
  thickness = 1,
  as: Tag = 'button',
  ...rest
}) {
  return (
    <Tag className={`star-btn ${className}`} style={{ padding: thickness }} {...rest}>
      <span
        className="star-layer star-top"
        style={{ background: `radial-gradient(circle, ${color}, transparent 10%)`, animationDuration: speed }}
      />
      <span
        className="star-layer star-bottom"
        style={{ background: `radial-gradient(circle, ${color}, transparent 10%)`, animationDuration: speed }}
      />
      <span className="star-btn__inner">{children}</span>
    </Tag>
  )
}

/* Standard button — variants keep the two-tone ink/paper language. */
export function Button({ variant = 'default', size = 'md', className = '', children, ...props }) {
  return (
    <button className={`btn btn--${variant} btn--${size} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function Pill({ active, children, className = '', ...props }) {
  return (
    <button className={`pill ${active ? 'is-active' : ''} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function Tag({ children, className = '', ...props }) {
  const Comp = props.onClick ? 'button' : 'span'
  return (
    <Comp className={`tag ${className}`} {...props}>
      {children}
    </Comp>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field__label">
        {label}
        {hint && <span className="field__hint">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

export function Input(props) {
  return <input className="input" {...props} />
}

export function Textarea(props) {
  return <textarea className="textarea" {...props} />
}

export function Modal({ open, onClose, title, eyebrow, children, width = 560 }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: width }} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal__head">
          <div>
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <h2 className="modal__title">{title}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  )
}

export function PageHead({ eyebrow, title, sub, action }) {
  return (
    <header className="page-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {action && <div className="page-head__action">{action}</div>}
    </header>
  )
}

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <div className="empty__mark" />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  )
}

export function useAutoScroll(dep) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [dep])
  return ref
}

export function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs">
      {items.map((it) => (
        <button
          key={it.value}
          className={`tab ${value === it.value ? 'is-active' : ''}`}
          onClick={() => onChange(it.value)}
        >
          {it.label}
          {it.count != null && it.count > 0 && <span className="tab__count">{it.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function useCopy() {
  const [copied, setCopied] = useState(false)
  return [
    copied,
    async (text) => {
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        /* clipboard blocked */
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    },
  ]
}
