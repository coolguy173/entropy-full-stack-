import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowBigUp, ArrowLeft, Gavel, Lock, Plus, ShieldCheck, Swords, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Button, Empty, Field, Modal, PageHead, Pill, StarBorder, Tag } from '../components/ui'
import { timeAgo } from '../lib/utils'
import { arenaAttackWords, debateBlocklist, topicBlocklist } from '../data/games'

function checkText(text, { topic = false } = {}) {
  const lower = ` ${text.toLowerCase()} `
  const profane = debateBlocklist.find((w) => lower.includes(` ${w}`) || lower.includes(`${w} `))
  const attack = arenaAttackWords.find((w) => lower.includes(w))
  const touchy = topic ? topicBlocklist.find((w) => lower.includes(w)) : null
  return { profane, attack, touchy, ok: !profane && !attack && !touchy }
}

export default function Arena() {
  const { state, user } = useStore()
  const { id } = useParams()
  if (id) return <Debate id={id} />
  return <ArenaIndex debates={state.debates} user={user} />
}

function ArenaIndex({ debates, user }) {
  const [tab, setTab] = useState('live')
  const [createOpen, setCreateOpen] = useState(false)
  const list = debates.filter((d) => (tab === 'live' ? d.status === 'live' : d.status === 'closed'))

  return (
    <>
      <PageHead
        eyebrow="The arena"
        title="Argue properly"
        sub="One question, two sides, no usernames to hide behind. Moderated for slurs and personal attacks — not for uncomfortable ideas."
        action={
          <StarBorder onClick={() => setCreateOpen(true)} speed="5.5s">
            <Plus size={15} /> Open a debate
          </StarBorder>
        }
      />

      <div className="arena-rules">
        <div>
          <ShieldCheck size={15} /> <strong>House rules.</strong> Attack the argument, never the person. Swearing ends
          your turn. Topics that turn into identity fights are closed, not refereed.
        </div>
        <div className="mono">moderation: keyword + tone pass, always logged</div>
      </div>

      <div className="feed-toolbar">
        <div className="feed-toolbar__pills">
          <Pill active={tab === 'live'} onClick={() => setTab('live')}>
            Live debates <em>{debates.filter((d) => d.status === 'live').length}</em>
          </Pill>
          <Pill active={tab === 'closed'} onClick={() => setTab('closed')}>
            Archive
          </Pill>
        </div>
      </div>

      <div className="debate-list">
        {list.map((d) => {
          const total = d.votesFor + d.votesAgainst || 1
          const pct = Math.round((d.votesFor / total) * 100)
          return (
            <Link key={d.id} to={`/arena/${d.id}`} className="debate-card">
              <div className="debate-card__top">
                <span className={`status-chip ${d.status === 'live' ? 'is-live' : ''}`}>
                  {d.status === 'live' ? 'live' : <Lock size={11} />} {d.status === 'live' ? 'open' : 'archived'}
                </span>
                <span className="mono dim">{timeAgo(d.createdAt)}</span>
              </div>
              <h2>{d.title}</h2>
              <p className="debate-card__framing">{d.framing}</p>
              <div className="split">
                <div className="split__bar">
                  <span style={{ width: `${pct}%` }} />
                </div>
                <div className="split__legend mono">
                  <span>for {pct}%</span>
                  <span>{100 - pct}% against</span>
                  <span>{d.arguments.length} arguments</span>
                </div>
              </div>
              <div className="debate-card__foot">
                <div className="chips">
                  {d.tags.map((t) => (
                    <Tag key={t}>#{t}</Tag>
                  ))}
                </div>
                <div className="avatar-stack">
                  {[...new Set(d.arguments.map((a) => a.authorId))].slice(0, 4).map((uid) => (
                    <Avatar key={uid} user={user(uid)} size={22} />
                  ))}
                </div>
              </div>
            </Link>
          )
        })}
        {list.length === 0 && <Empty title="Nothing on the floor">Open the first debate. Pick something you can be wrong about.</Empty>}
      </div>

      <CreateDebate open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  )
}

function CreateDebate({ open, onClose }) {
  const { createDebate } = useStore()
  const nav = useNavigate()
  const [title, setTitle] = useState('')
  const [framing, setFraming] = useState('')
  const [tags, setTags] = useState('')
  const [warning, setWarning] = useState(null)

  const submit = () => {
    if (title.trim().length < 12) {
      setWarning('Give it a real claim, at least a sentence. "Is AI good" is not a debate.')
      return
    }
    const result = checkText(`${title} ${framing}`, { topic: true })
    if (result.touchy) {
      setWarning(
        'Moderation: that topic opens with identity rather than an argument, which turns into a fight rather than a debate. Try re-framing it around a policy, a design choice or a personal decision.',
      )
      return
    }
    if (!result.ok) {
      setWarning('Moderation: remove the swearing or the personal framing, then post again.')
      return
    }
    const id = createDebate({ title, framing, tags: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 3) })
    setTitle('')
    setFraming('')
    setTags('')
    setWarning(null)
    onClose()
    nav(`/arena/${id}`)
  }

  return (
    <Modal open={open} onClose={onClose} title="Open a debate" eyebrow="The arena" width={600}>
      <Field label="The claim" hint="one sentence, falsifiable, no second person">
        <input
          className="input"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
            setWarning(null)
          }}
          placeholder="Cities should make their centres car-free"
          maxLength={110}
        />
      </Field>
      <Field label="Why it matters" hint="two sentences of context, both sides deserve a fair frame">
        <textarea
          className="textarea"
          value={framing}
          onChange={(e) => {
            setFraming(e.target.value)
            setWarning(null)
          }}
          rows={4}
          placeholder="Who pays the cost, who gets the benefit, and what would change your mind?"
          maxLength={400}
        />
      </Field>
      <Field label="Tags" hint="up to 3">
        <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="cities, climate" />
      </Field>
      {warning && (
        <div className="warning">
          <Gavel size={15} /> {warning}
        </div>
      )}
      <div className="modal__foot">
        <span className="mono dim">Titles pass an automated moderation check.</span>
        <div className="row">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} disabled={!title.trim()}>
            Post to the arena
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function Debate({ id }) {
  const { state, user, me, voteDebate, addArgument, voteArgument, deleteArgument, closeDebate } = useStore()
  const debate = state.debates.find((d) => d.id === id)
  const [side, setSide] = useState('For')
  const [draft, setDraft] = useState('')
  const [warning, setWarning] = useState(null)
  const [filter, setFilter] = useState('all')

  const sorted = useMemo(() => {
    if (!debate) return []
    const list = [...debate.arguments].sort((a, b) => b.votes - a.votes)
    return filter === 'all' ? list : list.filter((a) => a.side === filter)
  }, [debate, filter])

  if (!debate) {
    return (
      <div className="card card--pad-lg">
        <Empty title="Debate not found">It may have been archived by moderation.</Empty>
        <div className="center">
          <Link to="/arena" className="btn btn--outline">
            Back to the arena
          </Link>
        </div>
      </div>
    )
  }

  const total = debate.votesFor + debate.votesAgainst || 1
  const pct = Math.round((debate.votesFor / total) * 100)

  const post = () => {
    const result = checkText(draft)
    if (draft.trim().length < 20) {
      setWarning('One sentence is not an argument. Say what you mean and why.')
      return
    }
    if (!result.ok) {
      setWarning(
        result.profane
          ? 'Moderation: no swearing in the arena. Rewrite the sentence without it.'
          : 'Moderation: that is aimed at a person, not an argument. Make the case instead.',
      )
      return
    }
    addArgument(debate.id, side, draft)
    setDraft('')
    setWarning(null)
  }

  return (
    <>
      <Link to="/arena" className="text-btn text-btn--quiet back-link">
        <ArrowLeft size={14} /> All debates
      </Link>

      <header className="debate-head">
        <div className="debate-head__meta">
          <span className={`status-chip ${debate.status === 'live' ? 'is-live' : ''}`}>
            {debate.status === 'live' ? 'live' : 'archived'}
          </span>
          <span className="mono dim">opened {timeAgo(debate.createdAt)}</span>
          {debate.tags.map((t) => (
            <Tag key={t}>#{t}</Tag>
          ))}
          {me?.isMod && debate.status === 'live' && (
            <button className="text-btn text-btn--quiet" onClick={() => closeDebate(debate.id)}>
              <Lock size={12} /> Archive debate
            </button>
          )}
        </div>
        <h1>{debate.title}</h1>
        <p className="debate-head__framing">{debate.framing}</p>

        <div className="split split--big">
          <div className="split__bar">
            <span style={{ width: `${pct}%` }} />
          </div>
          <div className="split__legend mono">
            <span>
              for {debate.votesFor} · {pct}%
            </span>
            <span>
              against {debate.votesAgainst} · {100 - pct}%
            </span>
            <span>{total} votes</span>
          </div>
        </div>

        {debate.status === 'live' && (
          <div className="vote-row">
            {debate.myVote ? (
              <span className="voted-note mono">
                <Swords size={13} /> You stood with <strong>{debate.myVote}</strong>. Voting is once, no changing sides.
              </span>
            ) : (
              <>
                <span className="mono dim">Where do you stand?</span>
                <Button variant="outline" size="sm" onClick={() => voteDebate(debate.id, 'For')}>
                  For
                </Button>
                <Button variant="outline" size="sm" onClick={() => voteDebate(debate.id, 'Against')}>
                  Against
                </Button>
              </>
            )}
          </div>
        )}
      </header>

      <div className="arena-grid">
        <div className="arena-main">
          <div className="arena-filters">
            {['all', 'For', 'Against'].map((f) => (
              <Pill key={f} active={filter === f} onClick={() => setFilter(f)}>
                {f === 'all' ? 'All arguments' : f} <em>{f === 'all' ? debate.arguments.length : debate.arguments.filter((a) => a.side === f).length}</em>
              </Pill>
            ))}
          </div>

          <div className="arg-list">
            {sorted.map((a) => {
              const u = user(a.authorId)
              return (
                <article key={a.id} className="arg">
                  <div className="arg__side">{a.side === 'For' ? 'FOR' : 'AGAINST'}</div>
                  <div className="arg__body">
                    <div className="arg__head">
                      <Link to={`/u/${u.id}`} className="arg__author">
                        <Avatar user={u} size={26} />
                        <strong>{u.name}</strong>
                        <span className="mono dim">{timeAgo(a.createdAt)}</span>
                      </Link>
                      <div className="row">
                        {me?.isMod && (
                          <button
                            className="icon-btn icon-btn--sm"
                            aria-label="Remove argument"
                            title="Moderator: remove argument"
                            onClick={() => deleteArgument(a.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                        <button className={`act act--small ${a.voted ? 'is-on' : ''}`} onClick={() => voteArgument(debate.id, a.id)}>
                          <ArrowBigUp size={14} /> {a.votes}
                        </button>
                      </div>
                    </div>
                    <p>{a.body}</p>
                  </div>
                </article>
              )
            })}
            {sorted.length === 0 && <Empty title="No arguments on this side yet">Be the first, and be specific.</Empty>}
          </div>
        </div>

        <aside className="arena-side">
          <div className="compose-arg card">
            <div className="rail__label">
              <Gavel size={12} /> Your turn
            </div>
            {debate.status === 'closed' ? (
              <p className="small dim">This debate is archived. You can still read it.</p>
            ) : (
              <>
                <div className="segmented segmented--tight">
                  {['For', 'Against'].map((s) => (
                    <button key={s} className={`seg ${side === s ? 'is-active' : ''}`} onClick={() => setSide(s)}>
                      {s}
                    </button>
                  ))}
                </div>
                <textarea
                  className="textarea"
                  rows={6}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value)
                    setWarning(null)
                  }}
                  placeholder="Make one point, give one reason, concede one thing."
                  maxLength={700}
                />
                <div className="mono dim arg-count">{draft.length}/700</div>
                {warning && (
                  <div className="warning">
                    <ShieldCheck size={15} /> {warning}
                  </div>
                )}
                <Button variant="primary" onClick={post} disabled={!draft.trim()} className="full">
                  Post argument
                </Button>
                <ul className="rules-mini">
                  <li>No swearing, ever.</li>
                  <li>No "you" — address the claim.</li>
                  <li>Steelman before you rebut.</li>
                </ul>
              </>
            )}
          </div>

          <div className="side-block">
            <div className="rail__label">In this thread</div>
            {[...new Set(debate.arguments.map((a) => a.authorId))].slice(0, 6).map((uid) => {
              const u = user(uid)
              return (
                <Link key={uid} to={`/u/${uid}`} className="side-person">
                  <Avatar user={u} size={24} />
                  <span>{u.name}</span>
                  <span className="mono dim">{debate.arguments.filter((a) => a.authorId === uid).length}</span>
                </Link>
              )
            })}
          </div>
        </aside>
      </div>
    </>
  )
}
