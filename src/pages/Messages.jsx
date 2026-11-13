import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, CheckCheck, ImagePlus, MessageSquarePlus, Search, Send, X } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Button, Empty, Modal, Pill } from '../components/ui'
import { clock, timeAgo } from '../lib/utils'


export default function Messages() {
  const { state, user, me, sendMessage, markRead, acceptConversation, declineConversation, startDirect, createGroup } =
    useStore()
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [tab, setTab] = useState('inbox')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [attachment, setAttachment] = useState(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [mode, setMode] = useState('dm')
  const [groupName, setGroupName] = useState('')
  const [picked, setPicked] = useState([])
  const fileRef = useRef(null)
  const scrollRef = useRef(null)

  const conversations = state.conversations
  const inbox = useMemo(
    () =>
      conversations
        .filter((c) => c.status === 'inbox')
        .sort((a, b) => {
          const at = a.messages.at(-1)?.createdAt || ''
          const bt = b.messages.at(-1)?.createdAt || ''
          return new Date(bt) - new Date(at)
        }),
    [conversations],
  )
  const requests = conversations.filter((c) => c.status === 'request')
  const list = tab === 'inbox' ? inbox : requests
  const filtered = list.filter((c) => {
    const q = query.toLowerCase().trim()
    if (!q) return true
    return titleFor(c).toLowerCase().includes(q)
  })
  const active = conversations.find((c) => c.id === id)
  const activeMembers = active ? active.memberIds.map(user) : []
  const other = active?.type === 'dm' ? active.memberIds.find((m) => m !== me.id) : null

  useEffect(() => {
    const to = params.get('to')
    if (!to) return
    let alive = true
    ;(async () => {
      const convId = await startDirect(to)
      if (!alive) return
      setParams({}, { replace: true })
      if (convId) navigate(`/messages/${convId}`, { replace: true })
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  useEffect(() => {
    if (active) markRead(active.id)
  }, [active?.id, active?.messages.length]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [active?.messages.length, active?.id])

  function titleFor(conv) {
    if (conv.type === 'group') return conv.name
    const otherId = conv.memberIds.find((m) => m !== me.id)
    return user(otherId)?.name || 'Unknown'
  }

  function peopleFor(conv) {
    return conv.memberIds.filter((m) => m !== me.id).map(user)
  }

  const send = async () => {
    if (!draft.trim() && !attachment) return
    const image = attachment?.file || null
    const text = draft
    setDraft('')
    setAttachment(null)
    await sendMessage(active.id, text, image)
  }

  const attach = (file) => {
    if (!file) return
    setAttachment({ file, url: URL.createObjectURL(file) })
  }

  const togglePick = (uid) =>
    setPicked((prev) => (prev.includes(uid) ? prev.filter((p) => p !== uid) : [...prev, uid]))

  const create = async () => {
    if (picked.length === 0) return
    const convId = picked.length > 1 ? await createGroup(groupName, picked) : await startDirect(picked[0])
    setPickerOpen(false)
    setPicked([])
    setGroupName('')
    setMode('dm')
    if (convId) navigate(`/messages/${convId}`)
  }

  return (
    <div className="dms">
      <aside className={`dms__list ${active ? 'is-hidden-mobile' : ''}`}>
        <div className="dms__head">
          <h1 className="dms__title">Messages</h1>
          <button className="icon-btn" onClick={() => setPickerOpen(true)} aria-label="New message">
            <MessageSquarePlus size={17} />
          </button>
        </div>

        <div className="dms__tabs">
          <Pill active={tab === 'inbox'} onClick={() => setTab('inbox')}>
            Inbox
          </Pill>
          <Pill active={tab === 'requests'} onClick={() => setTab('requests')}>
            Requests {requests.length > 0 && <em>{requests.length}</em>}
          </Pill>
        </div>

        <label className="search search--full">
          <Search size={14} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" aria-label="Search conversations" />
        </label>

        <div className="dms__scroll">
          {filtered.map((c) => {
            const last = c.messages.at(-1)
            const members = peopleFor(c)
            return (
              <Link key={c.id} to={`/messages/${c.id}`} className={`conv ${active?.id === c.id ? 'is-active' : ''}`}>
                {c.type === 'group' ? (
                  <span className="conv__stack">
                    {members.slice(0, 2).map((m) => (
                      <Avatar key={m.id} user={m} size={30} />
                    ))}
                  </span>
                ) : (
                  <Avatar user={members[0]} size={38} status />
                )}
                <span className="conv__text">
                  <span className="conv__row">
                    <strong>{titleFor(c)}</strong>
                    {last && <span className="mono dim">{timeAgo(last.createdAt)}</span>}
                  </span>
                  <span className="conv__preview">
                    {c.type === 'group' && last ? `${user(last.authorId)?.name.split(' ')[0]}: ` : ''}
                    {last ? last.body || 'Photo' : 'No messages yet'}
                  </span>
                </span>
                {c.unread > 0 && <span className="conv__unread">{c.unread}</span>}
              </Link>
            )
          })}
          {filtered.length === 0 && (
            <p className="dim small center dms__empty">
              {tab === 'requests' ? 'No pending requests. Good.' : 'No conversations yet.'}
            </p>
          )}
        </div>
        <p className="mono dim dms__foot">No typing indicators. Nobody needs that pressure.</p>
      </aside>

      <section className={`dms__thread ${active ? '' : 'dms__thread--empty'}`}>
        {!active && (
          <div className="dms__placeholder">
            <Empty title="Pick a conversation">
              Or start one from someone's profile. Messages from people outside your circle arrive as requests.
            </Empty>
          </div>
        )}

        {active && (
          <>
            <header className="thread__head">
              <button className="icon-btn dms__back" onClick={() => navigate('/messages')} aria-label="Back">
                <X size={16} />
              </button>
              {active.type === 'group' ? (
                <span className="conv__stack conv__stack--head">
                  {activeMembers.slice(0, 3).map((m) => (
                    <Avatar key={m.id} user={m} size={30} />
                  ))}
                </span>
              ) : (
                <Avatar user={other ? user(other) : me} size={36} status />
              )}
              <div className="thread__id">
                <strong>{titleFor(active)}</strong>
                <span className="mono dim">
                  {active.type === 'group'
                    ? `${active.memberIds.length} members · ${activeMembers
                        .slice(1, 4)
                        .map((m) => m.name.split(' ')[0])
                        .join(', ')}`
                    : other
                      ? `${user(other).status === 'online' ? 'online now' : user(other).status === 'away' ? 'away' : 'last seen recently'} · ${user(other).city}`
                      : ''}
                </span>
              </div>
              {other && (
                <Link to={`/u/${other}`} className="text-btn thread__profile">
                  Profile
                </Link>
              )}
            </header>

            {active.status === 'request' && active.requestedBy !== me.id && (
              <div className="request-bar">
                <div>
                  <strong>Message request.</strong>
                  <span className="dim"> They are outside your circle until you accept.</span>
                </div>
                <div className="row">
                  <Button size="sm" variant="primary" onClick={() => acceptConversation(active.id)}>
                    Accept
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => declineConversation(active.id)}>
                    Decline
                  </Button>
                </div>
              </div>
            )}
            {active.status === 'request' && active.requestedBy === me.id && (
              <div className="request-bar request-bar--sent">
                <div>
                  <strong>Request sent.</strong>
                  <span className="dim"> They will see it in their requests. No read receipt until they accept.</span>
                </div>
              </div>
            )}

            <div className="thread__scroll" ref={scrollRef}>
              {active.messages.length === 0 && (
                <p className="dim mono center thread__start">This is the start of something. Say something specific.</p>
              )}
              {active.messages.map((m, i) => {
                const mine = m.authorId === me.id
                const author = user(m.authorId)
                const others = active.memberIds.filter((x) => x !== me.id)
                const seen = others.length > 0 && others.every((x) => m.readBy.includes(x))
                const prev = active.messages[i - 1]
                const grouped = prev && prev.authorId === m.authorId && new Date(m.createdAt) - new Date(prev.createdAt) < 5 * 60000
                return (
                  <div key={m.id} className={`bubble-row ${mine ? 'is-mine' : ''} ${grouped ? 'is-grouped' : ''}`}>
                    {!mine && !grouped ? <Avatar user={author} size={26} /> : <span className="bubble-gap" />}
                    <div className="bubble-col">
                      {!mine && !grouped && active.type === 'group' && (
                        <span className="bubble-author">{author.name.split(' ')[0]}</span>
                      )}
                      <div className={`bubble ${mine ? 'bubble--mine' : ''}`}>
                        {m.image && <img src={m.image} alt="Shared attachment" className="bubble__img" />}
                        {m.body && <p>{m.body}</p>}
                      </div>
                      <div className={`bubble-meta mono ${mine ? 'is-mine' : ''}`}>
                        {clock(m.createdAt)}
                        {mine && (
                          <span className={seen ? 'receipt is-seen' : 'receipt'}>
                            {seen ? <CheckCheck size={12} /> : <Check size={12} />}
                            {seen ? 'Seen' : 'Sent'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {attachment && (
              <div className="attach-preview">
                <img src={attachment.url} alt="Attachment preview" />
                <button className="icon-btn" onClick={() => setAttachment(null)} aria-label="Remove attachment">
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="thread__composer">
              <button className="icon-btn" onClick={() => fileRef.current?.click()} aria-label="Attach image">
                <ImagePlus size={17} />
              </button>
              <input type="file" accept="image/*" ref={fileRef} hidden onChange={(e) => attach(e.target.files?.[0])} />
              <input
                className="input input--bare"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && send()}
                placeholder="Write something worth reading…"
                maxLength={1000}
              />
              <button
                className="icon-btn icon-btn--solid"
                onClick={send}
                disabled={!draft.trim() && !attachment}
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </div>
          </>
        )}
      </section>

      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="Start a conversation" eyebrow="New message">
        <div className="segmented">
          <button className={`seg ${mode === 'dm' ? 'is-active' : ''}`} onClick={() => setMode('dm')}>
            Direct
          </button>
          <button className={`seg ${mode === 'group' ? 'is-active' : ''}`} onClick={() => setMode('group')}>
            Group
          </button>
        </div>
        {mode === 'group' && (
          <label className="field">
            <span className="field__label">Group name</span>
            <input className="input" value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Rooftop radio club" />
          </label>
        )}
        <div className="picker">
          {state.users
            .filter((u) => u.id !== me.id)
            .map((u) => (
              <button
                key={u.id}
                className={`picker__row ${picked.includes(u.id) ? 'is-picked' : ''}`}
                onClick={() => (mode === 'group' ? togglePick(u.id) : setPicked([u.id]))}
              >
                <Avatar user={u} size={32} status />
                <span className="picker__name">
                  <strong>{u.name}</strong>
                  <em>{u.headline}</em>
                </span>
                {picked.includes(u.id) && <Check size={15} />}
              </button>
            ))}
        </div>
        <div className="modal__foot">
          <span className="mono dim">{mode === 'group' ? 'Select two or more people' : 'Pick one person'}</span>
          <Button variant="primary" onClick={create} disabled={picked.length === 0 || (mode === 'group' && picked.length < 2)}>
            Open conversation
          </Button>
        </div>
      </Modal>
    </div>
  )
}
