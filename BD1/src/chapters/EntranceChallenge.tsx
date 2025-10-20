import { useState } from 'react'
import { useStoryStore } from '@/store/storyStore'
import { sounds } from '@/utils/audio'

export function EntranceChallenge() {
  const [answer, setAnswer] = useState('')
  const [wrong, setWrong] = useState(false)
  const { setSolvedEntrance, next } = useStoryStore()

  const correct = (ans: string) => ans.trim().toLowerCase() === 'yes'

  function submit() {
    if (correct(answer)) {
      setSolvedEntrance(true)
      try { sounds.chime.play() } catch {}
      next()
    } else {
      setWrong(true)
      setTimeout(() => setWrong(false), 600)
    }
  }

  return (
    <div className="centered" style={{ flexDirection: 'column', gap: 16 }}>
      <h1 className="title-glow">Only the cutest get in… are you one of them? 😘?</h1>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Answer in lower case Only"
          style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid #334', background: '#0f1422', color: 'white', minWidth: 280, outline: 'none' }}
          className={wrong ? 'shake' : ''}
        />
        <button onClick={submit} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid #556', background: '#1b2240', color: 'white', cursor: 'pointer' }}>Enter</button>
      </div>
      {wrong && <div style={{ marginTop: 10, color: '#ffd6e7' }}>Try again, princess 💫</div>}
      <style>{`
        .shake { animation: shake 0.4s ease; box-shadow: 0 0 12px rgba(255,255,255,0.1) inset; }
        @keyframes shake {
          0%{ transform: translateX(0) }
          20%{ transform: translateX(-6px) }
          40%{ transform: translateX(6px) }
          60%{ transform: translateX(-4px) }
          80%{ transform: translateX(4px) }
          100%{ transform: translateX(0) }
        }
      `}</style>
    </div>
  )
}
