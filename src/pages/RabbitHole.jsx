import { useState } from 'react'
import { ArrowUpRight, BookOpen, Compass, Loader2, RotateCcw, Search } from 'lucide-react'
import { PageHead, StarBorder } from '../components/ui'
import { rabbitHoleShelf } from '../data/games'

async function fetchRandom() {
  const res = await fetch('https://en.wikipedia.org/api/rest_v1/page/random/summary', {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error('Wikipedia did not answer')
  const d = await res.json()
  return {
    title: d.title,
    extract: d.extract,
    url: d.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(d.title)}`,
    thumb: d.thumbnail?.source || '',
    source: 'wikipedia',
  }
}

async function fetchPage(title) {
  const res = await fetch(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}?redirect=true`,
    { headers: { Accept: 'application/json' } },
  )
  if (!res.ok) throw new Error('Could not open that page')
  const d = await res.json()
  return {
    title: d.title,
    extract: d.extract,
    url: d.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(d.title)}`,
    thumb: d.thumbnail?.source || '',
    source: 'wikipedia',
  }
}

async function searchWiki(q) {
  const res = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&list=search&srlimit=5&srsearch=${encodeURIComponent(q)}`,
  )
  if (!res.ok) throw new Error('Search failed')
  const d = await res.json()
  return (d.query?.search || []).map((s) => s.title)
}

export default function RabbitHole() {
  const [article, setArticle] = useState(rabbitHoleShelf[0])
  const [trail, setTrail] = useState([rabbitHoleShelf[0].title])
  const [loading, setLoading] = useState(false)
  const [offline, setOffline] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)

  const drop = async () => {
    setLoading(true)
    setResults(null)
    try {
      const next = await fetchRandom()
      setArticle(next)
      setTrail((t) => [next.title, ...t].slice(0, 8))
      setOffline(false)
    } catch {
      const fallback = rabbitHoleShelf[Math.floor(Math.random() * rabbitHoleShelf.length)]
      setArticle(fallback)
      setTrail((t) => [fallback.title, ...t].slice(0, 8))
      setOffline(true)
    } finally {
      setLoading(false)
    }
  }

  const open = async (title) => {
    setLoading(true)
    try {
      const next = await fetchPage(title)
      setArticle(next)
      setTrail((t) => [next.title, ...t.filter((x) => x !== next.title)].slice(0, 8))
      setOffline(false)
      setResults(null)
      setQuery('')
    } catch {
      setOffline(true)
    } finally {
      setLoading(false)
    }
  }

  const search = async (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    try {
      const titles = await searchWiki(query)
      setResults(titles)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <PageHead
        eyebrow="Random rabbit hole"
        title="Get deliberately lost"
        sub="One click, one Wikipedia article, no feed to come back to. Learning something useless is still learning something."
        action={
          <StarBorder onClick={drop} speed="4s" className={loading ? 'is-busy' : ''}>
            {loading ? <Loader2 size={15} className="spin" /> : <Compass size={15} />} Drop me somewhere
          </StarBorder>
        }
      />

      <div className="rabbit-grid">
        <article className="rabbit-card">
          <div className="rabbit-card__art">
            {article.thumb ? (
              <img src={article.thumb} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
            ) : (
              <div className="rabbit-card__pattern">
                <span />
                <span />
                <span />
              </div>
            )}
            <div className="rabbit-card__badge mono">{article.source === 'wikipedia' ? 'live from wikipedia' : 'from the shelf'}</div>
          </div>
          <div className="rabbit-card__body">
            <h1>{article.title}</h1>
            <p>{article.extract || 'No summary available for this one. Open it and find out the old-fashioned way.'}</p>
            <div className="rabbit-card__actions">
              <a href={article.url} target="_blank" rel="noreferrer" className="btn btn--primary">
                Read the whole thing <ArrowUpRight size={14} />
              </a>
              <button className="btn btn--ghost" onClick={drop} disabled={loading}>
                <RotateCcw size={14} /> Somewhere else
              </button>
            </div>
            {offline && (
              <p className="mono dim rabbit-offline">
                Wikipedia is not reachable right now, so this is coming from a small shelf we keep offline.
              </p>
            )}
          </div>
        </article>

        <aside className="rabbit-side">
          <section className="side-block">
            <div className="rail__label">
              <Search size={12} /> Start somewhere specific
            </div>
            <form className="row rabbit-search" onSubmit={search}>
              <input
                className="input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. radio telescope"
                aria-label="Search Wikipedia"
              />
              <button className="icon-btn icon-btn--solid" type="submit" aria-label="Search">
                <Search size={14} />
              </button>
            </form>
            {results && (
              <div className="rabbit-results">
                {results.length === 0 && <p className="dim small">Nothing found. Try a plainer word.</p>}
                {results.map((t) => (
                  <button key={t} className="rabbit-result" onClick={() => open(t)}>
                    {t} <ArrowUpRight size={12} />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="side-block">
            <div className="rail__label">
              <BookOpen size={12} /> Your trail
            </div>
            <ol className="trail">
              {trail.map((t, i) => (
                <li key={`${t}-${i}`}>
                  <button onClick={() => open(t)} className={article.title === t ? 'is-current' : ''}>
                    {t}
                  </button>
                </li>
              ))}
            </ol>
            <p className="mono dim trail-note">The trail resets when you close the tab. That is allowed.</p>
          </section>

          <section className="side-block side-block--accent">
            <div className="rail__label">Rabbit hole etiquette</div>
            <p className="small">
              Follow one link, then write down one sentence about what surprised you. Post it to the feed under{' '}
              <span className="mono">#rabbithole</span>. That is the whole assignment.
            </p>
          </section>
        </aside>
      </div>
    </>
  )
}
