import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowBigUp, MessageCircle, Share2, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { Avatar } from './ui'
import { timeAgo } from '../lib/utils'

const kinds = {
  thought: { label: 'Thought', className: 'k-thought' },
  discovery: { label: 'Discovery', className: 'k-discovery' },
  question: { label: 'Question', className: 'k-question' },
  opinion: { label: 'Opinion', className: 'k-opinion' },
}

export default function PostCard({ post, showAuthor = true }) {
  const { user, toggleVote, addComment, notify, me, deletePost } = useStore()
  const author = user(post.authorId)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [copied, setCopied] = useState(false)
  const kind = kinds[post.kind] || kinds.thought

  const comment = () => {
    if (!draft.trim()) return
    addComment(post.id, draft)
    setDraft('')
    setOpen(true)
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/u/${post.authorId}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      notify('Could not copy the link', 'warn')
    }
  }

  return (
    <article className="post">
      <header className="post__head">
        {showAuthor ? (
          <>
            <Link to={`/u/${author.id}`} className="post__author">
              <Avatar user={author} size={36} />
              <span>
                <strong>
                  {author.name}
                  {author.isMod && <span className="mod-badge mod-badge--sm">MOD</span>}
                </strong>
                <em>
                  @{author.handle} · {author.city}
                </em>
              </span>
            </Link>
          </>
        ) : (
          <span className="post__author post__author--flat">
            <Avatar user={author} size={36} />
            <span>
              <strong>
                {author.name}
                {author.isMod && <span className="mod-badge mod-badge--sm">MOD</span>}
              </strong>
              <em>@{author.handle}</em>
            </span>
          </span>
        )}
        <div className="post__headright">
          <span className={`kind ${kind.className}`}>{kind.label}</span>
          <span className="mono dim">{timeAgo(post.createdAt)}</span>
          {me?.isMod && (
            <button
              className="icon-btn icon-btn--sm"
              aria-label="Remove this post"
              title="Moderator: remove post"
              onClick={() => {
                if (window.confirm('Remove this post for everyone?')) deletePost(post.id)
              }}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </header>

      {post.image && (
        <div className="post__image">
          <img src={post.image} alt="Attached to this post" loading="lazy" />
        </div>
      )}

      {post.body && <p className="post__body">{post.body}</p>}

      {post.tags?.length > 0 && (
        <div className="post__tags">
          {post.tags.map((t) => (
            <Link key={t} to={`/?tag=${encodeURIComponent(t)}`} className="tag" onClick={(e) => e.stopPropagation()}>
              #{t}
            </Link>
          ))}
        </div>
      )}

      <footer className="post__actions">
        <button className={`act ${post.voted ? 'is-on' : ''}`} onClick={() => toggleVote(post.id)} aria-pressed={post.voted}>
          <ArrowBigUp size={17} strokeWidth={1.8} />
          <span>{post.upvotes}</span>
        </button>
        <button className={`act ${open ? 'is-on' : ''}`} onClick={() => setOpen((v) => !v)}>
          <MessageCircle size={16} strokeWidth={1.8} />
          <span>{post.comments.length || 'Reply'}</span>
        </button>
        <button className="act" onClick={share}>
          <Share2 size={15} strokeWidth={1.8} />
          <span>{copied ? 'Copied' : 'Share'}</span>
        </button>
      </footer>

      {open && (
        <div className="post__comments">
          {post.comments.length === 0 && <p className="dim mono comment-empty">No replies yet. Be the first, be specific.</p>}
          {post.comments.map((c) => {
            const cu = user(c.authorId)
            return (
              <div key={c.id} className="comment">
                <Avatar user={cu} size={26} />
                <div>
                  <div className="comment__meta">
                    <Link to={`/u/${cu.id}`}>
                      <strong>{cu.name}</strong>
                    </Link>
                    <span className="mono dim">{timeAgo(c.createdAt)}</span>
                  </div>
                  <p>{c.body}</p>
                </div>
              </div>
            )
          })}
          <div className="comment__form">
            <Avatar user={me} size={26} />
            <input
              className="input input--bare"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && comment()}
              placeholder="Add a reply…"
              maxLength={400}
            />
            <button className="text-btn" onClick={comment} disabled={!draft.trim()}>
              Send
            </button>
          </div>
        </div>
      )}
    </article>
  )
}
