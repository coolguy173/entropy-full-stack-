import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarDays,
  Check,
  GraduationCap,
  ImagePlus,
  MapPin,
  MessageSquare,
  PencilLine,
  Sparkles,
  Telescope,
} from 'lucide-react'
import { useStore } from '../store'
import { uploadImage } from '../lib/supabase'
import PostCard from '../components/PostCard'
import { Avatar, Button, Empty, Field, Modal, StarBorder, Tag } from '../components/ui'

export default function Profile() {
  const { id } = useParams()
  const { state, me, user, updateProfile } = useStore()
  const navigate = useNavigate()
  const profileId = id || me.id
  const person = user(profileId) || me
  const isMe = person.id === me.id
  const [editing, setEditing] = useState(false)
  const match = state.matches.find((m) => m.userId === person.id)
  const posts = useMemo(() => state.posts.filter((p) => p.authorId === person.id), [state.posts, person.id])
  const communities = state.communities.filter((c) => c.joined)

  const start = () => navigate(`/messages?to=${person.id}`)

  return (
    <>
      <section className="profile-head">
        <div className="profile-head__band" />
        <div className="profile-head__body">
          <Avatar user={person} size={92} status className="profile-head__avatar" />
          <div className="profile-head__main">
            <div className="profile-head__name">
              <h1>{person.name}</h1>
              {person.isMod && <span className="mod-badge mono">MOD</span>}
              <span className="mono dim">@{person.handle}</span>
            </div>
            <p className="profile-head__headline">{person.headline}</p>
            <div className="profile-head__meta mono">
              <span>
                <MapPin size={12} /> {person.city}
              </span>
              <span>{person.age} years old</span>
              <span>
                <CalendarDays size={12} /> joined 2026
              </span>
              <span className={`status-dot status-dot--${person.status}`}>{person.status}</span>
            </div>
          </div>
          <div className="profile-head__actions">
            {isMe ? (
              <>
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <PencilLine size={14} /> Edit profile
                </Button>
                <StarBorder onClick={() => navigate('/discover')} speed="6s">
                  Find collaborators
                </StarBorder>
              </>
            ) : (
              <>
                <Button variant="primary" onClick={start}>
                  <MessageSquare size={14} /> Message
                </Button>
                {match?.state === 'pending' && (
                  <Button variant="outline" onClick={() => navigate('/discover')}>
                    Respond to intro
                  </Button>
                )}
                {match?.state === 'accepted' && (
                  <span className="badge-accepted mono">
                    <Check size={12} /> in your circle
                  </span>
                )}
              </>
            )}
          </div>
        </div>
        <p className="profile-head__bio">{person.bio}</p>
      </section>

      {match && !isMe && (
        <div className="profile-match">
          <Sparkles size={14} />
          <span>{match.reason}</span>
        </div>
      )}

      <div className="profile-grid">
        <div className="profile-main">
          <section className="card p-section">
            <h2 className="section-title">
              <Telescope size={15} /> What I'm exploring
            </h2>
            <div className="chips">
              {(person.interests || []).map((i) => (
                <Tag key={i}>{i}</Tag>
              ))}
            </div>
            <div className="mono dim label-xs p-label">Tools & skills</div>
            <div className="chips">
              {(person.skills || []).map((s) => (
                <span key={s} className="tag tag--skill">
                  {s}
                </span>
              ))}
            </div>
          </section>

          <section className="card p-section">
            <h2 className="section-title">
              <Sparkles size={15} /> Projects
            </h2>
            <div className="project-grid">
              {(person.projects || []).map((p) => (
                <article key={p.title} className="project">
                  <div className="project__top">
                    <h3>{p.title}</h3>
                    {p.url && (
                      <a href={p.url} target="_blank" rel="noreferrer" className="icon-btn icon-btn--sm" aria-label={`Open ${p.title}`}>
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>
                  <p>{p.blurb}</p>
                  <div className="chips">
                    {p.tags.map((t) => (
                      <Tag key={t}>{t}</Tag>
                    ))}
                  </div>
                </article>
              ))}
              {(!person.projects || person.projects.length === 0) && <p className="dim small">Nothing public yet.</p>}
            </div>
          </section>

          <section className="card p-section">
            <h2 className="section-title">Posts</h2>
            <div className="profile-posts">
              {posts.map((p) => (
                <PostCard key={p.id} post={p} showAuthor={false} />
              ))}
              {posts.length === 0 && <Empty title="No posts yet">The feed is where the thinking happens.</Empty>}
            </div>
          </section>

          {(person.funFacts || []).length > 0 && (
            <section className="card p-section p-fun">
              <h2 className="section-title">Off the record</h2>
              <ul>
                {person.funFacts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="profile-side">
          <section className="side-block">
            <div className="rail__label">
              <GraduationCap size={12} /> Education
            </div>
            {(person.education || []).map((e) => (
              <div key={e.school} className="edu">
                <strong>{e.school}</strong>
                <span className="dim">{e.detail}</span>
                <span className="mono dim">{e.years}</span>
              </div>
            ))}
          </section>

          <section className="side-block">
            <div className="rail__label">
              <Award size={12} /> Achievements
            </div>
            <ul className="ach-list">
              {(person.achievements || []).map((a) => (
                <li key={a.title}>
                  <strong>{a.title}</strong>
                  <span>{a.detail}</span>
                  <span className="mono dim">{a.year}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="side-block">
            <div className="rail__label">
              <BookOpen size={12} /> Outside class
            </div>
            <ul className="plain-list">
              {(person.extracurriculars || []).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>

          {isMe && (
            <section className="side-block">
              <div className="rail__label">Your rooms</div>
              {communities.map((c) => (
                <Link key={c.id} to={`/communities/${c.id}`} className="side-link">
                  {c.name} <span className="mono dim">{c.memberCount}</span>
                </Link>
              ))}
            </section>
          )}

          {(person.links || []).length > 0 && (
            <section className="side-block">
              <div className="rail__label">Elsewhere</div>
              {person.links.map((l) => (
                <a key={l.label} href={l.url} target="_blank" rel="noreferrer" className="side-link">
                  {l.label} <ArrowUpRight size={12} />
                </a>
              ))}
            </section>
          )}

          <p className="rail__stamp mono">profile {person.id} / no follower count / by design</p>
        </aside>
      </div>

      {isMe && editing && <EditProfile open onClose={() => setEditing(false)} me={me} onSave={updateProfile} />}
    </>
  )
}

function EditProfile({ open, onClose, me, onSave }) {
  const [form, setForm] = useState(() => ({
    name: me.name,
    handle: me.handle,
    headline: me.headline,
    bio: me.bio,
    city: me.city,
    age: me.age,
    skills: me.skills.join(', '),
    interests: me.interests.join(', '),
    extracurriculars: me.extracurriculars.join(', '),
    funFacts: me.funFacts.join('\n'),
    achievements: me.achievements.map((a) => [a.title, a.detail, a.year].filter(Boolean).join(' | ')).join('\n'),
    projects: me.projects.map((p) => [p.title, p.blurb, p.tags.join(', ')].join(' | ')).join('\n'),
    education: me.education.map((e) => [e.school, e.detail, e.years].join(' | ')).join('\n'),
    github: me.links?.find((l) => l.label?.toLowerCase() === 'github')?.url || '',
    linkedin: me.links?.find((l) => l.label?.toLowerCase() === 'linkedin')?.url || '',
  }))

  const [avatar, setAvatar] = useState(me.avatar || null)
  const [uploading, setUploading] = useState(false)
  const [photoError, setPhotoError] = useState(null)
  const avatarRef = useRef(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const list = (v) => v.split(',').map((x) => x.trim()).filter(Boolean)
  const withProtocol = (v) => {
    const t = (v || '').trim()
    if (!t) return ''
    return /^https?:\/\//i.test(t) ? t : `https://${t}`
  }

  const pickPhoto = async (file) => {
    if (!file) return
    if (!/^image\/(jpeg|jpg|png)$/i.test(file.type)) {
      setPhotoError('Use a JPG or PNG file.')
      return
    }
    setPhotoError(null)
    setUploading(true)
    try {
      const url = await uploadImage(file, me.id)
      setAvatar(url)
    } catch (e) {
      setPhotoError(e.message || 'Could not upload that photo.')
    } finally {
      setUploading(false)
    }
  }

  const save = () => {
    const achievements = form.achievements
      .split('\n')
      .map((row) => row.split('|').map((x) => x.trim()))
      .filter((r) => r[0])
      .map(([title, detail, year]) => ({ title, detail: detail || '', year: year || '' }))
    const existingProjects = new Map((me.projects || []).map((p) => [p.title, p]))
    const projects = form.projects
      .split('\n')
      .map((row) => row.split('|').map((x) => x.trim()))
      .filter((r) => r[0])
      .map(([title, blurb, tags], i) => ({
        title,
        blurb: blurb || '',
        tags: tags ? list(tags) : [],
        // Keep any URL that was already saved, even if the title was reworded.
        url: existingProjects.get(title)?.url ?? me.projects?.[i]?.url ?? '',
      }))
    const education = form.education
      .split('\n')
      .map((row) => row.split('|').map((x) => x.trim()))
      .filter((r) => r[0])
      .map(([school, detail, years]) => ({ school, detail: detail || '', years: years || '' }))

    const otherLinks = (me.links || []).filter((l) => !['github', 'linkedin'].includes(l.label?.toLowerCase()))
    const links = [
      ...otherLinks,
      ...(withProtocol(form.github) ? [{ label: 'GitHub', url: withProtocol(form.github) }] : []),
      ...(withProtocol(form.linkedin) ? [{ label: 'LinkedIn', url: withProtocol(form.linkedin) }] : []),
    ]

    onSave({
      links,
      avatar,
      name: form.name.trim() || me.name,
      handle: form.handle.trim().replace(/^@/, '') || me.handle,
      headline: form.headline,
      bio: form.bio,
      city: form.city,
      age: Number(form.age) || me.age,
      skills: list(form.skills),
      interests: list(form.interests),
      extracurriculars: list(form.extracurriculars),
      funFacts: form.funFacts.split('\n').map((x) => x.trim()).filter(Boolean),
      achievements,
      projects,
      education,
    })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Make this yours" eyebrow="Edit profile" width={680}>
      <div className="avatar-edit">
        <Avatar user={{ ...me, avatar }} size={66} />
        <div className="avatar-edit__text">
          <button className="text-btn" type="button" onClick={() => avatarRef.current?.click()} disabled={uploading}>
            <ImagePlus size={14} /> {uploading ? 'Uploading…' : avatar ? 'Change photo' : 'Add a photo'}
          </button>
          <span className="mono dim label-xs">JPG or PNG. Cropped square, stored as a JPEG.</span>
          {photoError && <div className="warning">{photoError}</div>}
        </div>
        <input
          ref={avatarRef}
          type="file"
          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
          hidden
          onChange={(e) => {
            pickPhoto(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>

      <div className="form-grid">
        <Field label="Name">
          <input className="input" value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Handle">
          <input className="input" value={form.handle} onChange={set('handle')} />
        </Field>
        <Field label="City">
          <input className="input" value={form.city} onChange={set('city')} />
        </Field>
        <Field label="Age">
          <input className="input" type="number" min="13" max="19" value={form.age} onChange={set('age')} />
        </Field>
      </div>
      <Field label="Headline" hint="one line, no job titles">
        <input className="input" value={form.headline} onChange={set('headline')} maxLength={90} />
      </Field>
      <Field label="Bio">
        <textarea className="textarea" value={form.bio} onChange={set('bio')} rows={4} maxLength={280} />
      </Field>
      <div className="form-grid">
        <Field label="GitHub" hint="username or full URL">
          <input className="input" value={form.github} onChange={set('github')} placeholder="github.com/you" spellCheck={false} />
        </Field>
        <Field label="LinkedIn" hint="profile URL">
          <input className="input" value={form.linkedin} onChange={set('linkedin')} placeholder="linkedin.com/in/you" spellCheck={false} />
        </Field>
      </div>
      <Field label="Skills" hint="comma separated">
        <input className="input" value={form.skills} onChange={set('skills')} />
      </Field>
      <Field label="Interests" hint="what you are actually curious about">
        <input className="input" value={form.interests} onChange={set('interests')} />
      </Field>
      <Field label="Extracurriculars" hint="comma separated">
        <input className="input" value={form.extracurriculars} onChange={set('extracurriculars')} />
      </Field>
      <Field label="Achievements" hint="one per line — title | detail | year">
        <textarea className="textarea" value={form.achievements} onChange={set('achievements')} rows={3} />
      </Field>
      <Field label="Projects" hint="one per line — title | what it is | tags">
        <textarea className="textarea" value={form.projects} onChange={set('projects')} rows={3} />
      </Field>
      <Field label="Education" hint="one per line — school | grade/subject | years">
        <textarea className="textarea" value={form.education} onChange={set('education')} rows={2} />
      </Field>
      <Field label="Off the record" hint="one per line, the unserious facts">
        <textarea className="textarea" value={form.funFacts} onChange={set('funFacts')} rows={3} />
      </Field>
      <div className="modal__foot">
        <span className="mono dim">Nobody sees what you do not save.</span>
        <div className="row">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Save profile
          </Button>
        </div>
      </div>
    </Modal>
  )
}
