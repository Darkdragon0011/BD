import { useTexture } from '@react-three/drei'

// Preload Finale photo textures ahead of time (runs outside React tree)
export function preloadFinaleAssets() {
  // Gather photo URLs
  const mods = import.meta.glob('/src/assets/alisha/**/*.{png,jpg,jpeg,webp,gif}', {
    eager: true, as: 'url',
  }) as Record<string, string>
  const urls = Object.values(mods).slice(0, 64)

  // Preload textures into R3F cache so useTexture/useLoader are instant later
  urls.forEach((u) => {
    try { useTexture.preload(u) } catch {}
  })
}