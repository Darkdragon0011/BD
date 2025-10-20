import { create } from 'zustand'

export type ChapterKey =
  | 'entrance'
  | 'intro'
  | 'compliments'
  | 'riddles'
  | 'letter'
  | 'finale'

type StoryState = {
  order: ChapterKey[]
  currentIdx: number
  setIndex: (idx: number) => void
  next: () => void
  prev: () => void
  solvedEntrance: boolean
  setSolvedEntrance: (s: boolean) => void
}

export const useStoryStore = create<StoryState>((set, get) => ({
  order: ['entrance', 'intro', 'compliments', 'riddles', 'letter', 'finale'],
  currentIdx: 0,
  setIndex: (idx) => set({ currentIdx: Math.max(0, Math.min(idx, get().order.length - 1)) }),
  next: () => set({ currentIdx: Math.min(get().currentIdx + 1, get().order.length - 1) }),
  prev: () => set({ currentIdx: Math.max(get().currentIdx - 1, 0) }),
  solvedEntrance: false,
  setSolvedEntrance: (s) => set({ solvedEntrance: s })
}))

export const chapters = [
  'entrance',
  'intro',
  'compliments',
  'riddles',
  'letter',
  'finale'
]
