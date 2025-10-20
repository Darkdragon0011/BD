import { useMemo } from 'react'
import { useStoryStore } from '@/store/storyStore'
import { EntranceChallenge } from '@/chapters/EntranceChallenge'
import { Intro } from '@/chapters/Intro'

import { ComplimentQuest } from '@/chapters/ComplimentQuest'
import RiddleTease from '@/chapters/RiddleTease'
import { Letter } from '@/chapters/Letter'
import { Finale } from '@/chapters/Finale'
import { Sparkles } from '@/components/Sparkles'

export function StoryFlow() {
  const { order, currentIdx } = useStoryStore()

  const current = useMemo(() => order[currentIdx], [order, currentIdx])

  // Advance to next chapter when a step completes
  const onRiddlesComplete = () =>
    useStoryStore.setState((s) => ({
      currentIdx: Math.min(s.currentIdx + 1, s.order.length - 1),
    }))

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Sparkles />
      {current === 'entrance' && <EntranceChallenge />}
      {current === 'intro' && <Intro />}
      
      {current === 'compliments' && <ComplimentQuest />}
      {current === 'riddles' && <RiddleTease onComplete={onRiddlesComplete} />}
      {current === 'letter' && <Letter />}
      {current === 'finale' && <Finale />}
    </div>
  )
}
