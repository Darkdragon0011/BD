# Alisha's Birthday Journey

A modular, story-driven birthday experience built with Vite + React + TypeScript.

## Features
- Entrance challenge gate with gentle feedback
- Cinematic intro text beats
- Memory timeline carousel (placeholder)
- Compliment quest (100 rotating compliments)
- Riddles & teasing section with confetti
- Heartfelt letter with typewriter effect
- Grand finale Three.js scene

## Quick start

Windows PowerShell:

```powershell
npm install
npm run dev
```

Open the shown local URL in your browser.

## Customize
- Entrance answer: `src/chapters/EntranceChallenge.tsx` (replace the validator string)
- Intro lines: `src/chapters/Intro.tsx`
- Photos and captions: `src/chapters/MemoryTimeline.tsx` + place images in `public/assets/images`
- Compliments list: `src/chapters/ComplimentQuest.tsx`
- Riddles and answers: `src/chapters/RiddleTease.tsx`
- Heartfelt letter text: `src/chapters/Letter.tsx`
- Finale visuals: `src/chapters/Finale.tsx`

Audio: place `chime.mp3`, `type.mp3`, `ambient.mp3` in `public/assets/audio`. You can use any track you like.

## Notes
- Three.js/R3F scene is a placeholder to confirm wiring.
- Animations are minimal; you can enhance with GSAP/Framer Motion where desired.