import { Howl } from 'howler'

export const sounds = {
  chime: new Howl({ src: ['/assets/audio/chime.mp3'], volume: 0.5 }),
  type: new Howl({ src: ['/assets/audio/type.mp3'], volume: 0.2 }),
  ambient: new Howl({ src: ['/assets/audio/ambient.mp3'], loop: true, volume: 0.2 })
}

export function ensureAudioUnlocked() {
  // Calling play then immediately stop is a common mobile unlock trick
  try {
    sounds.type.play();
    sounds.type.stop();
  } catch {}
}
