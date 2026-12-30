const normalize = (value) => String(value || '').trim().toLowerCase()

const termsFor = (user) =>
  new Set([...(user?.skills || []), ...(user?.interests || [])].map(normalize).filter(Boolean))

export function scorePeople(me, candidate) {
  const mine = termsFor(me)
  const theirs = termsFor(candidate)
  if (!mine.size || !theirs.size) return 0

  let shared = 0
  for (const term of mine) {
    if (theirs.has(term)) shared += 1
  }
  const union = mine.size + theirs.size - shared
  return Math.round((shared / union) * 100)
}

function relevance(post, interests) {
  if (!interests.size) return 0
  const content = ` ${(post.body || '').toLowerCase()} ${(post.tags || []).join(' ').toLowerCase()} `
    .replace(/[^a-z0-9+#]+/g, ' ')
    .trim()
  let matches = 0
  for (const interest of interests) {
    const term = interest.replace(/[^a-z0-9+#]+/g, ' ').trim()
    if (term.length > 1 && content.includes(` ${term} `)) matches += 1
  }
  return Math.min(1, matches / Math.min(3, interests.size))
}

export function rankFeedPosts(posts, { me, matches = [], now = Date.now() } = {}) {
  const interests = termsFor(me)
  const connected = new Set(matches.map((match) => match.userId))
  const ranked = posts.map((post) => {
    const ageHours = Math.max(0, (now - new Date(post.createdAt).getTime()) / 3_600_000)
    const freshness = Number.isFinite(ageHours) ? Math.exp(-ageHours / 48) : 0
    const interest = relevance(post, interests)
    const relationship = connected.has(post.authorId) ? 1 : 0
    const engagement = Math.min(1, Math.log1p((post.upvotes || 0) + (post.comments?.length || 0)) / 5)

    return {
      post,
      score: freshness * 0.42 + interest * 0.32 + relationship * 0.16 + engagement * 0.1,
      createdAt: new Date(post.createdAt).getTime() || 0,
    }
  })

  const result = []
  const authorCounts = new Map()
  while (ranked.length) {
    ranked.sort((a, b) => {
      const aCount = authorCounts.get(a.post.authorId) || 0
      const bCount = authorCounts.get(b.post.authorId) || 0
      const aScore = a.score - aCount * 0.12
      const bScore = b.score - bCount * 0.12
      return bScore - aScore || b.createdAt - a.createdAt
    })
    const [next] = ranked.splice(0, 1)
    result.push(next.post)
    authorCounts.set(next.post.authorId, (authorCounts.get(next.post.authorId) || 0) + 1)
  }
  return result
}
