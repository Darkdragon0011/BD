import { useEffect, useMemo, useRef, useState } from 'react'
import { useStoryStore } from '@/store/storyStore'
import { sounds } from '@/utils/audio'

type Phase =
  | 'greeting'
  | 'nameGlow'
  | 'nameBlast'
  | 'atFirst'
  | 'wishWords'
  | 'chatgptPrompt'
  | 'stopped'
  | 'realized'
  | 'blackout'
  | 'soGlowSlow'
  | 'soGlowFast'
  | 'soBlast'
  | 'balloons'    // keep only balloons (removed trailer, hbPhoto)

const wishLine = 'I was thinking to send birthday wishes like this…'
const realizedLine = 'I realized… I want to do something special.'
const chatgptPrompt = 'how to wish birthday to cutest girl of this world'

export function Intro() {
  const { next } = useStoryStore()

  const [phase, setPhase] = useState<Phase>('greeting')

  // word-by-word states
  const [wishWordsCount, setWishWordsCount] = useState(0)
  const wishWords = useMemo(() => wishLine.split(' '), [])
  const [realizeWordsCount, setRealizeWordsCount] = useState(0)
  const realizeWords = useMemo(() => realizedLine.split(' '), [])
  const specialIndex = useMemo(
    () =>
      realizeWords.findIndex(
        (w) => w.replace(/[^\w]/g, '').toLowerCase() === 'special'
      ),
    [realizeWords]
  )
  const [dimOthers, setDimOthers] = useState(false)

  // typing state for ChatGPT prompt
  const [typed, setTyped] = useState('')
  const typeIntervalRef = useRef<number | null>(null)

  // HB overlay sequence within balloons
  const [showHappy, setShowHappy] = useState(false)
  const [showBirthday, setShowBirthday] = useState(false)
  const [showTo, setShowTo] = useState(false)
  const [showAlisha, setShowAlisha] = useState(false)

  // NEW: looping rockets and blasts while in balloons
  type Rocket = { id: number; left: number; hue: number; dur: number }
  type Blast = { id: number; type: 'ring' | 'flash'; left?: number; top?: number; hue?: number }
  const [rockets, setRockets] = useState<Rocket[]>([])
  const [blasts, setBlasts] = useState<Blast[]>([])
  const rocketTimerRef = useRef<number | null>(null)
  const flashTimerRef = useRef<number | null>(null)
  const rocketIdRef = useRef(1)
  const blastIdRef = useRef(1)
  const [canContinue, setCanContinue] = useState(false)

  // ADD: balloon specs (randomized positions, timing, sizes, hues, drift)
  const balloons = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const r1 = Math.sin(i * 37.77) * 0.5 + 0.5
        const r2 = Math.cos(i * 19.33) * 0.5 + 0.5
        return {
          left: 2 + Math.round(r1 * 96),        // 2%..98%
          delay: (r2 * 3.5).toFixed(2),         // 0..3.5s
          scale: (0.75 + r1 * 0.9).toFixed(2),  // 0.75..1.65
          hue: Math.round(360 * r1),
          drift: r2,                             // 0..1 (later mapped to pixels)
        }
      }),
    []
  )

  // Kickoff: greeting -> glow -> blast -> at first
  useEffect(() => {
    try { sounds.ambient.play() } catch {}
    const t1 = setTimeout(() => setPhase('nameGlow'), 900)
    const t2 = setTimeout(() => {
      setPhase('nameBlast')
      try { sounds.chime.play() } catch {}
    }, 2200)
    const t3 = setTimeout(() => setPhase('atFirst'), 3600)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [])

  // "At first" → word-by-word wish
  useEffect(() => {
    if (phase !== 'atFirst') return
    const t = setTimeout(() => setPhase('wishWords'), 1500)
    return () => clearTimeout(t)
  }, [phase])

  // Word-by-word: wish line
  useEffect(() => {
    if (phase !== 'wishWords') return
    setWishWordsCount(0)
    const reveal = () => {
      setWishWordsCount((c) => {
        if (c < wishWords.length) {
          if (c % 2 === 0) { try { sounds.type.play() } catch {} }
          return c + 1
        }
        return c
      })
    }
    const int = setInterval(reveal, 180)
    const done = setTimeout(() => {
      clearInterval(int as any)
      setTimeout(() => setPhase('chatgptPrompt'), 700)
    }, wishWords.length * 190 + 500)
    return () => { clearInterval(int as any); clearTimeout(done) }
  }, [phase, wishWords.length])

  // ChatGPT prompt typing simulation (with read delay ~3.5s)
  useEffect(() => {
    if (phase !== 'chatgptPrompt') return
    setTyped('')
    let i = 0
    typeIntervalRef.current = window.setInterval(() => {
      setTyped(chatgptPrompt.slice(0, i + 1))
      if (i % 3 === 0) { try { sounds.type.play() } catch {} }
      i++
      if (i >= chatgptPrompt.length) {
        if (typeIntervalRef.current) clearInterval(typeIntervalRef.current)
        const readDelayMs = 3500
        setTimeout(() => setPhase('stopped'), readDelayMs)
      }
    }, 40)
    return () => { if (typeIntervalRef.current) clearInterval(typeIntervalRef.current) }
  }, [phase])

  // "Then I stopped it" -> realized
  useEffect(() => {
    if (phase !== 'stopped') return
    const t = setTimeout(() => setPhase('realized'), 1100)
    return () => clearTimeout(t)
  }, [phase])

  // Word-by-word: realized line with "special" highlight + dim rest
  useEffect(() => {
    if (phase !== 'realized') return
    setRealizeWordsCount(0)
    setDimOthers(false)

    const int = setInterval(() => {
      setRealizeWordsCount((c) => {
        const next = c + 1
        if (next <= realizeWords.length) {
          if (specialIndex !== -1 && next >= specialIndex + 1) setDimOthers(true)
          return next
        }
        return c
      })
    }, 170)

    const done = setTimeout(() => {
      clearInterval(int as any)
      setTimeout(() => setPhase('blackout'), 900)
    }, realizeWords.length * 180 + 1200)

    return () => { clearInterval(int as any); clearTimeout(done) }
  }, [phase, realizeWords.length, specialIndex])

  // Blackout → S O sequence
  useEffect(() => {
    if (phase !== 'blackout') return
    const t = setTimeout(() => setPhase('soGlowSlow'), 4500)
    return () => clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'soGlowSlow') return
    const t = setTimeout(() => setPhase('soGlowFast'), 2200)
    return () => clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'soGlowFast') return
    const t = setTimeout(() => {
      setPhase('soBlast')
      try { sounds.chime.play() } catch {}
    }, 1600)
    return () => clearTimeout(t)
  }, [phase])

  // After white blast → balloons
  useEffect(() => {
    if (phase !== 'soBlast') return
    const t = setTimeout(() => setPhase('balloons'), 1100)
    return () => clearTimeout(t)
  }, [phase])

  // Balloons: overlay text sequence (no auto-next), then enable Continue
  useEffect(() => {
    if (phase !== 'balloons') return
    setShowHappy(false); setShowBirthday(false); setShowTo(false); setShowAlisha(false)
    setCanContinue(false)

    const t1 = setTimeout(() => setShowHappy(true), 1000)   // Happy
    const t2 = setTimeout(() => setShowBirthday(true), 2500) // Birthday
    const t3 = setTimeout(() => setShowTo(true), 4000)       // To
    const t4 = setTimeout(() => setShowAlisha(true), 5500)   // Alisha
    const t5 = setTimeout(() => setCanContinue(true), 7000)  // Show Continue

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); clearTimeout(t5) }
  }, [phase])

  // NEW: spawn rockets randomly while in balloons
  useEffect(() => {
    if (phase !== 'balloons') return
    const spawnRocket = () => {
      const id = rocketIdRef.current++
      const left = Math.floor(8 + Math.random() * 84) // 8%..92%
      const hue = Math.floor(Math.random() * 360)
      const dur = 1200 + Math.random() * 900 // 1.2s..2.1s
      setRockets((rs) => [...rs, { id, left, hue, dur }])
      // auto-clean rocket after flight
      setTimeout(() => {
        // spawn a ring blast near the top when rocket finishes
        const bid = blastIdRef.current++
        setBlasts((bs) => [...bs, { id: bid, type: 'ring', left, top: 12 + Math.random() * 18, hue }])
        setRockets((rs2) => rs2.filter((r) => r.id !== id))
        // remove the ring after anim
        setTimeout(() => setBlasts((bs2) => bs2.filter((b) => b.id !== bid)), 900)
      }, dur)
      // schedule next rocket
      const nextIn = 700 + Math.random() * 1500
      rocketTimerRef.current = window.setTimeout(spawnRocket, nextIn)
    }
    rocketTimerRef.current = window.setTimeout(spawnRocket, 600)
    return () => { if (rocketTimerRef.current) clearTimeout(rocketTimerRef.current) }
  }, [phase])

  // NEW: occasional full-screen victory flash while in balloons
  useEffect(() => {
    if (phase !== 'balloons') return
    const spawnFlash = () => {
      const id = blastIdRef.current++
      setBlasts((bs) => [...bs, { id, type: 'flash' }])
      try { sounds.chime.play() } catch {}
      setTimeout(() => setBlasts((bs2) => bs2.filter((b) => b.id !== id)), 800)
      // schedule next flash
      const nextIn = 4500 + Math.random() * 4500
      flashTimerRef.current = window.setTimeout(spawnFlash, nextIn)
    }
    flashTimerRef.current = window.setTimeout(spawnFlash, 3800)
    return () => { if (flashTimerRef.current) clearTimeout(flashTimerRef.current) }
  }, [phase])

  // Cleanup spawners when leaving balloons
  useEffect(() => {
    if (phase === 'balloons') return
    if (rocketTimerRef.current) clearTimeout(rocketTimerRef.current)
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current)
  }, [phase])

  return (
    <div className="intro-root">
      {/* HI ALISHA (normal) */}
      {phase === 'greeting' && (
        <div className="center-fade">
          <h1 className="greet-title">Hi <span>Alisha</span></h1>
        </div>
      )}

      {/* HI ALISHA (glow up) */}
      {phase === 'nameGlow' && (
        <div className="center-fade">
          <h1 className="greet-title">Hi <span className="pink-glow glowUp">Alisha</span></h1>
        </div>
      )}

      {/* HI ALISHA (pink blast) */}
      {phase === 'nameBlast' && (
        <div className="center-fade">
          <div className="pink-flash" />
          <h1 className="greet-title">Hi <span className="pink-glow strong">Alisha</span></h1>
        </div>
      )}

      {/* AT FIRST */}
      {phase === 'atFirst' && (
        <div className="center-fade">
          <div className="fade-line timed">At first</div>
        </div>
      )}

      {/* WORD-BY-WORD WISH */}
      {phase === 'wishWords' && (
        <div className="center-fade">
          <div className="line words">
            {wishWords.slice(0, wishWordsCount).map((w, i) => (
              <span key={i} className="word">{w}&nbsp;</span>
            ))}
          </div>
        </div>
      )}

      {/* CHATGPT PROMPT TYPING */}
      {phase === 'chatgptPrompt' && (
        <div className="center-fade">
          <div className="chatgpt">
            <div className="chatgpt-tag">ChatGPT:</div>
            <div className="chatgpt-line">
              {typed}
              <span className="cursor">▌</span>
            </div>
          </div>
        </div>
      )}

      {/* THEN I STOPPED IT */}
      {phase === 'stopped' && (
        <div className="center-fade">
          <div className="twist">Then I stopped it.</div>
        </div>
      )}

      {/* REALIZED… SPECIAL */}
      {phase === 'realized' && (
        <div className="center-fade">
          <div className={`line words ${dimOthers ? 'dim-others' : ''}`}>
            {realizeWords.slice(0, realizeWordsCount).map((w, i) => {
              const isSpecial = w.replace(/[^\w]/g, '').toLowerCase() === 'special'
              return (
                <span
                  key={i}
                  className={`word ${isSpecial && realizeWordsCount >= i + 1 ? 'special-zoom' : ''}`}
                >
                  {w}&nbsp;
                </span>
              )
            })}
          </div>
        </div>
      )}

      {/* BLACKOUT */}
      {phase === 'blackout' && <div className="blackout" />}

      {/* S O GLOW SLOW */}
      {phase === 'soGlowSlow' && (
        <div className="center-fade">
          <div className="so so-slow">S&nbsp;O</div>
        </div>
      )}

      {/* S O GLOW FAST */}
      {phase === 'soGlowFast' && (
        <div className="center-fade">
          <div className="so so-fast">S&nbsp;O</div>
        </div>
      )}

      {/* S O WHITE BLAST */}
      {phase === 'soBlast' && (
        <div className="center-fade">
          <div className="white-blast" />
          <div className="so so-blast">S&nbsp;O</div>
        </div>
      )}

      {/* BALLOONS + OVERLAY TITLES + ROCKETS/BLASTS + CONTINUE */}
      {phase === 'balloons' && (
        <div className="balloons-wrap">
          {/* looped balloons */}
          {balloons.map((b, i) => (
            <div
              key={i}
              className="balloon"
              style={{
                left: `${b.left}%`,
                animationDelay: `${b.delay}s`,
                // use CSS var for horizontal drift so it works with keyframe transforms
                ['--dx' as any]: `${(b.drift - 0.5) * 14}px`,
                transform: `scale(${b.scale})`,
                background: `radial-gradient(circle at 30% 30%, hsla(${b.hue} 90% 70% / 0.95), hsla(${b.hue} 90% 55% / 0.95) 60%, hsla(${b.hue} 90% 45% / 0.9))`
              }}
            >
              <div className="string" />
            </div>
          ))}

          {/* rockets */}
          {rockets.map((r) => (
            <div
              key={r.id}
              className="rocket"
              style={{
                left: `${r.left}%`,
                animationDuration: `${r.dur}ms`,
                background: `linear-gradient(180deg, hsla(${r.hue} 95% 65% / 1) 0%, hsla(${r.hue} 95% 55% / 1) 100%)`
              }}
            >
              <div className="rocket-trail" />
              <div className="rocket-spark" />
            </div>
          ))}

          {/* blasts (ring or screen flash) */}
          {blasts.map((b) =>
            b.type === 'ring' ? (
              <div
                key={b.id}
                className="blast-ring"
                style={{
                  left: `${b.left}%`,
                  top: `${b.top}%`,
                  borderColor: `hsla(${b.hue ?? 0} 95% 80% / 0.9)`
                }}
              />
            ) : (
              <div key={b.id} className="blast-flash" />
            )
          )}

          {/* overlay text */}
          <div className="hb-overlay">
            {showHappy && <div className="hb-word fadeInUp1">Happy</div>}
            {showBirthday && <div className="hb-word fadeInUp2">Birthday</div>}
            {showTo && <div className="hb-word fadeInUp2">To</div>}
            {showAlisha && (
              <div className="hb-word alisha">
                <div className="alisha-anim play pink">
                  {'ALISHA'.split('').map((ch, i) => (
                    <span key={i} className="letter-wrap" style={{ ['--d' as any]: `${i * 60}ms` }}>
                      <span className="letter-base">{ch}</span>
                      <span className="shard top">{ch}</span>
                      <span className="shard bottom">{ch}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Continue button */}
          {canContinue && (
            <div className="continue-wrap">
              <button className="continue-btn" onClick={() => next()}>
                Continue
              </button>
            </div>
          )}
        </div>
      )}

      {/* Styles */}
      <style>{`
        .intro-root {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          width: 100%;
          overflow: hidden;
          background: radial-gradient(1200px 800px at 50% 40%, rgba(255,255,255,0.05), transparent 60%),
                      linear-gradient(180deg, #0b1020, #0a0f1a 60%, #070b14);
          color: #e9eefc;
          user-select: none;
        }
        .center-fade {
          position: absolute; inset: 0;
          display: flex; align-items: center; justify-content: center;
          animation: fadeIn 0.6s ease both;
          text-align: center; padding: 0 20px;
        }
        .greet-title {
          font-size: clamp(64px, 10vw, 160px);
          font-weight: 900; letter-spacing: 1px; line-height: 0.92;
          text-shadow: 0 0 24px rgba(255, 255, 255, 0.12);
        }
        .pink-glow {
          color: #ffd6f6;
          text-shadow:
            0 0 12px rgba(255, 105, 180, 0.8),
            0 0 26px rgba(255, 105, 180, 0.35),
            0 0 42px rgba(255, 20, 147, 0.25);
          transition: text-shadow 0.8s ease, color 0.8s ease, transform 0.6s ease;
        }
        .glowUp { animation: glowRise 1.2s ease both; }
        .pink-glow.strong {
          transform: scale(1.06);
          text-shadow:
            0 0 18px rgba(255, 105, 180, 0.9),
            0 0 38px rgba(255, 105, 180, 0.6),
            0 0 68px rgba(255, 20, 147, 0.5);
        }
        .pink-flash {
          position: absolute; width: 220vmax; height: 220vmax;
          background: radial-gradient(circle at center, rgba(255, 105, 180, 0.55), rgba(255, 105, 180, 0.22) 40%, rgba(255, 105, 180, 0) 60%);
          border-radius: 50%;
          animation: blastExpand 1.2s ease-out forwards;
          pointer-events: none; mix-blend-mode: screen; filter: blur(3px);
        }

        .fade-line {
          font-size: clamp(28px, 4.2vw, 48px); opacity: 0.95;
        }
        .fade-line.timed { animation: fadeIn 0.4s ease both, fadeAway 0.9s ease 0.6s forwards; }

        .line.words {
          font-size: clamp(24px, 3.6vw, 40px);
          line-height: 1.25; max-width: 1000px;
        }
        .word { display: inline-block; animation: fadeInUp 0.3s ease both; }

        .chatgpt {
          width: min(820px, 92vw);
          background: #0f1426; border: 1px solid #233; border-radius: 16px;
          padding: 14px 16px; box-shadow: 0 10px 40px rgba(0,0,0,0.35);
          text-align: left; animation: fadeIn 0.6s ease both;
        }
        .chatgpt-tag { color: #9fb6ff; font-weight: 700; margin-bottom: 6px; }
        .chatgpt-line {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
          font-size: clamp(16px, 2.2vw, 20px); color: #e9eefc;
        }
        .cursor { display: inline-block; width: 8px; margin-left: 2px; background: #e9eefc; animation: blink 1s steps(1) infinite; }

        .twist {
          font-size: clamp(28px, 4vw, 46px);
          transform: rotate(-1deg) scale(1.02);
          text-shadow: 0 0 14px rgba(255,255,255,0.1);
          animation: fadeIn 0.6s ease both;
        }
        .dim-others .word { opacity: 0.18; transition: opacity 0.4s ease; }
        .dim-others .word.special-zoom { opacity: 1; }
        .special-zoom {
          color: #ffd6f6;
          text-shadow: 0 0 16px rgba(255,105,180,0.6), 0 0 36px rgba(255,105,180,0.3);
          animation: popZoom 0.6s ease both;
        }

        .blackout { position: absolute; inset: 0; background: #000; animation: fadeIn 0.6s ease both; }

        .so {
          font-size: clamp(80px, 20vw, 28rem); font-weight: 1000; letter-spacing: 0.08em;
          text-shadow: 0 0 18px rgba(255,255,255,0.12), 0 0 44px rgba(255,255,255,0.06);
          filter: hue-rotate(0deg);
          transition: text-shadow 0.2s ease, transform 0.2s ease; will-change: filter, text-shadow, transform;
        }
        .so-slow { animation: hueSpin 4s linear infinite, glowPulse 1.6s ease-in-out infinite; }
        .so-fast { animation: hueSpin 0.4s linear infinite, glowPulse 0.6s ease-in-out infinite; text-shadow: 0 0 22px rgba(255,255,255,0.18), 0 0 64px rgba(255,255,255,0.14); transform: scale(1.04); }
        .so-blast { animation: hueSpin 0.25s linear infinite; text-shadow: 0 0 28px rgba(255,255,255,0.8), 0 0 120px rgba(255,255,255,0.65); transform: scale(1.1); }
        .white-blast {
          position: absolute; inset: -20%;
          background: radial-gradient(circle at center, rgba(255,255,255,0.96), rgba(255,255,255,0.85) 35%, rgba(255,255,255,0.2) 70%, rgba(255,255,255,0) 85%);
          mix-blend-mode: screen; animation: whiteFlash 0.9s ease-out forwards; pointer-events: none; filter: blur(2px);
        }

        /* Balloons */
        .balloons-wrap {
          position: absolute; inset: 0; overflow: hidden;
          background: radial-gradient(1200px 800px at 50% 40%, rgba(255,255,255,0.05), transparent 60%),
                      linear-gradient(180deg, #0b1020, #0a0f1a 60%, #070b14);
        }
        .balloon {
          position: absolute; bottom: -18vh;
          width: 48px; height: 64px;
          border-radius: 26px 26px 24px 24px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.25);
          animation: rise 7.2s linear infinite;
          filter: saturate(1.1);
        }
        .balloon::after {
          content: '';
          position: absolute; bottom: -6px; left: 50%;
          width: 10px; height: 10px; background: inherit;
          transform: translateX(-50%) rotate(45deg);
          clip-path: polygon(0 0, 100% 0, 50% 100%); filter: brightness(0.9);
        }
        .string {
          position: absolute; bottom: -28px; left: 50%;
          width: 1.5px; height: 28px; background: rgba(255,255,255,0.6);
          transform: translateX(-50%); opacity: 0.75;
        }
        @keyframes rise {
          0%   { transform: translateX(var(--dx, 0)) translateY(0) }
          50%  { transform: translateX(var(--dx, 0)) translateY(-50vh) }
          100% { transform: translateX(var(--dx, 0)) translateY(-120vh) }
        }

        /* Rockets */
        .rocket {
          position: absolute; bottom: -32px;
          width: 10px; height: 24px; border-radius: 4px;
          transform: translate(-50%, 0);
          animation: rocketFly linear forwards;
          filter: drop-shadow(0 0 6px rgba(255,255,255,0.35));
        }
        .rocket-trail {
          position: absolute; bottom: -40px; left: 50%;
          width: 2px; height: 42px;
          background: linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,255,255,0));
          transform: translateX(-50%);
          animation: trailFlicker 0.2s linear infinite;
        }
        .rocket-spark {
          position: absolute; bottom: -8px; left: 50%;
          width: 10px; height: 10px; border-radius: 50%;
          background: radial-gradient(circle at 50% 50%, rgba(255,255,255,0.95), rgba(255,180,0,0.75));
          transform: translateX(-50%);
          filter: blur(0.5px);
          animation: sparkPulse 0.25s ease-in-out infinite;
        }
        @keyframes rocketFly {
          from { transform: translate(-50%, 0) }
          to   { transform: translate(-50%, -110vh) }
        }
        @keyframes trailFlicker {
          0%, 100% { opacity: 0.8 }
          50% { opacity: 1 }
        }
        @keyframes sparkPulse {
          0%, 100% { transform: translateX(-50%) scale(1) }
          50% { transform: translateX(-50%) scale(1.2) }
        }

        /* Blasts */
        .blast-ring {
          position: absolute;
          width: 14px; height: 14px;
          border: 3px solid #fff; border-radius: 50%;
          transform: translate(-50%, -50%) scale(0.4);
          animation: ringExpand 0.8s ease-out forwards;
          mix-blend-mode: screen;
        }
        @keyframes ringExpand {
          0% { opacity: 0.9; transform: translate(-50%, -50%) scale(0.4) }
          60% { opacity: 0.8 }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(18) }
        }
        .blast-flash {
          position: absolute; inset: -10%;
          background: radial-gradient(circle at 50% 50%, rgba(255,255,255,0.95), rgba(255,255,255,0.55) 40%, rgba(255,255,255,0.15) 70%, rgba(255,255,255,0));
          animation: flashOut 0.8s ease-out forwards;
          mix-blend-mode: screen; pointer-events: none; filter: blur(1px);
        }
        @keyframes flashOut {
          0% { opacity: 0 }
          25% { opacity: 1 }
          100% { opacity: 0 }
        }

        /* Overlay titles */
        .hb-overlay {
          position: absolute; inset: 0;
          display: grid; place-items: center;
          pointer-events: none;
        }
        .hb-word {
          font-size: clamp(38px, 8vw, 120px);
          font-weight: 1000; color: #fff;
          text-align: center; line-height: 1.05;
          text-shadow: 0 0 18px rgba(255,255,255,0.5), 0 0 46px rgba(255,255,255,0.25);
        }
        .hb-word + .hb-word { margin-top: 0.15em; }
        .fadeInUp1 { animation: fadeInUp 0.6s ease both; }
        .fadeInUp2 { animation: fadeInUp 0.6s ease both; }

        /* ALISHA glass-break rise */
        .hb-word.alisha { margin-top: 0.1em; }
        .alisha-anim { display: inline-flex; gap: 0.04em; font-size: clamp(42px, 9vw, 140px); font-weight: 1000; letter-spacing: 0.02em; }
        .alisha-anim.pink { color: #ffd6f6; text-shadow: 0 0 16px rgba(255,105,180,0.6), 0 0 36px rgba(255,105,180,0.3); }
        .letter-wrap { position: relative; display: inline-block; }
        .letter-base { opacity: 0; animation: baseOn 0.5s ease forwards; animation-delay: calc(0.9s + var(--d, 0ms)); }
        .shard { position: absolute; left: 0; top: 0; right: 0; bottom: 0; text-shadow: inherit; color: inherit; will-change: transform, opacity; }
        .alisha-anim.play .shard.top { clip-path: inset(0 0 50% 0); animation: shardTop 1.1s ease both; animation-delay: var(--d, 0ms); }
        .alisha-anim.play .shard.bottom { clip-path: inset(50% 0 0 0); animation: shardBottom 1.1s ease both; animation-delay: calc(60ms + var(--d, 0ms)); }
        @keyframes shardTop { 0% { opacity: 0; transform: translateY(140%) rotate(-6deg) } 40% { opacity: 1 } 55% { transform: translateY(0) translateX(-6px) rotate(-8deg) } 72% { transform: translateY(0) translateX(2px) rotate(-2deg) } 100% { transform: translateY(0) translateX(0) rotate(0) } }
        @keyframes shardBottom { 0% { opacity: 0; transform: translateY(140%) rotate(6deg) } 40% { opacity: 1 } 55% { transform: translateY(0) translateX(6px) rotate(8deg) } 72% { transform: translateY(0) translateX(-2px) rotate(2deg) } 100% { transform: translateY(0) translateX(0) rotate(0) } }
        @keyframes baseOn { to { opacity: 1 } }

        /* Continue button */
        .continue-wrap { position: absolute; inset: 0; display: grid; place-items: end center; padding-bottom: 7vh; pointer-events: none; }
        .continue-btn {
          pointer-events: auto;
          padding: 12px 22px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.3);
          background: rgba(10, 18, 40, 0.6); color: #fff; font-size: 16px; font-weight: 600;
          box-shadow: 0 10px 30px rgba(0,0,0,0.35);
          backdrop-filter: blur(6px); cursor: pointer;
          transition: transform 0.2s ease, background 0.2s ease;
        }
        .continue-btn:hover { transform: translateY(-2px); background: rgba(16, 28, 60, 0.7); }

        /* Shared keyframes */
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: translateY(0) } }
      `}</style>
    </div>
  )
}
