import { useEffect, useRef } from 'react'

export function Sparkles() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = ref.current!
    const ii = setInterval(() => {
      const s = document.createElement('span')
      const size = 2 + Math.random() * 3
      s.className = 'sparkle'
      s.style.position = 'absolute'
      s.style.left = Math.random() * 100 + '%'
      s.style.top = Math.random() * 100 + '%'
      s.style.width = `${size}px`
      s.style.height = `${size}px`
      s.style.background = 'white'
      s.style.borderRadius = '50%'
      s.style.opacity = '0.9'
      s.style.filter = 'blur(0.3px)'
      s.style.transition = 'transform 3s linear, opacity 3s linear'
      host.appendChild(s)
      requestAnimationFrame(() => {
        s.style.transform = 'translateY(-40px)'
        s.style.opacity = '0'
      })
      setTimeout(() => s.remove(), 3200)
    }, 180)
    return () => clearInterval(ii)
  }, [])
  return <div ref={ref} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }} />
}
