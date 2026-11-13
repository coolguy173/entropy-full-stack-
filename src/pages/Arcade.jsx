import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, Delete, Gamepad2, RotateCcw, Trophy, X } from 'lucide-react'
import { useStore } from '../store'
import { PageHead, Pill, StarBorder } from '../components/ui'
import { bluffOrBelieve, fiveLetterWords, thisOrThat } from '../data/games'

const games = [
  {
    id: 'thisorthat',
    name: 'This or That',
    tag: 'social',
    blurb: 'Eight impossible little choices. See how the room split, without a leaderboard for your soul.',
    time: '1 min',
  },
  {
    id: 'bluff',
    name: 'Bluff or Believe',
    tag: 'knowledge',
    blurb: 'Eight claims, five of them might be true. The explanations are the actual game.',
    time: '4 min',
  },
  {
    id: 'five',
    name: 'Five',
    tag: 'words',
    blurb: 'A five-letter word, six guesses. Quiet, daily, no streak to protect.',
    time: '3 min',
  },
]

export default function Arcade() {
  const [active, setActive] = useState(null)
  const [scores, setScores] = useState({})

  const record = useCallback((game, score, outOf) => {
    setScores((s) => ({ ...s, [game]: { score, outOf } }))
  }, [])

  return (
    <>
      <PageHead
        eyebrow="The arcade"
        title="Play something small"
        sub="No coins, no streak, no push notification at 9pm telling you a friend beat you. Finish a round and leave."
        action={
          <div className="arcade-total mono">
            <Trophy size={14} /> {Object.values(scores).reduce((n, s) => n + s.score, 0)} this session
          </div>
        }
      />

      {!active && (
        <div className="game-grid">
          {games.map((g) => (
            <button key={g.id} className="game-card" onClick={() => setActive(g.id)}>
              <div className="game-card__top">
                <span className="mono dim">#{g.tag}</span>
                <span className="mono dim">{g.time}</span>
              </div>
              <div className={`game-card__art game-card__art--${g.id}`}>
                {g.id === 'thisorthat' && (
                  <>
                    <span>A</span>
                    <em>or</em>
                    <span>B</span>
                  </>
                )}
                {g.id === 'bluff' && (
                  <>
                    <span>?</span>
                  </>
                )}
                {g.id === 'five' && (
                  <>
                    <span className="tile">f</span>
                    <span className="tile tile--hit">i</span>
                    <span className="tile tile--near">v</span>
                    <span className="tile">e</span>
                  </>
                )}
              </div>
              <h2>{g.name}</h2>
              <p>{g.blurb}</p>
              <span className="game-card__play">
                Play <ArrowLeft size={13} style={{ transform: 'rotate(180deg)' }} />
              </span>
              {scores[g.id] && (
                <span className="game-card__score mono">
                  best {scores[g.id].score}/{scores[g.id].outOf}
                </span>
              )}
            </button>
          ))}

          <div className="game-card game-card--soon">
            <div className="game-card__top">
              <span className="mono dim">#coming</span>
              <span className="mono dim">later</span>
            </div>
            <div className="game-card__art">
              <Gamepad2 size={26} strokeWidth={1.2} />
            </div>
            <h2>Chess, GeoGuessr, Krill</h2>
            <p>Unrated chess and a map-guessing round are next. We would rather ship one good game than four broken ones.</p>
          </div>

          <div className="game-card game-card--note">
            <div className="mono dim">why these</div>
            <p>
              Every game here ends. That is the design constraint. If a game cannot be finished in a bus ride, it does
              not belong on this page.
            </p>
          </div>
        </div>
      )}

      {active && (
        <div className="game-stage">
          <button className="text-btn text-btn--quiet back-link" onClick={() => setActive(null)}>
            <ArrowLeft size={14} /> Arcade
          </button>
          {active === 'thisorthat' && <ThisOrThat onScore={record} />}
          {active === 'bluff' && <Bluff onScore={record} />}
          {active === 'five' && <Five onScore={record} />}
        </div>
      )}
    </>
  )
}

function ThisOrThat({ onScore }) {
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState(null)
  const [tally, setTally] = useState({})
  const item = thisOrThat[index]
  const done = index >= thisOrThat.length

  const choose = (which) => {
    if (picked) return
    setPicked(which)
    setTally((t) => ({ ...t, [which]: (t[which] || 0) + 1 }))
  }

  const next = () => {
    if (index + 1 >= thisOrThat.length) {
      onScore('thisorthat', (tally.a || 0) + (tally.b || 0), thisOrThat.length)
      setIndex(index + 1)
      return
    }
    setIndex(index + 1)
    setPicked(null)
  }

  if (done) {
    return (
      <div className="game-panel card">
        <div className="eyebrow">Round over</div>
        <h1 className="game-title">You made eight choices.</h1>
        <p className="game-lede">
          No score, no streak — just a small window into how the room answered the same questions. The longer bar is
          the more popular choice.
        </p>
        <div className="results-bars">
          {thisOrThat.map((it) => (
            <div key={it.a} className="result-bar">
              <span>{it.a}</span>
              <div>
                <i style={{ width: `${it.pa}%` }} />
              </div>
              <span>{it.b}</span>
            </div>
          ))}
        </div>
        <StarBorder
          onClick={() => {
            setIndex(0)
            setPicked(null)
            setTally({})
          }}
        >
          <RotateCcw size={14} /> Play again
        </StarBorder>
      </div>
    )
  }

  return (
    <div className="game-panel card">
      <div className="game-panel__head">
        <div className="eyebrow">This or That</div>
        <span className="mono dim">
          {index + 1} / {thisOrThat.length}
        </span>
      </div>
      <h1 className="game-title">Pick the one you actually do.</h1>
      <div className="tot">
        <button className={`tot__side ${picked === 'a' ? 'is-picked' : ''}`} onClick={() => choose('a')} disabled={!!picked}>
          <span>{item.a}</span>
          {picked && <em className="mono">{item.pa}% of the room</em>}
        </button>
        <div className="tot__or">or</div>
        <button className={`tot__side ${picked === 'b' ? 'is-picked' : ''}`} onClick={() => choose('b')} disabled={!!picked}>
          <span>{item.b}</span>
          {picked && <em className="mono">{100 - item.pa}% of the room</em>}
        </button>
      </div>
      {picked && (
        <div className="tot__result">
          <div className="split__bar">
            <span style={{ width: `${item.pa}%` }} />
          </div>
          <div className="split__legend mono">
            <span>{item.a}</span>
            <span>{item.b}</span>
          </div>
          <StarBorder onClick={next} speed="5s">
            Next <ArrowLeft size={13} style={{ transform: 'rotate(180deg)' }} />
          </StarBorder>
        </div>
      )}
    </div>
  )
}

function Bluff({ onScore }) {
  const deck = useMemo(() => [...bluffOrBelieve].sort(() => Math.random() - 0.5).slice(0, 8), [])
  const [index, setIndex] = useState(0)
  const [choice, setChoice] = useState(null)
  const [score, setScore] = useState(0)
  const card = deck[index]

  if (index >= deck.length) {
    return (
      <div className="game-panel card">
        <div className="eyebrow">Done</div>
        <h1 className="game-title">
          {score} / {deck.length}
        </h1>
        <p className="game-lede">
          {score >= 6
            ? 'Annoyingly good. You either read a lot or you are a very confident guesser.'
            : 'The explanations are the point. Most of these are worth remembering.'}
        </p>
        <StarBorder
          onClick={() => {
            setIndex(0)
            setScore(0)
            setChoice(null)
          }}
        >
          <RotateCcw size={14} /> New round
        </StarBorder>
      </div>
    )
  }

  const answer = (val) => {
    if (choice !== null) return
    setChoice(val)
    if (val === card.answer) setScore((s) => s + 1)
  }

  const next = () => {
    const last = index + 1 >= deck.length
    if (last) onScore('bluff', score, deck.length)
    setChoice(null)
    setIndex((i) => i + 1)
  }

  return (
    <div className="game-panel card">
      <div className="game-panel__head">
        <div className="eyebrow">Bluff or Believe</div>
        <span className="mono dim">
          {index + 1} / {deck.length} · score {score}
        </span>
      </div>
      <div className="bluff-quote">“{card.text}”</div>
      <div className="bluff-actions">
        <button className={`bluff-btn ${choice === true ? (card.answer ? 'is-right' : 'is-wrong') : ''}`} onClick={() => answer(true)}>
          <Check size={16} /> Believe
        </button>
        <button className={`bluff-btn ${choice === false ? (!card.answer ? 'is-right' : 'is-wrong') : ''}`} onClick={() => answer(false)}>
          <X size={16} /> Bluff
        </button>
      </div>
      {choice !== null && (
        <div className={`bluff-reveal ${choice === card.answer ? 'is-right' : 'is-wrong'}`}>
          <strong>
            {card.answer ? 'True.' : 'False.'} {choice === card.answer ? 'You got it.' : 'Not this time.'}
          </strong>
          <p>{card.note}</p>
          <button className="text-btn" onClick={next}>
            Next claim →
          </button>
        </div>
      )}
    </div>
  )
}

const KEYS = [
  'qwertyuiop'.split(''),
  'asdfghjkl'.split(''),
  ['enter', ...'zxcvbnm'.split(''), 'back'],
]

function scoreGuess(guess, answer) {
  const out = Array(5).fill('absent')
  const counts = {}
  for (const ch of answer) counts[ch] = (counts[ch] || 0) + 1
  ;[...guess].forEach((ch, i) => {
    if (ch === answer[i]) {
      out[i] = 'correct'
      counts[ch] -= 1
    }
  })
  ;[...guess].forEach((ch, i) => {
    if (out[i] === 'correct') return
    if (counts[ch] > 0) {
      out[i] = 'present'
      counts[ch] -= 1
    }
  })
  return out
}

function Five({ onScore }) {
  const [answer, setAnswer] = useState(() => fiveLetterWords[Math.floor(Math.random() * fiveLetterWords.length)])
  const [guesses, setGuesses] = useState([])
  const [current, setCurrent] = useState('')
  const [status, setStatus] = useState('playing')
  const [shake, setShake] = useState(false)

  const submit = useCallback(() => {
    if (current.length !== 5 || status !== 'playing') return
    if (!/^[a-z]{5}$/.test(current)) return
    const next = [...guesses, current]
    setGuesses(next)
    setCurrent('')
    if (current === answer) {
      setStatus('won')
      onScore('five', next.length, 1)
    } else if (next.length === 6) {
      setStatus('lost')
      onScore('five', 0, 1)
    }
  }, [current, guesses, answer, status, onScore])

  const press = useCallback(
    (key) => {
      if (status !== 'playing') return
      if (key === 'enter') return submit()
      if (key === 'back') return setCurrent((c) => c.slice(0, -1))
      if (/^[a-z]$/.test(key) && current.length < 5) setCurrent((c) => c + key)
    },
    [current.length, status, submit],
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Enter') press('enter')
      else if (e.key === 'Backspace') press('back')
      else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toLowerCase())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  const letterState = useMemo(() => {
    const map = {}
    guesses.forEach((g) => {
      const s = scoreGuess(g, answer)
      ;[...g].forEach((ch, i) => {
        const rank = { absent: 0, present: 1, correct: 2 }
        if (map[ch] == null || rank[s[i]] > rank[map[ch]]) map[ch] = s[i]
      })
    })
    return map
  }, [guesses, answer])

  const reset = () => {
    setAnswer(fiveLetterWords[Math.floor(Math.random() * fiveLetterWords.length)])
    setGuesses([])
    setCurrent('')
    setStatus('playing')
  }

  return (
    <div className="game-panel card game-panel--narrow">
      <div className="game-panel__head">
        <div className="eyebrow">Five</div>
        <span className="mono dim">guess {Math.min(guesses.length + 1, 6)} / 6</span>
      </div>
      <div className="wordgrid">
        {Array.from({ length: 6 }).map((_, row) => {
          const guess = guesses[row]
          const isCurrent = row === guesses.length
          const letters = guess ? [...guess] : isCurrent ? [...current.padEnd(5, ' ')] : Array(5).fill('')
          return (
            <div key={row} className={`wordrow ${shake && isCurrent ? 'is-shaking' : ''}`}>
              {letters.map((ch, i) => {
                const state = guess ? scoreGuess(guess, answer)[i] : ''
                const filled = ch.trim() !== ''
                return (
                  <span key={i} className={`cell ${filled ? 'is-filled' : ''} ${state ? `cell--${state}` : ''}`}>
                    {ch}
                  </span>
                )
              })}
            </div>
          )
        })}
      </div>

      {status !== 'playing' ? (
        <div className="five-done">
          <strong>{status === 'won' ? 'Got it.' : `The word was ${answer.toUpperCase()}.`}</strong>
          <p className="dim small">
            {status === 'won' ? `Solved in ${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'}.` : 'No penalties. No streak lost. Try another.'}
          </p>
          <StarBorder onClick={reset}>
            <RotateCcw size={14} /> Another word
          </StarBorder>
        </div>
      ) : (
        <div className="keyboard">
          {KEYS.map((row, i) => (
            <div key={i} className="keyboard__row">
              {row.map((k) => (
                <button
                  key={k}
                  className={`key ${k === 'enter' || k === 'back' ? 'key--wide' : ''} ${letterState[k] ? `key--${letterState[k]}` : ''}`}
                  onClick={() => press(k)}
                >
                  {k === 'back' ? <Delete size={15} /> : k}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
      <p className="mono dim center five-hint">
        {status === 'playing' ? 'Type on your keyboard, or use the keys.' : 'Six guesses, five letters, no adverts.'}
      </p>
    </div>
  )
}
