import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, OrbitControls, Stars, useTexture } from '@react-three/drei'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useStoryStore } from '@/store/storyStore'
import { Howl } from 'howler'

// enable texture cache for instant reuse
THREE.Cache.enabled = true

// ---------- Helper Components ----------
function RotatingTorus() {
  return (
    <mesh rotation={[0.3, 0.5, 0]}>
      <torusKnotGeometry args={[1, 0.3, 128, 32]} />
      <meshStandardMaterial color="#ff79c6" emissive="#ff79c6" emissiveIntensity={0.2} />
    </mesh>
  )
}

// Create gradient texture synchronously to avoid initial blank/gray frame
function useGradientTexture() {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 2048
    const ctx = canvas.getContext('2d')!
    const rg = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, canvas.width * 0.05,
      canvas.width / 2, canvas.height / 2, canvas.width * 0.7
    )
    rg.addColorStop(0, '#1b223f')
    rg.addColorStop(1, '#321a33')
    ctx.fillStyle = rg
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

/* Add: small radial glow texture for additive halos (no postprocessing) */
function useGlowTexture(size = 256) {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null)
  useEffect(() => {
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2)
    g.addColorStop(0.0, 'rgba(255,255,255,0.85)')
    g.addColorStop(0.4, 'rgba(255,200,220,0.35)')
    g.addColorStop(1.0, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.minFilter = THREE.LinearMipMapLinearFilter
    t.magFilter = THREE.LinearFilter
    t.anisotropy = 4
    setTex(t)
    return () => t.dispose()
  }, [size])
  return tex
}

function PhotoDome() {
  const texture = useGradientTexture()
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.02
  })
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[22, 96, 96]} />
      <meshStandardMaterial
        side={THREE.BackSide}
        map={texture}
        emissive="#ffffff"
        emissiveIntensity={0.08}
        emissiveMap={texture}
        metalness={0.5}
        roughness={0.2}
        envMapIntensity={0.6}
      />
    </mesh>
  )
}

// ---------- Photo Sphere ----------
function PhotoPlane({
  item,
  index,
  focusedId,
  setFocusedId,
  onFocusChange,
}: {
  item: any
  index: number
  focusedId: number | null
  setFocusedId: (v: number | null) => void
  onFocusChange?: (caption: string | null) => void
}) {
  const { url, pos, inward, phase, amp, caption } = item
  const meshRef = useRef<THREE.Group>(null)
  const tex = useTexture(url) as THREE.Texture
  const glowTex = useGlowTexture(256)
  const isFocused = focusedId === index
  const isDim = focusedId !== null && !isFocused
  const focusT = useRef(0) // 0..1 tween for focus

  // High quality sampling, no artificial downscale
  useEffect(() => {
    if (!tex) return
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 16
    tex.minFilter = THREE.LinearMipMapLinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = true
    tex.needsUpdate = true
  }, [tex])

  // Face inward and keep upright (not inverted)
  const baseQuat = useMemo(() => {
    const n = inward.clone().normalize()
    const worldUp = new THREE.Vector3(0, 1, 0)
    let up = worldUp.clone().sub(n.clone().multiplyScalar(worldUp.dot(n)))
    if (up.lengthSq() < 1e-6) up = new THREE.Vector3(1, 0, 0)
    up.normalize()
    const right = new THREE.Vector3().crossVectors(up, n).normalize()
    up.copy(new THREE.Vector3().crossVectors(n, right)).normalize()
    const m = new THREE.Matrix4().makeBasis(right, up, n)
    return new THREE.Quaternion().setFromRotationMatrix(m)
  }, [inward])

  // Aspect-correct upscale: scale the plane based on image aspect
  useEffect(() => {
    const m = meshRef.current
    const img: any = tex?.image
    if (!m || !img || !img.width || !img.height) return
    const aspect = img.width / img.height
    const baseH = 8.0 // larger for visibility
    const baseW = baseH * aspect
    m.scale.set(baseW, baseH, 1)
  }, [tex])

  // Gentle oscillation
  const tangents = useMemo(() => {
    const n = inward.clone().normalize()
    const up = Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)
    const t1 = new THREE.Vector3().crossVectors(up, n).normalize()
    const t2 = new THREE.Vector3().crossVectors(n, t1).normalize()
    return { t1, t2 }
  }, [inward])

  // Animate position + focus tween
  useFrame(({ clock, camera }, delta) => {
    const t = clock.elapsedTime
    const s = Math.sin(t * 0.6 + phase) * amp
    const c = Math.cos(t * 0.4 + phase * 0.8) * amp * 0.6
    if (!meshRef.current) return

    // base oscillated position
    const p = pos.clone()
    p.addScaledVector(tangents.t1, s)
    p.addScaledVector(tangents.t2, c)

    // tween focus
    const target = isFocused ? 1 : 0
    const k = 1 - Math.pow(1 - 0.22, delta * 60) // approx exp lerp
    focusT.current += (target - focusT.current) * k

    if (focusT.current > 0.001) {
      // Pull toward camera along camera-ray direction for this point
      const camDir = new THREE.Vector3().subVectors(camera.position, p).normalize()
      const pull = 6 // how much closer when fully focused
      p.addScaledVector(camDir, pull * focusT.current)
    }

    meshRef.current.position.copy(p)
  })

  // Click to focus/unfocus
  const onClick = () => {
    const newFocus = isFocused ? null : index
    setFocusedId(newFocus)
    onFocusChange?.(newFocus === null ? null : (caption ?? ''))
  }

  return (
    <group position={pos as any} quaternion={baseQuat as any} ref={meshRef}>
      {/* Base photo */}
      <mesh onClick={onClick} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = 'default')}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          side={THREE.DoubleSide}
          map={tex}
          metalness={0.2}
          roughness={0.4}
          envMapIntensity={isFocused ? 1.1 : 0.8}
          emissive="#ffffff"
          emissiveIntensity={isFocused ? 0.12 : 0.05}
          emissiveMap={tex}
          transparent={isDim}
          opacity={isDim ? 0.25 : 1}
        />
      </mesh>

      {/* Additive halo behind the photo for dreamy glow */}
      {glowTex && (
        <mesh scale={[1.25, 1.25, 1]} position={[0, 0, -0.0001]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={glowTex}
            color="#ffffff"
            transparent
            opacity={isFocused ? 0.6 : 0.35}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        </mesh>
      )}
    </group>
  )
}

function buildPhotoItems(urls: string[]) {
  const n = urls.length
  const phi = Math.PI * (3 - Math.sqrt(5))
  const items: any[] = []
  const R = 12 // spherical radius for placement

  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) * (2 / n)
    const r = Math.sqrt(1 - y * y)
    const theta = phi * i
    const x = Math.cos(theta) * r
    const z = Math.sin(theta) * r
    const pos = new THREE.Vector3(x * R, y * R, z * R)
    const inward = pos.clone().normalize().multiplyScalar(-1)

    // caption from filename
    const fname = urls[i].split('/').pop() || ''
    const base = fname.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ')
    const caption = base.charAt(0).toUpperCase() + base.slice(1)

    items.push({
      url: urls[i],
      pos,
      inward,
      caption,
      size: [1, 1], // plane scales by image aspect elsewhere
      phase: Math.random() * Math.PI * 2,
      amp: 0.2 * (0.8 + Math.random() * 0.4),
    })
  }

  return items
}

function PhotosGroup({ urls, onFocusChange }: { urls: string[]; onFocusChange?: (cap: string | null) => void }) {
  const groupRef = useRef<THREE.Group>(null)
  const items = useMemo(() => buildPhotoItems(urls), [urls])
  const [focusedId, setFocusedId] = useState<number | null>(null)

  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.06
  })

  return (
    <group ref={groupRef}>
      {items.map((item, i) => (
        <PhotoPlane
          key={i}
          item={item}
          index={i}
          focusedId={focusedId}
          setFocusedId={(v) => {
            setFocusedId(v)
            onFocusChange?.(v === null ? null : items[v]?.caption ?? null)
          }}
          onFocusChange={onFocusChange}
        />
      ))}
    </group>
  )
}

// ---------- Main Finale Scene ----------
export function Finale() {
  const { } = useStoryStore()

  const photoUrls = useMemo(() => {
    const mods = import.meta.glob('/src/assets/alisha/**/*.{png,jpg,jpeg,webp,gif}', {
      eager: true, as: 'url',
    }) as Record<string, string>
    return Object.values(mods).slice(0, 64)
  }, [])

  const howlRef = useRef<Howl | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  useEffect(() => () => { howlRef.current?.unload(); howlRef.current = null }, [])

  const toggleKesariya = () => {
    const h = howlRef.current
    if (!h) {
      howlRef.current = new Howl({
        src: ['/audio/kesariya.mp3'],
        html5: true,
        preload: true,
        volume: 0.9,
        onend: () => setIsPlaying(false),
      })
    }
    const player = howlRef.current!
    if (player.playing()) {
      player.pause()
      setIsPlaying(false)
    } else {
      player.play()
      setIsPlaying(true)
    }
  }

  // Gate state: 'question' -> 'cinematic' -> 'finale'
  const [stage, setStage] = useState<'question' | 'cinematic' | 'finale'>('question')
  const onEnter = () => setStage('cinematic')
  const onCinematicDone = () => setStage('finale')

  // Track focused caption for HTML overlay
  const [focusedCaption, setFocusedCaption] = useState<string | null>(null)

  return (
    <div className="finale-root">
      <Canvas
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        dpr={[1.5, 2]}
        camera={{ position: [0, 0, 9], fov: 60 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        {/* Stars always visible (background of the gate) */}
        <Stars radius={160} depth={80} count={4000} factor={3} fade speed={0.2} />
        <Stars radius={220} depth={120} count={2500} factor={2} fade speed={0.1} />
        {/* Show dome + photos only after cinematic finishes */}
        <group visible={stage === 'finale'}>
          <PhotoDome />
          <Suspense fallback={null}>
            <Environment preset="sunset" />
            <PhotosGroup urls={photoUrls} onFocusChange={setFocusedCaption} />
          </Suspense>
        </group>

        <ambientLight intensity={0.5} />
        <pointLight position={[3, 3, 3]} intensity={1.1} />
        <pointLight position={[-3, -2, 2]} intensity={0.7} />

        <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.32} />
      </Canvas>

      {/* Caption overlay when a photo is focused */}
      {focusedCaption && (
        <div className="photo-caption">
          {focusedCaption}
        </div>
      )}

      {/* Audio controls */}
      <div className="audio-controls">
        <button className="btn" onClick={toggleKesariya}>
          {isPlaying ? 'Pause Kesariya' : 'Play Kesariya'}
        </button>
      </div>

      {/* Gate overlay remains the same; stars-only background */}
      {stage !== 'finale' && (
        <div className={`gate-overlay ${stage}`} style={{ pointerEvents: stage === 'question' ? 'auto' : 'none' }}>
          {stage === 'question' ? (
            <div className="gate-card">
              <div className="gate-title">Enter the Photo Dome?</div>
              <div className="gate-actions">
                <button className="enter-btn" onClick={() => setStage('cinematic')}>Enter</button>
              </div>
            </div>
          ) : (
            <div className="cinematic-title" onAnimationEnd={() => setStage('finale')}>
              Let&apos;s Enter
            </div>
          )}
        </div>
      )}

      <style>{`
        .finale-root {
          position: absolute; inset: 0;
          background: #060910;
        }
        .photo-caption {
          position: absolute;
          left: 50%; bottom: 28px; transform: translateX(-50%);
          padding: 8px 12px;
          color: #f8fafc;
          background: rgba(15, 23, 42, 0.6);
          border: 1px solid rgba(148,163,184,0.35);
          border-radius: 10px;
          z-index: 4;
          backdrop-filter: blur(4px);
          max-width: 80vw;
          text-align: center;
          font-weight: 600;
        }

        /* Transparent overlay: stars-only background during gate */
        .gate-overlay {
          position: absolute; inset: 0; z-index: 5;
          display: grid; place-items: center;
          background: transparent;
          backdrop-filter: none;
          transition: opacity 320ms ease;
        }
        .gate-overlay.cinematic {
          animation: overlayFade 380ms ease 1.1s forwards;
        }
        @keyframes overlayFade { to { opacity: 0 } }

        .gate-card {
          width: min(92vw, 560px);
          background: rgba(10,16,34,0.55);
          border: 1px solid rgba(148,163,184,0.25);
          border-radius: 16px;
          padding: 22px 20px;
          color: #e5e7eb;
          box-shadow: 0 10px 40px rgba(0,0,0,0.35);
        }
        .gate-title { font-size: clamp(22px, 3vw, 28px); font-weight: 600; text-align: center; margin-bottom: 14px; }
        .gate-actions { display: flex; justify-content: center; gap: 12px; }
        .enter-btn {
          background: linear-gradient(90deg, #fff 0%, #ffe6f3 100%);
          color: #0a1022; border: 1px solid rgba(255,255,255,0.6);
          padding: 10px 16px; border-radius: 12px; cursor: pointer; font-weight: 600;
          transition: transform 160ms ease, box-shadow 160ms ease;
        }
        .enter-btn:hover { transform: translateY(-1px); box-shadow: 0 8px 24px rgba(255,121,198,0.35); }
        .enter-btn:active { transform: translateY(0); }

        .cinematic-title {
          font-size: clamp(38px, 9vw, 96px);
          font-weight: 800; letter-spacing: 0.02em; color: #f8fafc;
          text-shadow: 0 0 8px rgba(255,255,255,0.35), 0 0 28px rgba(255,121,198,0.15);
          animation: enterPulse 1.2s cubic-bezier(0.2, 0.9, 0.2, 1) forwards;
          will-change: transform, color, text-shadow;
        }
        @keyframes enterPulse {
          0% { transform: scale(0.85); color: #f8fafc; text-shadow: 0 0 8px rgba(255,255,255,0.35), 0 0 16px rgba(255,121,198,0.10); }
          60% { transform: scale(1.25); }
          100% { transform: scale(1.45); color: #ff79c6; text-shadow: 0 0 10px rgba(255,121,198,0.55), 0 0 28px rgba(255,121,198,0.35); }
        }

        .audio-controls {
          position: absolute; right: 16px; bottom: 16px; z-index: 3; pointer-events: auto;
        }
        .audio-controls .btn {
          background: rgba(15, 23, 42, 0.75);
          color: #e2e8f0;
          border: 1px solid rgba(148,163,184,0.35);
          padding: 8px 12px; border-radius: 10px; cursor: pointer;
          backdrop-filter: blur(4px);
        }
        .audio-controls .btn:hover { background: rgba(30, 41, 59, 0.85); border-color: rgba(148,163,184,0.6); }
      `}</style>
    </div>
  )
}
