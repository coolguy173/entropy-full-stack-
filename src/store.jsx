import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, uploadImage } from './lib/supabase'
import { scorePeople } from './lib/recommendations'

const StoreCtx = createContext(null)
const ToastCtx = createContext(null)

const empty = { me: null, users: [], posts: [], communities: [], conversations: [], matches: [], suggestions: [], incoming: [], debates: [] }

const mapProfile = (p) => ({
  id: p.id,
  authId: p.id,
  name: p.name,
  handle: p.handle,
  age: p.age,
  city: p.city,
  hue: p.hue ?? 84,
  headline: p.headline || '',
  bio: p.bio || '',
  skills: p.skills || [],
  interests: p.interests || [],
  education: p.education || [],
  achievements: p.achievements || [],
  extracurriculars: p.extracurriculars || [],
  projects: p.projects || [],
  funFacts: p.fun_facts || [],
  links: p.links || [],
  avatar: p.avatar_url || null,
  status: 'offline',
  lastSeen: p.last_seen || null,
  onboarded: !!p.onboarded,
  isSeed: !!p.is_seed,
  isMod: !!p.is_mod,
})

function sharedGround(me, other) {
  if (!me || !other) return []
  const theirs = [...(other.skills || []), ...(other.interests || [])].map((x) => x.toLowerCase())
  const mine = [...(me.skills || []), ...(me.interests || [])]
  return [...new Set(mine.filter((x) => theirs.includes(x.toLowerCase())))]
}

function introReason(me, other) {
  const shared = sharedGround(me, other)
  const name = other.name.split(' ')[0]
  const reason = shared.length
    ? `You both list ${shared.slice(0, 2).join(' and ')}. ${name} is ${other.headline.toLowerCase().replace(/\.$/, '')} — there is a real project in the overlap.`
    : `${name} works in a different lane (${(other.interests || []).slice(0, 2).join(', ')}) with the same instinct you have: building in public before you are ready.`
  return { reason, shared: (shared.length ? shared : other.interests || []).slice(0, 3) }
}

function handleFrom(user) {
  const raw =
    user.user_metadata?.name ||
    user.user_metadata?.full_name ||
    (user.email || 'member').split('@')[0] ||
    'member'
  const base = raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16) || 'member'
  return base.length < 3 ? `${base}member` : base
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(empty)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [presence, setPresence] = useState({})

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2800)
    return () => clearTimeout(t)
  }, [toast])

  const notify = useCallback((message, tone = 'default') => setToast({ id: Date.now(), message, tone }), [])

  const ensureProfile = useCallback(async (user) => {
    if (!supabase) return null
    const { data: existing, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
    if (error) return null
    if (existing) return existing

    const base = {
      id: user.id,
      name: (user.user_metadata?.name || user.user_metadata?.full_name || (user.email || '').split('@')[0] || 'New member').slice(0, 40),
      handle: handleFrom(user),
      city: '',
      bio: '',
      headline: '',
      age: null,
      band: '16-17',
      onboarded: false,
      status: 'offline',
      hue: Math.floor(Math.random() * 360),
    }
    let attempt = await supabase.from('profiles').insert(base).select('*').maybeSingle()
    if (attempt.error) {
      if (attempt.error.code === '23505') {
        attempt = await supabase
          .from('profiles')
          .insert({ ...base, handle: `${base.handle.slice(0, 13)}${Math.floor(Math.random() * 9000 + 1000)}` })
          .select('*')
          .maybeSingle()
      }
      if (attempt.error) {
        const retry = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
        return retry.data || null
      }
    }
    return attempt.data || null
  }, [])

  const refresh = useCallback(async () => {
    if (!supabase) return
    const { data: auth } = await supabase.auth.getUser()
    const meId = auth?.user?.id
    if (!meId) {
      setState(empty)
      return
    }

    const [
      profilesRes,
      postsRes,
      votesRes,
      commentsRes,
      communitiesRes,
      cMembersRes,
      channelsRes,
      chMessagesRes,
      introsRes,
      debatesRes,
      argsRes,
      dVotesRes,
      aVotesRes,
      myMembersRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at'),
      supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('post_votes').select('post_id, user_id'),
      supabase.from('comments').select('*').order('created_at'),
      supabase.from('communities').select('*').order('created_at'),
      supabase.from('community_members').select('*'),
      supabase.from('channels').select('*').order('position'),
      supabase.from('channel_messages').select('*').order('created_at'),
      supabase.from('intros').select('*'),
      supabase.from('debates').select('*').order('created_at', { ascending: false }),
      supabase.from('arguments').select('*').order('created_at', { ascending: false }),
      supabase.from('debate_votes').select('*'),
      supabase.from('argument_votes').select('*'),
      supabase.from('thread_members').select('thread_id').eq('user_id', meId),
    ])

    const threadIds = (myMembersRes.data || []).map((r) => r.thread_id)
    let threads = []
    let tMembers = []
    let tMessages = []
    let tReads = []
    if (threadIds.length > 0) {
      const [a, b, c, d] = await Promise.all([
        supabase.from('threads').select('*').in('id', threadIds),
        supabase.from('thread_members').select('*').in('thread_id', threadIds),
        supabase.from('thread_messages').select('*').in('thread_id', threadIds).order('created_at'),
        supabase.from('thread_reads').select('*'),
      ])
      threads = a.data || []
      tMembers = b.data || []
      tMessages = c.data || []
      tReads = d.data || []
    }

    const profiles = (profilesRes.data || []).map(mapProfile)
    const me = profiles.find((p) => p.id === meId) || null

    const voteList = votesRes.data || []
    const comments = commentsRes.data || []
    const posts = (postsRes.data || []).map((p) => ({
      id: String(p.id),
      authorId: p.author,
      kind: p.kind || 'thought',
      body: p.body,
      tags: p.tags || [],
      image: p.image_url || null,
      createdAt: p.created_at,
      upvotes: (p.base_upvotes || 0) + voteList.filter((v) => v.post_id === p.id).length,
      voted: voteList.some((v) => v.post_id === p.id && v.user_id === meId),
      comments: comments
        .filter((c) => c.post_id === p.id)
        .map((c) => ({ id: c.id, authorId: c.author_id, body: c.body, createdAt: c.created_at })),
    }))

    const cMembers = cMembersRes.data || []
    const channels = channelsRes.data || []
    const chMessages = chMessagesRes.data || []
    const communities = (communitiesRes.data || []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      blurb: c.blurb,
      tags: c.tags || [],
      memberCount: (c.base_members || 0) + cMembers.filter((m) => m.community_id === c.id).length,
      joined: cMembers.some((m) => m.community_id === c.id && m.user_id === meId),
      channels: channels
        .filter((ch) => ch.community_id === c.id)
        .map((ch) => ({
          id: ch.id,
          name: ch.name,
          messages: chMessages
            .filter((m) => m.channel_id === ch.id)
            .map((m) => ({ id: m.id, authorId: m.author_id, body: m.body, createdAt: m.created_at })),
        })),
    }))

    const intros = introsRes.data || []

    // Accepted partnerships, in either direction.
    const matches = intros
      .filter((i) => i.status === 'accepted')
      .map((i) => {
        const otherId = i.from_id === meId ? i.to_id : i.from_id
        const other = profiles.find((p) => p.id === otherId)
        if (!other) return null
        const { shared } = introReason(me, other)
        return {
          userId: other.id,
          state: 'accepted',
          reason: introReason(me, other).reason,
          shared,
          note: i.note || '',
        }
      })
      .filter(Boolean)

    // New people to introduce, excluding anyone already spoken to and the seeded cast.
    const suggestions = profiles
      .filter(
        (p) =>
          p.id !== meId &&
          !p.isSeed &&
          !intros.some((i) => (i.from_id === meId && i.to_id === p.id) || (i.from_id === p.id && i.to_id === meId)),
      )
      .map((p) => {
        const { reason, shared } = introReason(me, p)
        return { userId: p.id, state: 'pending', reason, shared, score: scorePeople(me, p), note: '' }
      })
      .sort((a, b) => b.score - a.score || a.userId.localeCompare(b.userId))

    const incoming = intros
      .filter((i) => i.to_id === meId && i.status === 'pending')
      .map((i) => ({ userId: i.from_id, note: i.note || 'Would you want to build something together?' }))

    const conversations = threads.map((t) => {
      const members = tMembers.filter((m) => m.thread_id === t.id).map((m) => m.user_id)
      const msgs = tMessages.filter((m) => m.thread_id === t.id)
      const readRows = tReads
      const messages = msgs.map((m) => ({
        id: m.id,
        authorId: m.author_id,
        body: m.body,
        image: m.image_url || null,
        createdAt: m.created_at,
        readBy: [m.author_id, ...readRows.filter((r) => r.message_id === m.id).map((r) => r.user_id)],
      }))
      const unread = messages.filter((m) => m.authorId !== meId && !m.readBy.includes(meId)).length
      return {
        id: t.id,
        type: t.type,
        name: t.name || '',
        status: t.status,
        requestedBy: t.requested_by,
        memberIds: members,
        unread,
        messages,
      }
    })

    const dVotes = dVotesRes.data || []
    const aVotes = aVotesRes.data || []
    const args = argsRes.data || []
    const debates = (debatesRes.data || []).map((d) => ({
      id: d.id,
      title: d.title,
      framing: d.framing,
      tags: d.tags || [],
      status: d.status,
      createdAt: d.created_at,
      votesFor: (d.base_for || 0) + dVotes.filter((v) => v.debate_id === d.id && v.side === 'For').length,
      votesAgainst: (d.base_against || 0) + dVotes.filter((v) => v.debate_id === d.id && v.side === 'Against').length,
      myVote: dVotes.find((v) => v.debate_id === d.id && v.user_id === meId)?.side || null,
      sides: ['For', 'Against'],
      arguments: args
        .filter((a) => a.debate_id === d.id)
        .map((a) => ({
          id: a.id,
          authorId: a.author_id,
          side: a.side,
          body: a.body,
          createdAt: a.created_at,
          votes: (a.base_votes || 0) + aVotes.filter((v) => v.argument_id === a.id).length,
          voted: aVotes.some((v) => v.argument_id === a.id && v.user_id === meId),
        }))
        .sort((x, y) => y.votes - x.votes),
    }))

    setState({ me: meId, users: profiles, posts, communities, conversations, matches, suggestions, incoming, debates })
  }, [])

  useEffect(() => {
    const userId = session?.user?.id
    if (!supabase || !userId) {
      setPresence({})
      return
    }

    let active = true
    let presenceReady = false
    let refreshTimer
    const refreshFromRealtime = () => {
      clearTimeout(refreshTimer)
      refreshTimer = setTimeout(() => {
        if (active) refresh()
      }, 120)
    }

    const chatChannel = supabase
      .channel(`live-chat:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'thread_messages' }, refreshFromRealtime)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'thread_reads' }, refreshFromRealtime)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'threads' }, refreshFromRealtime)
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          notify('Live chat disconnected. Check your connection and Supabase Realtime setup.', 'warn')
        }
      })

    const presenceChannel = supabase
      .channel('online-users', { config: { presence: { key: userId } } })
      .on('presence', { event: 'sync' }, () => {
        if (!active) return
        const next = {}
        for (const [id, metas] of Object.entries(presenceChannel.presenceState())) {
          if (!metas.length) continue
          const online = metas.some((meta) => meta.status === 'online')
          const timestamps = metas.map((meta) => meta.lastSeen).filter(Boolean).sort()
          next[id] = { status: online ? 'online' : 'away', lastSeen: timestamps.at(-1) || null }
        }
        setPresence(next)
      })
      .subscribe(async (status) => {
        if (status !== 'SUBSCRIBED') {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            notify('Could not establish live presence.', 'warn')
          }
          return
        }
        presenceReady = true
        const { error } = await presenceChannel.track({
          status: document.visibilityState === 'visible' ? 'online' : 'away',
          lastSeen: new Date().toISOString(),
        })
        if (error) notify(error.message || 'Could not publish online status.', 'warn')
      })

    const updateVisibility = async () => {
      if (!presenceReady) return
      const { error } = await presenceChannel.track({
        status: document.visibilityState === 'visible' ? 'online' : 'away',
        lastSeen: new Date().toISOString(),
      })
      if (error && active) notify(error.message || 'Could not update online status.', 'warn')
    }
    document.addEventListener('visibilitychange', updateVisibility)

    return () => {
      active = false
      clearTimeout(refreshTimer)
      document.removeEventListener('visibilitychange', updateVisibility)
      supabase.removeChannel(chatChannel)
      supabase.removeChannel(presenceChannel)
    }
  }, [session?.user?.id, notify, refresh])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let alive = true
    const init = async () => {
      const { data } = await supabase.auth.getSession()
      if (!alive) return
      setSession(data.session)
      if (data.session) {
        await ensureProfile(data.session.user)
        if (alive) await refresh()
      }
      if (alive) setLoading(false)
    }
    init()

    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'SIGNED_OUT') setState(empty)
      if (s && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        ensureProfile(s.user).then(() => refresh())
      }
    })

    return () => {
      alive = false
      sub?.subscription.unsubscribe()
    }
  }, [ensureProfile, refresh])

  const api = useMemo(() => {
    const users = state.users.map((user) => ({
      ...user,
      ...(presence[user.id] || { status: 'offline' }),
    }))
    const exposedState = { ...state, users }
    const me = users.find((u) => u.id === state.me) || null
    const after = async (promise, message, tone = 'default') => {
      const { error } = await promise
      if (error) {
        notify(error.message || 'Something went wrong', 'warn')
        return null
      }
      await refresh()
      if (message) notify(message)
      return true
    }

    return {
      state: exposedState,
      me,
      users,
      user: (id) => users.find((u) => u.id === id),
      session,
      loading,
      notify,
      refresh,

      profileMissing() {
        return !!session && !me
      },

      async updateProfile(patch) {
        if (!me) return
        const row = {
          name: patch.name,
          handle: patch.handle,
          headline: patch.headline,
          bio: (patch.bio || '').slice(0, 280),
          city: (patch.city || '').slice(0, 40),
          age: patch.age || null,
          band: patch.age && patch.age < 16 ? '13-15' : '16-17',
          skills: patch.skills || [],
          interests: patch.interests || [],
          education: patch.education || [],
          achievements: patch.achievements || [],
          extracurriculars: patch.extracurriculars || [],
          projects: patch.projects || [],
          fun_facts: patch.funFacts || [],
          links: patch.links || me.links || [],
          avatar_url: patch.avatar ?? me.avatar ?? null,
          onboarded: true,
        }
        await after(supabase.from('profiles').update(row).eq('id', me.id), 'Profile saved')
      },

      async addPost({ kind, body, tags, imageFile }) {
        if (!body.trim() && !imageFile) return
        let image = null
        if (imageFile) {
          try {
            image = await uploadImage(imageFile, me.id)
          } catch (e) {
            notify(e.message || 'Image upload failed', 'warn')
            return
          }
        }
        await after(
          supabase.from('posts').insert({
            author: me.id,
            kind,
            body: body.trim(),
            tags,
            image_url: image,
          }),
          'Posted to the feed',
        )
      },

      async deletePost(id) {
        await after(supabase.from('posts').delete().eq('id', Number(id)), 'Post deleted')
      },

      async deleteArgument(argId) {
        await after(supabase.from('arguments').delete().eq('id', argId), 'Argument removed')
      },

      async closeDebate(debateId) {
        await after(supabase.from('debates').update({ status: 'closed' }).eq('id', debateId), 'Debate archived')
      },

      async toggleVote(postId) {
        const post = state.posts.find((p) => String(p.id) === String(postId))
        if (!post) return
        if (post.voted) {
          await after(supabase.from('post_votes').delete().eq('post_id', Number(postId)).eq('user_id', me.id))
        } else {
          await after(supabase.from('post_votes').insert({ post_id: Number(postId), user_id: me.id }))
        }
      },

      async addComment(postId, body) {
        if (!body.trim()) return
        await after(
          supabase.from('comments').insert({ post_id: Number(postId), author_id: me.id, body: body.trim() }),
          'Reply added',
        )
      },

      async toggleJoin(communityId) {
        const c = state.communities.find((x) => x.id === communityId)
        if (!c) return
        if (c.joined) {
          await after(supabase.from('community_members').delete().eq('community_id', communityId).eq('user_id', me.id))
        } else {
          await after(supabase.from('community_members').insert({ community_id: communityId, user_id: me.id }), 'Joined')
        }
      },

      async sendChannelMessage(communityId, channelId, body) {
        if (!body.trim()) return
        await after(
          supabase.from('channel_messages').insert({ channel_id: channelId, author_id: me.id, body: body.trim() }),
        )
      },

      async matchAction(userId, action, note = '') {
        if (!me) return
        await after(
          supabase.from('intros').insert({
            from_id: me.id,
            to_id: userId,
            note: note.trim().slice(0, 160),
            status: action === 'accepted' ? 'pending' : 'declined',
          }),
          action === 'accepted' ? 'Invite sent — they can accept it from Discover' : 'Passed for now',
        )
      },

      async acceptIncoming(userId, accept) {
        const intro = state.incoming.find((i) => i.userId === userId)
        if (!intro) return
        if (accept) {
          const { error } = await supabase
            .from('intros')
            .update({ status: 'accepted' })
            .eq('from_id', userId)
            .eq('to_id', me.id)
          if (error) {
            notify(error.message, 'warn')
            return
          }
          await supabase.rpc('start_thread', { kind: 'dm', tname: null, members: [userId] })
          await refresh()
          notify('Added to your circle')
        } else {
          await after(
            supabase.from('intros').update({ status: 'declined' }).eq('from_id', userId).eq('to_id', me.id),
            'Request declined',
          )
        }
      },

      async sendMessage(convId, body, imageFile) {
        if (!body.trim() && !imageFile) return
        let image = null
        if (imageFile) {
          try {
            image = await uploadImage(imageFile, me.id)
          } catch (e) {
            notify(e.message || 'Image upload failed', 'warn')
            return
          }
        }
        await after(
          supabase.from('thread_messages').insert({
            thread_id: convId,
            author_id: me.id,
            body: body.trim(),
            image_url: image,
          }),
        )
      },

      async markRead(convId) {
        const conv = state.conversations.find((c) => c.id === convId)
        if (!conv || conv.unread === 0) return
        const { error } = await supabase.rpc('mark_thread_read', { tid: convId })
        if (!error) await refresh()
      },

      async startDirect(userId) {
        const { data, error } = await supabase.rpc('start_thread', { kind: 'dm', tname: null, members: [userId] })
        if (error) {
          notify(error.message, 'warn')
          return null
        }
        await refresh()
        return data
      },

      async createGroup(name, memberIds) {
        const { data, error } = await supabase.rpc('start_thread', {
          kind: 'group',
          tname: name.trim() || 'New group',
          members: memberIds,
        })
        if (error) {
          notify(error.message, 'warn')
          return null
        }
        await refresh()
        notify('Group created')
        return data
      },

      async acceptConversation(convId) {
        await after(supabase.rpc('accept_thread', { tid: convId }), 'Request accepted')
      },

      async declineConversation(convId) {
        await after(supabase.from('threads').delete().eq('id', convId), 'Request declined')
      },

      async voteDebate(debateId, side) {
        await after(supabase.from('debate_votes').insert({ debate_id: debateId, user_id: me.id, side }))
      },

      async addArgument(debateId, side, body) {
        await after(
          supabase.from('arguments').insert({ debate_id: debateId, author_id: me.id, side, body: body.trim() }),
          'Argument posted — be kind, be specific',
        )
      },

      async voteArgument(debateId, argId) {
        const debate = state.debates.find((d) => d.id === debateId)
        const arg = debate?.arguments.find((a) => a.id === argId)
        if (!arg) return
        if (arg.voted) {
          await after(supabase.from('argument_votes').delete().eq('argument_id', argId).eq('user_id', me.id))
        } else {
          await after(supabase.from('argument_votes').insert({ argument_id: argId, user_id: me.id }))
        }
      },

      async createDebate({ title, framing, tags }) {
        const { data, error } = await supabase
          .from('debates')
          .insert({ title: title.trim(), framing: framing.trim(), tags, created_by: me.id })
          .select('id')
          .maybeSingle()
        if (error) {
          notify(error.message, 'warn')
          return null
        }
        await refresh()
        notify('Debate opened — moderation approved the framing')
        return data?.id
      },

      async signOut() {
        await supabase.auth.signOut()
        setState(empty)
      },
    }
  }, [state, session, loading, notify, refresh, presence])

  return (
    <StoreCtx.Provider value={api}>
      <ToastCtx.Provider value={toast}>
        {children}
        {toast && (
          <div className={`toast ${toast.tone === 'warn' ? 'toast--warn' : ''}`} key={toast.id}>
            {toast.message}
          </div>
        )}
      </ToastCtx.Provider>
    </StoreCtx.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

export function useToast() {
  return useContext(ToastCtx)
}
