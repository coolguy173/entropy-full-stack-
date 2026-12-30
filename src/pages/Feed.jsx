import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ImagePlus, Search, Sparkles, X } from 'lucide-react'
import { useStore } from '../store'
import PostCard from '../components/PostCard'
import { Avatar, Empty, PageHead, Pill, StarBorder, Tag } from '../components/ui'
import { rankFeedPosts } from '../lib/recommendations'

const filters = [
  { value: 'all', label: 'Everything' },
  { value: 'thought', label: 'Thoughts' },
  { value: 'discovery', label: 'Discoveries' },
  { value: 'question', label: 'Questions' },
  { value: 'opinion', label: 'Opinions' },
]

export default function Feed() {
  const { state, me, addPost, matchAction } = useStore()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState(() => params.get('tag') || '')
  const [sort, setSort] = useState('for-you')
  const [body, setBody] = useState('')
  const [tags, setTags] = useState('')
  const [kind, setKind] = useState('thought')
  const [image, setImage] = useState(null)
  const [posting, setPosting] = useState(false)
  const fileRef = useRef(null)

  const posts = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matching = state.posts.filter((p) => {
      if (filter !== 'all' && p.kind !== filter) return false
      if (!q) return true
      return p.body.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q))
    })
    return sort === 'recent' ? matching : rankFeedPosts(matching, { me, matches: state.matches })
  }, [state.posts, state.matches, filter, query, sort, me])

  useEffect(() => {
    const tag = params.get('tag') || ''
    if (tag) setQuery(tag)
  }, [params])

  const trending = useMemo(() => {
    const counts = new Map()
    state.posts.forEach((p) => p.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)))
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  }, [state.posts])

  const suggested = (state.suggestions || []).slice(0, 2)

  const publish = async () => {
    if (!body.trim() && !image) return
    setPosting(true)
    await addPost({
      kind,
      body,
      tags: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 4),
      imageFile: image?.file,
    })
    setPosting(false)
    setBody('')
    setTags('')
    setImage(null)
  }

  return (
    <div className="feed-layout">
      <div className="feed-main">
        <PageHead
          eyebrow="Today on entropy"
          title="The feed"
          sub="Thoughts, findings and open questions from teenagers who are paying attention."
        />

        <section className="composer card">
          <div className="composer__top">
            <Avatar user={me} size={36} />
            <textarea
              className="composer__input"
              placeholder="What are you thinking about, building, or stuck on?"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={900}
              rows={body ? 4 : 2}
            />
          </div>
          {image && (
            <div className="compose-image compose-image--inline">
              <img src={image.url} alt="Attachment preview" />
              <button className="icon-btn icon-btn--sm" onClick={() => setImage(null)} aria-label="Remove image">
                <X size={13} />
              </button>
            </div>
          )}
          <div className="composer__foot">
            <div className="composer__kinds">
              {['thought', 'discovery', 'question', 'opinion'].map((k) => (
                <Pill key={k} active={kind === k} onClick={() => setKind(k)}>
                  {k}
                </Pill>
              ))}
            </div>
            <div className="composer__right">
              <button className="icon-btn icon-btn--sm" onClick={() => fileRef.current?.click()} aria-label="Add an image" title="Add an image">
                <ImagePlus size={15} />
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
              <input
                className="composer__tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="#tags"
                aria-label="Tags"
              />
              <StarBorder onClick={publish} disabled={(!body.trim() && !image) || posting} className={(!body.trim() && !image) || posting ? 'is-disabled' : ''}>
                {posting ? 'Posting…' : 'Post'}
              </StarBorder>
            </div>
          </div>
        </section>

        <div className="feed-toolbar">
          <div className="feed-toolbar__pills">
            <Pill active={sort === 'for-you'} onClick={() => setSort('for-you')}>
              For you
            </Pill>
            <Pill active={sort === 'recent'} onClick={() => setSort('recent')}>
              Recent
            </Pill>
            {filters.map((f) => (
              <Pill key={f.value} active={filter === f.value} onClick={() => setFilter(f.value)}>
                {f.label}
              </Pill>
            ))}
          </div>
          <label className="search">
            <Search size={15} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the feed" aria-label="Search the feed" />
          </label>
        </div>

        <div className="feed-list">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
          {posts.length === 0 && <Empty title="Nothing here yet">Try a different filter, or post the thing you are thinking about.</Empty>}
        </div>
      </div>

      <aside className="rail">
        <section className="rail__block">
          <div className="rail__label">
            <Sparkles size={13} /> In the room
          </div>
          <div className="rail__tags">
            {trending.map(([t, n]) => (
              <Tag key={t} onClick={() => setQuery(t)}>
                #{t} <em>{n}</em>
              </Tag>
            ))}
          </div>
        </section>

        <section className="rail__block">
          <div className="rail__label">People you might build with</div>
          <div className="rail__people">
            {suggested.length === 0 && <p className="dim small">Nobody new to introduce right now. Invite a friend and they will appear here.</p>}
            {suggested.map((m) => {
              const u = state.users.find((x) => x.id === m.userId)
              if (!u) return null
              return (
                <div key={m.userId} className="rail__person">
                  <Link to={`/u/${u.id}`} className="rail__person-head">
                    <Avatar user={u} size={34} status />
                    <span>
                      <strong>{u.name}</strong>
                      <em>
                        {u.age} · {u.city}
                      </em>
                    </span>
                  </Link>
                  <p className="rail__person-line">{u.headline}</p>
                  <div className="row">
                    <button className="text-btn" onClick={() => matchAction(u.id, 'accepted')}>
                      Invite
                    </button>
                    <Link className="text-btn text-btn--quiet" to={`/u/${u.id}`}>
                      Read profile
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="rail__block rail__block--quiet">
          <div className="rail__label">House rule</div>
          <p className="small">
            No follower counts, no streaks, no infinite scroll. If you close this tab, you have not lost anything.
          </p>
          <Link to="/arena" className="text-btn">
            Go argue about something instead →
          </Link>
        </section>

        <section className="rail__block">
          <div className="rail__label">Recently joined</div>
          <div className="rail__joined">
            {state.users
              .filter((u) => !u.isSeed)
              .slice(-3)
              .reverse()
              .map((u) => (
                <Link key={u.id} to={`/u/${u.id}`} className="rail__joined-row">
                  <Avatar user={u} size={26} />
                  <span>{u.name}</span>
                  <span className="mono dim">{u.city}</span>
                </Link>
              ))}
            {state.users.filter((u) => !u.isSeed).length === 0 && <p className="dim small">You are the first real member here.</p>}
          </div>
        </section>

        <p className="rail__stamp mono">entropy / est. 2026 / your feed, thoughtfully ranked</p>
      </aside>
    </div>
  )
}
