// Extremely light confetti loader (placeholder). For production swap with canvas-confetti.
export function burstConfetti() {
  const el = document.createElement('div')
  el.style.position = 'fixed'
  el.style.inset = '0'
  el.style.pointerEvents = 'none'
  el.style.zIndex = '9999'
  for (let i = 0; i < 120; i++) {
    const p = document.createElement('span')
    p.style.position = 'absolute'
    p.style.left = Math.random() * 100 + '%'
    p.style.top = '-10px'
    p.style.width = '8px'
    p.style.height = '14px'
    p.style.background = `hsl(${Math.floor(Math.random() * 360)},90%,60%)`
    p.style.transform = `rotate(${Math.random() * 360}deg)`
    p.style.transition = 'transform 2.2s ease, top 2.2s ease, opacity 2.2s ease'
    el.appendChild(p)
    requestAnimationFrame(() => {
      p.style.top = '110%'
      p.style.opacity = '0'
      p.style.transform += ' translateY(100vh)'
    })
  }
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 2500)
}
