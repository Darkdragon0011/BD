import React, { useMemo, useState, useCallback, useEffect } from 'react'
import { burstConfetti } from '@/utils/confetti'

type Riddle = {
  prompt: string
  answers: string[]
  correctReactions: string[]
  wrongReactions: string[]
  revealLine?: (answer: string) => string
}

const normalize = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()

export default function RiddleTease({ onComplete }: { onComplete?: () => void }) {
  // Use ONLY the provided questions (+ a few user-friendly variants)
  const riddles: Riddle[] = useMemo(() => [
    {
      prompt: 'Which name is most beautiful(Hint: I love it most 😛 )?',
      answers: ['alisha'],
      correctReactions: [
        'Alisha — the most beautiful name. Perfect answer. 💘',
        'You said Alisha? That’s my heart speaking through you!',
      ],
      wrongReactions: [
        'Aww cute… but I was thinking of the most beautiful one 😉',
        'Not quite! Think of the name that makes me smile widest.',
      ],
      revealLine: (ans) => `It’s “${ans}”. Obviously. My favorite. Always.`,
    },
    {
      prompt: 'If a doctor gives you three pills and tells you to take one every half hour, how long will the pills last( in hours)',
      answers: ['one', '1', 'one hour', '1 hour', 'an hour', '1hr'],
      correctReactions: [
        'One hour! Sharp mind.',
        'Exactly an hour — you’re too smart.',
      ],
      wrongReactions: [
        'Close! Count the gaps, not the pills 😉',
        'Think: now, +30m, +60m…',
      ],
      revealLine: () => `It’s “one hour”. Tricky, right?`,
    },
    {
      prompt: 'If there are six apples and you take away four, how many do you have?',
      answers: ['four', '4'],
      correctReactions: [
        'Four! Because you took four — yours now 😌',
        'Yup, you have four.',
      ],
      wrongReactions: [
        'Not the apples left… the apples YOU have 😉',
        'You took four… how many are with you?',
      ],
      revealLine: () => `It’s “four”. Smooth trick.`,
    },
    {
      prompt: 'A rooster laid an egg on top of a barn roof. Which way did it roll?',
      answers: ['no', 'none', 'no egg', 'rooster', 'roosters dont lay eggs', 'roosters don t lay eggs', 'no way'],
      correctReactions: [
        'Cheeky! Roosters don’t lay eggs.',
        'Exactly — no way!',
      ],
      wrongReactions: [
        'It’s a trick… who lays eggs? 😉',
        'North? South? Or maybe… no egg at all?',
      ],
      revealLine: () => `No way — roosters don’t lay eggs.`,
    },
    {
      prompt: 'I’m not alive, yet I grow; I don’t have lungs, yet I need air; I don’t have a mouth, yet water kills me. What am I?',
      answers: ['fire'],
      correctReactions: [
        'Fire! Burning bright.',
        'You’re on fire!',
      ],
      wrongReactions: [
        'Hotter… think of something that needs air and hates water.',
        'What grows without being alive?',
      ],
      revealLine: () => `It’s “fire”.`,
    },
    {
      prompt: 'I come once a year, and I’m all about you. What am I? 🎉',
      answers: ['birthday', 'my birthday'],
      correctReactions: [
        'Birthday! Today is all about YOU. 🎂✨',
        'Yes — your birthday!',
      ],
      wrongReactions: [
        'It’s a yearly celebration just for you…',
        'Candles, cake, wishes…',
      ],
      revealLine: () => `It’s “birthday”.`,
    },
  ], [])

  const [idx, setIdx] = useState(0)
  const [tries, setTries] = useState(0)
  const [value, setValue] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [justCorrect, setJustCorrect] = useState(false)

  const current = riddles[idx]
  const maxIdx = riddles.length - 1

  const handleSubmit = useCallback((e?: React.FormEvent) => {
    e?.preventDefault()
    if (!current) return
    const val = normalize(value)
    if (!val) return

    const isCorrect = current.answers.some(a => normalize(a) === val)

    if (isCorrect) {
      const line = current.correctReactions[Math.floor(Math.random() * current.correctReactions.length)] || 'Correct!'
      setFeedback(line)
      setJustCorrect(true)
      setRevealed(false)
      setTries(0)
      try { burstConfetti() } catch {}
      const t = setTimeout(() => {
        setJustCorrect(false)
        if (idx < maxIdx) {
          setIdx(idx + 1)
          setValue('')
          setFeedback(null)
        } else {
          onComplete?.()
        }
      }, 1200)
      return () => clearTimeout(t)
    } else {
      const tryCount = tries + 1
      if (tryCount >= 2) {
        const ans = current.answers[0]
        const line = current.revealLine ? current.revealLine(ans) : `It’s “${ans}”.`
        setFeedback(line)
        setRevealed(true)
        setTries(0)
      } else {
        const line = current.wrongReactions[Math.floor(Math.random() * current.wrongReactions.length)] || 'Try again!'
        setFeedback(line)
        setTries(tryCount)
      }
    }
  }, [current, value, tries, idx, maxIdx, onComplete])

  const goNext = useCallback(() => {
    if (idx < maxIdx) {
      setIdx(idx + 1)
      setValue('')
      setFeedback(null)
      setRevealed(false)
      setJustCorrect(false)
      setTries(0)
    } else {
      onComplete?.()
    }
  }, [idx, maxIdx, onComplete])

  useEffect(() => {
    setValue('')
    setFeedback(null)
    setRevealed(false)
    setJustCorrect(false)
    setTries(0)
  }, [idx])

  return (
    <div className="riddle-root">
      <div className="riddle-card">
        <div className="riddle-step">Riddle {idx + 1} of {riddles.length}</div>
        <div className="riddle-prompt">{current.prompt}</div>

        <form className="riddle-form" onSubmit={handleSubmit}>
          <input
            className="riddle-input"
            type="text"
            value={value}
            placeholder="Type your answer…"
            onChange={(e) => setValue(e.target.value)}
            autoFocus
          />
          <button className="riddle-btn" type="submit" disabled={justCorrect}>Submit</button>
        </form>

        {feedback && (
          <div className={`riddle-feedback ${justCorrect ? 'ok' : revealed ? 'reveal' : 'nope'}`}>
            {feedback}
          </div>
        )}

        <div className="riddle-actions">
          {revealed ? (
            <button className="next-btn" onClick={goNext}>Next</button>
          ) : (
            tries > 0 && <div className="tries-left">{2 - tries} try left</div>
          )}
        </div>
      </div>

      <style>{`
        .riddle-root {
          position: absolute; inset: 0;
          display: grid; place-items: center;
          padding: 16px;
          background: radial-gradient(60% 60% at 50% 50%, rgba(13,19,39,0.55), rgba(10,16,34,0.65));
        }
        .riddle-card {
          width: min(92vw, 680px);
          background: rgba(10,16,34,0.55);
          border: 1px solid rgba(148,163,184,0.25);
          border-radius: 16px;
          padding: 20px 18px;
          color: #e5e7eb;
          box-shadow: 0 10px 40px rgba(0,0,0,0.35);
        }
        .riddle-step { font-size: 12px; opacity: 0.8; margin-bottom: 6px; }
        .riddle-prompt { font-size: clamp(18px, 2.6vw, 24px); font-weight: 600; line-height: 1.3; }
        .riddle-form { display: flex; gap: 10px; margin-top: 16px; }
        .riddle-input {
          flex: 1; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(148,163,184,0.25);
          background: rgba(2,6,23,0.6); color: #f8fafc; outline: none;
        }
        .riddle-input::placeholder { color: #9aa4b2; }
        .riddle-btn {
          padding: 10px 14px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.35);
          background: linear-gradient(90deg, #fff 0%, #ffe6f3 100%); color: #0a1022; font-weight: 700; cursor: pointer;
        }
        .riddle-btn:disabled { opacity: 0.7; cursor: not-allowed; }

        .riddle-feedback {
          margin-top: 12px; font-weight: 600;
          text-shadow: 0 0 10px rgba(255,121,198,0.2);
        }
        .riddle-feedback.ok { color: #ff79c6; animation: pop 320ms ease; }
        .riddle-feedback.nope { color: #f8fafc; opacity: 0.9; }
        .riddle-feedback.reveal { color: #ffd5ec; }

        .riddle-actions { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; }
        .tries-left { font-size: 12px; opacity: 0.85; }
        .next-btn {
          padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.35);
          background: rgba(255,121,198,0.12); color: #ffd5ec; font-weight: 700; cursor: pointer;
        }

        @keyframes pop { from { transform: scale(0.97); opacity: 0.5 } to { transform: scale(1); opacity: 1 } }
      `}</style>
    </div>
  )
}
