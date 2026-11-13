import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Hash, Send, Users } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Button, Empty, PageHead, StarBorder, Tag } from '../components/ui'
import { clock, timeAgo } from '../lib/utils'

export default function Communities() {
  const { state } = useStore()
  const { id } = useParams()

  if (id) return <Room communityId={id} />
  return <CommunityIndex communities={state.communities} />
}

function CommunityIndex({ communities }) {
  const { toggleJoin, state } = useStore()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')

  const list = useMemo(() => {
    const q = query.toLowerCase().trim()
    return communities.filter((c) => {
      if (filter === 'joined' && !c.joined) return false
      if (!q) return true
      return c.name.toLowerCase().includes(q) || c.tags.some((t) => t.includes(q)) || c.blurb.toLowerCase().includes(q)
    })
  }, [communities, filter, query])

  return (
    <>
      <PageHead
        eyebrow="Communities"
        title="Small rooms, good arguments"
        sub="Interest-based rooms instead of one giant public square. Join two, not twelve."
      />
      <div className="comm-toolbar">
        <div className="feed-toolbar__pills">
          <button className={`pill ${filter === 'all' ? 'is-active' : ''}`} onClick={() => setFilter('all')}>
            All rooms
          </button>
          <button className={`pill ${filter === 'joined' ? 'is-active' : ''}`} onClick={() => setFilter('joined')}>
            Mine
          </button>
        </div>
        <input
          className="input input--search"
          placeholder="Find a room"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="comm-grid">
        {list.map((c) => {
          const threads = c.channels.reduce((n, ch) => n + ch.messages.length, 0)
          const last = c.channels
            .flatMap((ch) => ch.messages.map((m) => ({ ...m, channel: ch.name })))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]
          return (
            <article key={c.id} className="comm-card">
              <div className="comm-card__head">
                <div>
                  <h3>
                    <Link to={`/communities/${c.id}`}>{c.name}</Link>
                  </h3>
                  <div className="mono dim">
                    <Users size={11} /> {c.memberCount} members · {c.channels.length} channels
                  </div>
                </div>
                <button className={`mini-toggle ${c.joined ? 'is-on' : ''}`} onClick={() => toggleJoin(c.id)}>
                  {c.joined ? 'Joined' : 'Join'}
                </button>
              </div>
              <p>{c.blurb}</p>
              <div className="chips">
                {c.tags.map((t) => (
                  <Tag key={t}>#{t}</Tag>
                ))}
              </div>
              {last && (
                <div className="comm-card__last">
                  <span className="mono dim">#{last.channel}</span>
                  <span className="comm-card__snippet">{last.body}</span>
                  <span className="mono dim">{timeAgo(last.createdAt)}</span>
                </div>
              )}
              <div className="comm-card__foot">
                <span className="mono dim">{threads} messages this week</span>
                <Link to={`/communities/${c.id}`} className="text-btn">
                  Enter room →
                </Link>
              </div>
            </article>
          )
        })}
        {list.length === 0 && <Empty title="No rooms match that">Try a broader word, or start one from your profile.</Empty>}
      </div>
      <p className="mono dim center make-note">
        {state.communities.length} rooms open · rooms over 500 members get split, not featured
      </p>
    </>
  )
}

function Room({ communityId }) {
  const { state, user, sendChannelMessage, toggleJoin, me } = useStore()
  const nav = useNavigate()
  const community = state.communities.find((c) => c.id === communityId)
  const [channelId, setChannelId] = useState(community?.channels[0]?.id)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (community && !community.channels.some((c) => c.id === channelId)) {
      setChannelId(community.channels[0]?.id)
    }
  }, [community, channelId])

  const channel = community?.channels.find((c) => c.id === channelId)

  useEffect(() => {
    const el = document.getElementById('channel-scroll')
    if (el) el.scrollTop = el.scrollHeight
  }, [channel?.messages.length, channelId])

  if (!community) {
    return (
      <div className="card card--pad-lg">
        <Empty title="This room does not exist">It may have been archived. Try the community index.</Empty>
        <div className="center">
          <Button onClick={() => nav('/communities')}>Back to communities</Button>
        </div>
      </div>
    )
  }

  const send = () => {
    if (!draft.trim()) return
    sendChannelMessage(community.id, channelId, draft)
    setDraft('')
  }

  return (
    <div className="room">
      <div className="room__head">
        <Link to="/communities" className="text-btn text-btn--quiet">
          <ArrowLeft size={14} /> All rooms
        </Link>
        <div className="room__title">
          <h1>{community.name}</h1>
          <div className="mono dim">
            {community.memberCount} members · {community.tags.map((t) => `#${t}`).join(' ')}
          </div>
        </div>
        <StarBorder className="room__join" onClick={() => toggleJoin(community.id)} speed="6s">
          {community.joined ? 'Leave room' : 'Join room'}
        </StarBorder>
      </div>

      <div className="room__body">
        <aside className="room__channels">
          <div className="mono dim room__label">Channels</div>
          {community.channels.map((ch) => (
            <button
              key={ch.id}
              className={`channel ${ch.id === channelId ? 'is-active' : ''}`}
              onClick={() => setChannelId(ch.id)}
            >
              <Hash size={13} /> {ch.name}
              <span className="channel__count">{ch.messages.length}</span>
            </button>
          ))}
          <div className="room__about">
            <div className="mono dim room__label">About</div>
            <p>{community.blurb}</p>
          </div>
        </aside>

        <section className="room__chat">
          <div className="room__chat-head">
            <Hash size={14} /> {channel?.name}
            <span className="mono dim">— be useful, be brief</span>
          </div>
          <div className="room__scroll" id="channel-scroll">
            {channel?.messages.map((m) => {
              const u = user(m.authorId)
              const mine = m.authorId === me.id
              return (
                <div key={m.id} className={`room-msg ${mine ? 'is-mine' : ''}`}>
                  <Avatar user={u} size={32} status />
                  <div className="room-msg__body">
                    <div className="room-msg__meta">
                      <Link to={`/u/${u.id}`}>
                        <strong>{u.name}</strong>
                      </Link>
                      <span className="mono dim">{clock(m.createdAt)}</span>
                    </div>
                    <p>{m.body}</p>
                  </div>
                </div>
              )
            })}
            {(!channel || channel.messages.length === 0) && (
              <p className="dim mono center room__quiet">This channel is quiet. Say the first useful thing.</p>
            )}
          </div>
          <div className="room__composer">
            <input
              className="input input--bare"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder={`Message #${channel?.name || 'channel'}`}
              maxLength={500}
            />
            <button className="icon-btn icon-btn--solid" onClick={send} disabled={!draft.trim()} aria-label="Send message">
              <Send size={15} />
            </button>
          </div>
          {!community.joined && <p className="room__readonly mono">Reading only — join to post.</p>}
        </section>
      </div>
    </div>
  )
}
