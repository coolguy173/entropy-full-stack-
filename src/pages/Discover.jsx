import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Compass, RefreshCw, X } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Button, Empty, PageHead, StarBorder, Tag } from '../components/ui'

export default function Discover() {
  const { state, user, matchAction, acceptIncoming, me } = useStore()
  const pending = useMemo(() => state.suggestions || [], [state.suggestions])
  const [index, setIndex] = useState(0)
  const [note, setNote] = useState('')
  const [incomingIndex, setIncomingIndex] = useState(0)

  const current = pending[index]
  const person = current ? user(current.userId) : null
  const accepted = state.matches.filter((m) => m.state === 'accepted')
  const incoming = state.incoming[incomingIndex]

  const accept = () => {
    matchAction(current.userId, 'accepted')
    setNote('')
    setIndex((i) => Math.min(i, Math.max(0, pending.length - 2)))
  }

  const pass = () => {
    matchAction(current.userId, 'declined')
    setNote('')
    setIndex((i) => Math.min(i, Math.max(0, pending.length - 2)))
  }

  return (
    <>
      <PageHead
        eyebrow="Discovery"
        title="Find your people"
        sub="No swipe deck, no streaks. One introduction at a time, with a reason attached. Accept if you would actually work on something together."
        action={
          <div className="counter mono">
            {Math.min(index + 1, pending.length)} / {pending.length} intros left
          </div>
        }
      />

      <div className="discover-grid">
        <div className="discover-main">
          {person ? (
            <article className="match card">
              <div className="match__top">
                <div className="match__who">
                  <Avatar user={person} size={62} status />
                  <div>
                    <h2 className="match__name">{person.name}</h2>
                    <div className="mono dim">
                      @{person.handle} · {person.age} · {person.city}
                    </div>
                    <p className="match__headline">{person.headline}</p>
                  </div>
                </div>
                <div className="match__score" title="Overlap across skills and interests">
                  <strong>{overlap(me, person)}%</strong>
                  <span>overlap</span>
                </div>
              </div>

              <div className="match__reason">
                <div className="eyebrow">
                  <Compass size={12} /> Why we put you two in a room
                </div>
                <p>{current.reason}</p>
              </div>

              <div className="match__row">
                <div>
                  <div className="mono dim label-xs">Shared ground</div>
                  <div className="chips">
                    {(current.shared || []).map((s) => (
                      <Tag key={s}>{s}</Tag>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mono dim label-xs">Working on</div>
                  <div className="chips">
                    {(person.projects || []).slice(0, 2).map((p) => (
                      <Tag key={p.title}>{p.title}</Tag>
                    ))}
                  </div>
                </div>
              </div>

              <p className="match__bio">{person.bio}</p>

              <label className="field">
                <span className="field__label">
                  Add a note <span className="field__hint">optional — one honest sentence</span>
                </span>
                <input
                  className="input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="I read your foldbook post. Want to compare notes on caching?"
                  maxLength={160}
                />
              </label>

              <div className="match__actions">
                <Button variant="outline" onClick={pass}>
                  <X size={15} /> Not this one
                </Button>
                <Link to={`/u/${person.id}`} className="btn btn--ghost">
                  Read the full profile
                </Link>
                <StarBorder onClick={accept}>
                  <Check size={15} /> Invite to collaborate
                </StarBorder>
              </div>
              <p className="match__fine dim mono">Invites expire in 14 days. Silence is a fine answer.</p>
            </article>
          ) : (
            <div className="card card--pad-lg">
              <Empty title="No more introductions today">
                We send a small number of these so they stay worth reading. Come back tomorrow, or browse profiles
                directly.
              </Empty>
              <div className="center row">
                <Button variant="outline" onClick={() => setIndex(0)}>
                  <RefreshCw size={14} /> Look again
                </Button>
                <Link to="/communities" className="btn btn--primary">
                  Browse communities <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          )}

          {incoming && (
            <article className="incoming card">
              <div className="eyebrow">Someone wants to work with you</div>
              <div className="incoming__body">
                <Avatar user={user(incoming.userId)} size={46} status />
                <div>
                  <strong>{user(incoming.userId).name}</strong>
                  <span className="mono dim">
                    {' '}
                    · {user(incoming.userId).age} · {user(incoming.userId).city}
                  </span>
                  <p>{incoming.note}</p>
                </div>
              </div>
              <div className="row">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    acceptIncoming(incoming.userId, true)
                    setIncomingIndex(0)
                  }}
                >
                  Accept
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    acceptIncoming(incoming.userId, false)
                    setIncomingIndex(0)
                  }}
                >
                  Decline politely
                </Button>
              </div>
            </article>
          )}
        </div>

        <aside className="discover-side">
          <section className="side-block">
            <div className="rail__label">Your circle</div>
            {accepted.length === 0 && <p className="dim small">Nobody yet. That is fine — one good collaborator beats ten.</p>}
            {accepted.map((m) => {
              const u = user(m.userId)
              return (
                <div key={u.id} className="circle-row">
                  <Link to={`/u/${u.id}`} className="circle-row__name">
                    <Avatar user={u} size={30} status />
                    <span>
                      <strong>{u.name}</strong>
                      <em>{m.shared?.[0] || 'collaborator'}</em>
                    </span>
                  </Link>
                  <Link to={`/messages?to=${u.id}`} className="text-btn">
                    Message
                  </Link>
                </div>
              )
            })}
          </section>

          <section className="side-block">
            <div className="rail__label">How matching works</div>
            <ol className="how">
              <li>We compare what you are learning, not who you know.</li>
              <li>One overlap is not enough — we look for complementary gaps.</li>
              <li>Every introduction carries a reason. No reason, no intro.</li>
              <li>Declining is silent and permanent. Nobody is told.</li>
            </ol>
          </section>

          <section className="side-block side-block--accent">
            <div className="rail__label">Open call</div>
            <p className="small">
              {state.users.length} people are here this week, across {new Set(state.users.map((u) => u.city)).size} cities.
            </p>
            <Link to="/arena" className="text-btn">
              See what they are arguing about →
            </Link>
          </section>
        </aside>
      </div>
    </>
  )
}

function overlap(a, b) {
  if (!a || !b) return 0
  const mine = [...a.skills, ...a.interests].map((s) => s.toLowerCase())
  const theirs = [...b.skills, ...b.interests].map((s) => s.toLowerCase())
  const shared = mine.filter((s) => theirs.includes(s)).length
  const base = 34 + shared * 9
  return Math.min(96, base)
}
