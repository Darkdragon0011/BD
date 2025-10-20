import { useEffect, useMemo, useRef, useState } from 'react'
import { useStoryStore } from '@/store/storyStore'

type ActiveCompliment = {
  id: number
  x: number
  y: number
  text: string
  emojis: string[]
  lifeMs: number
  variant: 'anim-slide' | 'anim-fade' | 'anim-bounce' | 'anim-spin'
}

type Confetti = {
  id: number
  x: number
  y: number
  hue: number
  dur: number
  drift: number
  popped?: boolean
}

type MiniEvent = 'balloon' | 'gift' | 'fireworks'

const COMPLIMENTS: string[] = [
  'I love Alisha the most (means your name)❤️',
  'Your voice is the sweetest sound, just for me 🎶',
  'I love our long night talks 🌙',
  'I cherish our late-night chats 💬',
  'From a random OmeTV girl to a special friend in my life 🌟',
  'Your sweet smile can melt any stress away 😊',
  'Your cute little angry moments are adorable 😏',
  'Your weird laugh always makes me laugh too 😆',
  'I admire your glow after you’ve cried — so strong and beautiful ✨',
  'I love when you message “Oye” — I know something serious is happening 😌',
  'You make ordinary moments unforgettable 💖',
  'Your voice makes even boring days special 🎵',
  'I love the way you tease me playfully 😄',
  'Your random jokes always catch me off guard 😅',
  'You’re so thoughtful in ways I can’t even describe 💌',
  'Your texts can brighten my whole day 📲',
  'I love how you share your dreams with me 🌸',
  'Your laughter is contagious, I can’t stop smiling 😄',
  'You have the most charming way of being yourself ✨',
  'I love when you get excited over small things 🥰',
  'Your weird quirks make you unforgettable 💫',
  'I admire how brave you are even in tough times 💪',
  'Your messages make me feel like I’m the luckiest 😊',
  'I love how comfortable I feel just talking to you 🕊️',
  'Your random “good night” texts make my night perfect 🌙💖',
  'I love the way you genuinely care about people ❤️',
  'Your little funny expressions are priceless 😄',
  'I love the way you remember small things I say 📝',
  'You’re so irreplaceable, no one could ever take your place 🌟',
  'I love the way you make life brighter just by existing 🌈',
]

const EMOJIS = ['✨', '🌟', '💖', '💫', '🎈', '🥰', '🌸', '⭐', '🎉', '🫶']

export function ComplimentQuest() {
  const { next } = useStoryStore()
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const idRef = useRef(1)
  const confettiIdRef = useRef(1)

  const [active, setActive] = useState<ActiveCompliment[]>([])
  const [confetti, setConfetti] = useState<Confetti[]>([])
  const [count, setCount] = useState(0)
  const [used, setUsed] = useState<Set<string>>(new Set())
  const [miniEvent, setMiniEvent] = useState<MiniEvent | null>(null)
  const [finalMsg, setFinalMsg] = useState(false)
  const [shareHint, setShareHint] = useState<string | null>(null)

  const lifeMsRange = useMemo(() => ({ min: 2200, max: 3000 }), [])
  const miniThreshold = useMemo(() => 10 + Math.floor(Math.random() * 6), []) // 10..15

  const pool = useMemo(() => COMPLIMENTS, [])
  const pickCompliment = () => {
    const unused = pool.filter((s) => !used.has(s))
    const pickArr = unused.length ? unused : pool
    return pickArr[Math.floor(Math.random() * pickArr.length)]
  }

  const spawnConfetti = (x: number, y: number, n = 10) => {
    const items: Confetti[] = []
    for (let i = 0; i < n; i++) {
      items.push({
        id: confettiIdRef.current++,
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 20,
        hue: Math.floor(Math.random() * 360),
        dur: 1200 + Math.floor(Math.random() * 1200),
        drift: (Math.random() - 0.5) * 40,
      })
    }
    setConfetti((c) => [...c, ...items])
    // auto-clean confetti at end of anim
    items.forEach((item) => {
      window.setTimeout(() => {
        setConfetti((c2) => c2.filter((k) => k.id !== item.id))
      }, item.dur + 100)
    })
  }

  const spawnCompliment = (x: number, y: number) => {
    const text = pickCompliment()
    const variant = (['anim-slide', 'anim-fade', 'anim-bounce', 'anim-spin'] as const)[Math.floor(Math.random() * 4)]
    const emojiCount = 3 + Math.floor(Math.random() * 3) // 3–5
    const emojis = Array.from({ length: emojiCount }, () => EMOJIS[Math.floor(Math.random() * EMOJIS.length)])
    const lifeMs = Math.floor(lifeMsRange.min + Math.random() * (lifeMsRange.max - lifeMsRange.min))
    const id = idRef.current++

    setActive((list) => [...list, { id, x, y, text, emojis, lifeMs, variant }])
    setCount((n) => n + 1)
    setUsed((prev) => {
      const s = new Set(prev)
      s.add(text) // track uniqueness by exact text
      return s
    })

    // confetti each time
    spawnConfetti(x, y, 8)

    // auto-remove after life
    window.setTimeout(() => {
      setActive((list) => list.filter((c) => c.id !== id))
    }, lifeMs)

    // trigger mini-event once after threshold
    if (!miniEvent && count + 1 >= miniThreshold) {
      const kinds: MiniEvent[] = ['balloon', 'gift', 'fireworks']
      setMiniEvent(kinds[Math.floor(Math.random() * kinds.length)])
      // also sprinkle a screen-center confetti
      const root = wrapRef.current
      if (root) {
        const rect = root.getBoundingClientRect()
        spawnConfetti(rect.width / 2, rect.height * 0.45, 24)
      }
      window.setTimeout(() => setMiniEvent(null), 2000)
    }

    // final message after all unique are seen
    if (!finalMsg && used.size + 1 >= pool.length) {
      window.setTimeout(() => setFinalMsg(true), Math.max(1200, lifeMs))
    }
  }

  const handleClick = (e: React.MouseEvent) => {
    const root = wrapRef.current
    if (!root || finalMsg) return
    const rect = root.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    spawnCompliment(x, y)
  }

  const spawnCentered = () => {
    const root = wrapRef.current
    if (!root) return
    const rect = root.getBoundingClientRect()
    const x = rect.width * (0.5 + (Math.random() - 0.5) * 0.35)
    const y = rect.height * (0.55 + (Math.random() - 0.5) * 0.25)
    spawnCompliment(x, y)
  }

  useEffect(() => {
    // spawn one on mount for effect
    const t = setTimeout(spawnCentered, 300)
    return () => clearTimeout(t)
  }, [])

  const onPopConfetti = (id: number, e: React.MouseEvent) => {
    e.stopPropagation()
    setConfetti((c) => c.map((k) => (k.id === id ? { ...k, popped: true } : k)))
    window.setTimeout(() => setConfetti((c) => c.filter((k) => k.id !== id)), 250)
  }

  const shareScene = async () => {
    setShareHint(null)
    const text = 'Sprinkling compliments for Alisha ✨ Happy Birthday! 🎉❤️'
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Compliment Quest', text })
        setShareHint('Shared!')
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        setShareHint('Copied to clipboard')
      } else {
        setShareHint('Share not supported')
      }
    } catch {
      setShareHint('Share canceled')
    } finally {
      setTimeout(() => setShareHint(null), 1500)
    }
  }

  return (
    <div
      ref={wrapRef}
      className="cq-root"
      onClick={handleClick}
      role="button"
      aria-label="Click anywhere to show a compliment"
      tabIndex={0}
    >
      {/* background particles overlay */}
      <div aria-hidden className="particles" />

      {/* floating compliments */}
      {active.map((c) => (
        <div
          key={c.id}
          className={`compliment ${c.variant}`}
          style={{ left: c.x, top: c.y, ['--life' as any]: `${c.lifeMs}ms` }}
        >
          <div className="text">{c.text}</div>
          <div className="emoji-burst">
            {c.emojis.map((em, i) => (
              <span
                key={i}
                className="p"
                style={{
                  ['--a' as any]: `${(360 / c.emojis.length) * i}deg`,
                  ['--r' as any]: `${14 + (i % 3) * 8}px`,
                  ['--d' as any]: `${80 + i * 40}ms`,
                }}
              >
                {em}
              </span>
            ))}
          </div>
        </div>
      ))}

      {/* interactive confetti pieces */}
      {confetti.map((f) => (
        <div
          key={f.id}
          className={`confetti ${f.popped ? 'pop' : ''}`}
          style={{
            left: f.x,
            top: f.y,
            ['--h' as any]: f.hue,
            ['--dur' as any]: `${f.dur}ms`,
            ['--dx' as any]: `${f.drift}px`,
          }}
          onClick={(e) => onPopConfetti(f.id, e)}
          title="Pop!"
        />
      ))}

      {/* Mini-event overlays */}
      {miniEvent && (
        <div className="mini" aria-hidden>
          {miniEvent === 'balloon' && <div className="mini-balloon"><div className="string" /></div>}
          {miniEvent === 'gift' && (
            <div className="mini-gift">
              <div className="lid" />
              <div className="box" />
              <div className="ribbon" />
            </div>
          )}
          {miniEvent === 'fireworks' && (
            <div className="mini-fireworks">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="ring" style={{ ['--d' as any]: `${i * 90}ms`, ['--h' as any]: `${(i * 60) % 360}` }} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* UI bar */}
      <div className="controls" onClick={(e) => e.stopPropagation()}>
        <div className="bar">
          <button className="btn" onClick={spawnCentered}>Continue</button>
          <button className="btn subtle" onClick={shareScene} title="Share">Share</button>
          <button className="btn subtle" onClick={next} title="Next chapter">Next</button>
        </div>
        <div className="meta">Compliments: {Math.min(count, pool.length)}/{pool.length}</div>
        {shareHint && <div className="hint small">{shareHint}</div>}
      </div>

      {/* Final message */}
      {finalMsg && (
        <div className="final">
          <div className="final-text">
            You are truly amazing, Alisha!<br />Happy Birthday 🎉❤️
          </div>
          <div className="final-actions">
            <button className="btn" onClick={next}>Continue</button>
            <button className="btn subtle" onClick={shareScene}>Share</button>
          </div>
        </div>
      )}

      <style>{`
        .cq-root {
          position: relative;
          min-height: 100vh;
          width: 100%;
          overflow: hidden;
          background: radial-gradient(1200px 800px at 50% 40%, rgba(255,255,255,0.05), transparent 60%),
                      linear-gradient(160deg, #0b1020 0%, #0a1230 60%, #0a0f1a 100%);
          color: #e9eefc;
          cursor: crosshair;
        }

        /* soft animated particles layer */
        .particles {
          position: absolute; inset: -20%;
          background:
            radial-gradient(2px 2px at 20% 30%, rgba(255,255,255,0.15), transparent) repeat,
            radial-gradient(2px 2px at 60% 70%, rgba(255,255,255,0.12), transparent) repeat,
            radial-gradient(2px 2px at 80% 20%, rgba(255,255,255,0.1), transparent) repeat;
          background-size: 280px 280px, 320px 320px, 360px 360px;
          filter: blur(0.2px);
          animation: drift 30s linear infinite;
          pointer-events: none;
        }
        @keyframes drift {
          0% { transform: translate3d(0, 0, 0) }
          50% { transform: translate3d(-2%, -3%, 0) }
          100% { transform: translate3d(0, 0, 0) }
        }

        .compliment {
          position: absolute;
          transform: translate(-50%, -50%);
          pointer-events: none;
          white-space: nowrap;
        }
        .compliment .text {
          padding: 10px 14px;
          border-radius: 14px;
          background: rgba(12, 18, 40, 0.7);
          border: 1px solid rgba(255, 255, 255, 0.18);
          box-shadow: 0 10px 40px rgba(0,0,0,0.35);
          backdrop-filter: blur(6px);
          font-size: clamp(16px, 2vw, 22px);
        }

        /* animation variants: in + hold + out (bind to --life) */
        .anim-slide { animation: slideIn 260ms ease-out, hold var(--life) linear 0ms both, fadeOut 420ms ease-in calc(var(--life) - 380ms) forwards; }
        .anim-fade  { animation: fadeInC 220ms ease-out, hold var(--life) linear 0ms both, fadeOut 420ms ease-in calc(var(--life) - 380ms) forwards; }
        .anim-bounce{ animation: bounceIn 320ms cubic-bezier(.2,1.2,.2,1), hold var(--life) linear 0ms both, fadeOut 420ms ease-in calc(var(--life) - 380ms) forwards; }
        .anim-spin  { animation: spinIn 320ms ease-out, hold var(--life) linear 0ms both, fadeOut 420ms ease-in calc(var(--life) - 380ms) forwards; }

        @keyframes slideIn { 0% { opacity:0; transform: translate(-50%, calc(-50% + 12px)) scale(.96) } 100% { opacity:1; transform: translate(-50%,-50%) scale(1) } }
        @keyframes fadeInC { from { opacity:0 } to { opacity:1 } }
        @keyframes bounceIn { 0% { opacity:0; transform: translate(-50%,-50%) scale(.7) } 60% { opacity:1; transform: translate(-50%,-50%) scale(1.08) } 100% { transform: translate(-50%,-50%) scale(1) } }
        @keyframes spinIn { 0% { opacity:0; transform: translate(-50%,-50%) scale(.9) rotate(-8deg) } 100% { opacity:1; transform: translate(-50%,-50%) scale(1) rotate(0) } }
        @keyframes hold { from { opacity: 1 } to { opacity: 1 } }
        @keyframes fadeOut { to { opacity: 0; transform: translate(-50%, -52%) scale(0.98) } }

        /* emoji sparkles burst around compliment */
        .emoji-burst {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .emoji-burst .p {
          position: absolute; left: 50%; top: 50%;
          transform: translate(-50%, -50%);
          opacity: 0;
          filter: drop-shadow(0 0 6px rgba(255,255,255,0.35));
          animation: sparkle 900ms ease-out forwards;
          animation-delay: var(--d, 0ms);
        }
        @keyframes sparkle {
          0% { opacity: 0; transform: translate(-50%, -50%) scale(0.4) }
          25% { opacity: 1 }
          100% {
            opacity: 0;
            transform:
              translate(calc(-50% + cos(var(--a)) * var(--r)), calc(-50% + sin(var(--a)) * var(--r)))
              scale(0.9);
          }
        }

        /* interactive confetti */
        .confetti {
          position: absolute;
          width: 8px; height: 10px;
          background: hsl(var(--h, 0) 90% 60%);
          transform: translate(-50%, -50%) rotate(0deg);
          border-radius: 2px;
          animation: confFall var(--dur, 1600ms) linear forwards;
          box-shadow: 0 0 8px rgba(255,255,255,0.25);
          cursor: pointer;
        }
        .confetti.pop {
          animation: confPop 220ms ease-out forwards;
        }
        @keyframes confFall {
          0% { opacity: 0; transform: translate(-50%, -50%) translateX(0) rotate(0) }
          10% { opacity: 1 }
          100% { opacity: 0.2; transform: translate(-50%, 40vh) translateX(var(--dx, 0)) rotate(160deg) }
        }
        @keyframes confPop {
          0% { opacity: 1; transform: translate(-50%, -50%) scale(1) }
          100% { opacity: 0; transform: translate(-50%, -60%) scale(1.6) }
        }

        /* Mini events */
        .mini { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
        .mini-balloon {
          width: 64px; height: 84px; border-radius: 32px;
          background: radial-gradient(circle at 30% 30%, #ffe0ef, #ff8cc4 60%, #ff5aa8);
          animation: miniRise 2s ease-out forwards;
          position: relative; filter: drop-shadow(0 10px 30px rgba(255,105,180,0.5));
        }
        .mini-balloon .string {
          position: absolute; left: 50%; bottom: -30px; width: 2px; height: 30px; background: rgba(255,255,255,0.8); transform: translateX(-50%);
        }
        @keyframes miniRise { from { transform: translateY(40px) scale(0.9) } to { transform: translateY(-40px) scale(1) } }

        .mini-gift { position: relative; width: 110px; height: 80px; }
        .mini-gift .box {
          position: absolute; bottom: 0; left: 0; right: 0; height: 66px; background: #ff6b6b; border-radius: 8px; box-shadow: 0 10px 30px rgba(0,0,0,0.35);
        }
        .mini-gift .lid {
          position: absolute; bottom: 58px; left: 0; right: 0; height: 24px; background: #ff8787; border-radius: 6px;
          transform-origin: 50% 100%;
          animation: lidOpen 1.2s ease forwards;
        }
        .mini-gift .ribbon {
          position: absolute; left: 50%; top: 0; width: 10px; height: 100%; background: rgba(255,255,255,0.8); transform: translateX(-50%);
        }
        @keyframes lidOpen { 0% { transform: rotate(0deg) } 40% { transform: rotate(-12deg) } 100% { transform: rotate(-22deg) } }

        .mini-fireworks { position: relative; width: 1px; height: 1px; }
        .mini-fireworks .ring {
          position: absolute; left: 0; top: 0; width: 18px; height: 18px; border: 3px solid hsl(var(--h,0) 90% 75% / 0.9); border-radius: 50%;
          transform: translate(-50%, -50%) scale(0.4);
          animation: ringExpand 900ms ease-out forwards;
          animation-delay: var(--d, 0ms);
          mix-blend-mode: screen;
        }
        @keyframes ringExpand {
          0% { opacity: 0.9; transform: translate(-50%, -50%) scale(0.4) }
          60% { opacity: 0.8 }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(16) }
        }

        .controls {
          position: absolute; inset: 0;
          display: grid; align-content: end; justify-items: center;
          padding: 24px 16px;
          pointer-events: none;
        }
        .controls .bar { pointer-events: auto; }
        .meta {
          margin-top: 8px; font-size: 12px; opacity: 0.8; text-align: center; pointer-events: none;
        }
        .btn {
          pointer-events: auto;
          padding: 10px 16px;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.28);
          background: rgba(16, 28, 60, 0.7);
          color: #fff;
          font-weight: 700;
          letter-spacing: 0.3px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.35);
          backdrop-filter: blur(6px);
          cursor: pointer;
          margin: 0 6px;
          transition: transform 0.15s ease, background 0.15s ease;
        }
        .btn:hover { transform: translateY(-1px); background: rgba(22, 34, 70, 0.75); }
        .btn.subtle { font-weight: 600; opacity: 0.9; }

        .hint {
          position: absolute; left: 50%; bottom: 74px;
          transform: translateX(-50%);
          color: #cbd5ff;
          font-size: 14px;
          opacity: 0.8;
          pointer-events: none;
          text-shadow: 0 0 10px rgba(255,255,255,0.12);
        }
        .hint.small { bottom: 108px; font-size: 12px; }

        .final {
          position: absolute; inset: 0;
          display: grid; place-items: center;
          background: radial-gradient(60% 50% at 50% 45%, rgba(255,255,255,0.06), transparent), rgba(0,0,0,0.35);
          backdrop-filter: blur(2px);
          animation: fadeInC 300ms ease both;
        }
        .final-text {
          text-align: center;
          font-size: clamp(28px, 6vw, 64px);
          font-weight: 1000;
          line-height: 1.1;
          text-shadow: 0 0 18px rgba(255,255,255,0.35);
          margin-bottom: 12px;
        }
        .final-actions { display: flex; gap: 8px; }
      `}</style>
    </div>
  )
}
