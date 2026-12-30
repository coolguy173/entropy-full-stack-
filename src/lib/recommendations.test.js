import test from 'node:test'
import assert from 'node:assert/strict'
import { rankFeedPosts, scorePeople } from './recommendations.js'

test('ranks fresh, relevant posts ahead of older unrelated posts', () => {
  const now = Date.parse('2026-01-03T00:00:00.000Z')
  const posts = [
    { id: 'old', authorId: 'a', body: 'A general update', tags: [], createdAt: '2025-12-01T00:00:00.000Z' },
    { id: 'relevant', authorId: 'b', body: 'I am learning Python', tags: ['python'], createdAt: '2026-01-02T00:00:00.000Z' },
  ]

  assert.deepEqual(rankFeedPosts(posts, { me: { skills: ['Python'], interests: [] }, now }).map((post) => post.id), [
    'relevant',
    'old',
  ])
})

test('uses a stable chronological order when user context is empty', () => {
  const posts = [
    { id: 'older', authorId: 'a', createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'newer', authorId: 'b', createdAt: '2026-01-02T00:00:00.000Z' },
  ]

  assert.deepEqual(rankFeedPosts(posts, { now: Date.parse('2026-01-03T00:00:00.000Z') }).map((post) => post.id), [
    'newer',
    'older',
  ])
})

test('scores collaborator overlap by the union of skills and interests', () => {
  assert.equal(
    scorePeople({ skills: ['Python'], interests: ['Biology'] }, { skills: ['Python'], interests: ['Biology', 'Music'] }),
    67,
  )
})
