import { useEffect, useMemo, useState } from 'react'
import { useStoryStore } from '@/store/storyStore'
import { sounds } from '@/utils/audio'
import { preloadFinaleAssets } from '@/chapters/finalePreload'

// Light background slideshow (scoped to Letter only)
function BackgroundSlideshow({ urls }: { urls: string[] }) {
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    if (urls.length <= 1) return
    const FADE_MS = 2000
    const HOLD_MS = 1500
    const handle = setInterval(() => {
      setIdx((i) => (i + 1) % urls.length)
    }, FADE_MS + HOLD_MS + FADE_MS)
    return () => clearInterval(handle)
  }, [urls.length])
  if (!urls.length) return null
  return (
    <div className="bg-slideshow" aria-hidden="true">
      {urls.map((u, i) => (
        <img key={u + i} className={`bg-img ${i === idx ? 'show' : ''}`} src={u} alt="" loading="eager" decoding="async" />
      ))}
      <div className="bg-scrim" />
      {/* slideshow styles are scoped to Letter via unique class names */}
      <style>{`
        .bg-slideshow {
          position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;
          background: radial-gradient(80% 80% at 50% 50%, #0a0f1f 0%, #060910 100%);
        }
        .bg-img {
          position: absolute;
          left: 50%; top: 50%;
          transform: translate(-50%, -50%);
          width: auto; height: auto;           /* no resize */
          max-width: none; max-height: none;   /* allow original size even if larger than viewport */
          opacity: 0;
          transition: opacity 2000ms ease-in-out;
          filter: blur(1px) brightness(1.25) saturate(1.05);
          mix-blend-mode: screen; /* keeps it light behind content */
        }
        .bg-img.show { opacity: 0.26; } /* subtle lightness */
        .bg-scrim { position: absolute; inset: 0;
          background: radial-gradient(60% 60% at 50% 50%, rgba(12,16,32,0.35), rgba(6,9,16,0.6));
        }
      `}</style>
    </div>
  )
}

export function Letter() {
  useEffect(() => {
    preloadFinaleAssets()
  }, [])

  const [text, setText] = useState('')
  const { next } = useStoryStore()

  // Pick 3 photos from src/assets/alisha (place her pics there)
  const photoUrls = useMemo(() => {
    const mods = import.meta.glob('/src/assets/alisha/**/*.{png,jpg,jpeg,webp,gif}', { eager: true, as: 'url' }) as Record<string, string>
    return Object.values(mods).slice(0, 3)
  }, [])

  const content = `It feels a little unreal writing this today. I’ve waited for your birthday just to say all those things my heart keeps whispering every day 💭💖

You know, life has this strange habit of becoming extra bright when you’re around 🌞 Even your small “hmm” on text can fix a whole mood 😌💬

I still remember those random moments — our funny talks, late-night chats, and how they slowly became my comfort space 🌙💫 You turned ordinary hours into memories I never want to forget.

You’ve changed my world in quiet ways — through your kindness, your calmness, and that spark only you have ✨ I’ve learned what genuine connection feels like, all because of you 💕

I admire your patience, your dreams, and the way you make people feel seen 👀 Tum waise hi raho — thoda crazy, thoda caring, poora amazing 😄❤️

Sometimes I think… what if on OmeTV I never met you? Or what if you hadn’t told your lovely name — Alisha (which is now the most beautiful word for me) 💫 I guess it was pure luck 🍀

Never thought that a random girl on OmeTV would end up being so awesome 😍

Let’s leave that story there — because honestly, words will always fall short to express what I feel 🥹💌

On your special day, I just want the world to treat you gently — the way you truly deserve 🌍💖 May you always find reasons to smile, even when life gets a little messy 😊🌸

And hey, pick yourself up to your prime and chase every dream you want 🚀 Don’t think about that guy (sorry, I always forget his name 😅) — it’s his loss for not getting a girl like you 😌

Fun fact: I didn’t get that girl either 😆

Thank you for being you — for existing, for staying, and for making my life a little more poetic without even trying ✍️💗
Never change. You’re already the best version of yourself 🌷

You deserve every bit of joy the universe can possibly send your way 🌈💫
Happy Birthday, Alisha — with all my heart ❤️`

  // Word-by-word reveal (faster + smoother pauses)
  useEffect(() => {
    let cancelled = false
    setText('')
    const parts = content.split(/(\s+)/)
    let i = 0
    const step = () => {
      if (cancelled || i >= parts.length) return
      const token = parts[i]
      setText((prev) => prev + token)
      const isWord = token.trim().length > 0
      const hasNewline = token.includes('\n')
      const punctPause = /[.!?…]$/.test(token)
      let delay = isWord ? 180 : 24
      if (punctPause) delay += 200
      if (hasNewline) delay += 260
      if (isWord) { try { sounds.type.play() } catch {} }
      i++
      if (i < parts.length) setTimeout(step, delay)
    }
    const t = setTimeout(step, 200)
    return () => { cancelled = true; clearTimeout(t) }
  }, [content])

  return (
    <div className="letter-root">
      <BackgroundSlideshow urls={photoUrls} />

      <h2 className="letter-title">Some words for the birthday girl</h2>

      <div className="letter-card">
        {text}
      </div>

      <button className="letter-next" onClick={next}>Next</button>

      <style>{`
        .letter-root {
          position: relative; min-height: 100vh;
          display: grid; place-items: center; padding: 16px;
        }
        .letter-title {
          position: absolute; top: 24px; left: 50%; transform: translateX(-50%);
          margin: 0; font-size: clamp(18px, 3.2vw, 24px); font-weight: 800; letter-spacing: 0.02em;
          color: #ff79c6; text-shadow: 0 0 10px rgba(255,121,198,0.35), 0 0 24px rgba(255,121,198,0.2);
          z-index: 1;
        }
        .letter-card {
          width: 780px; max-width: 92vw;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(148,163,184,0.28);
          padding: 24px; border-radius: 16px; line-height: 1.6; white-space: pre-wrap; color: #e5e7eb;
          box-shadow: 0 12px 40px rgba(0,0,0,0.35); backdrop-filter: blur(6px);
          animation: fadeUp 420ms ease both; z-index: 1;
        }
        .letter-next {
          margin-top: 16px; padding: 10px 16px; border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.35); background: linear-gradient(90deg,#fff,#ffe6f3);
          color: #0a1022; font-weight: 700; cursor: pointer; z-index: 1;
        }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: translateY(0) } }
      `}</style>
    </div>
  )
}
