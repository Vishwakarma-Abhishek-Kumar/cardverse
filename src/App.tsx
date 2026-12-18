import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { useSettings } from './store/settings'
import { LoadingScreen } from './components/ui/LoadingScreen'
import { DiveOverlay } from './components/story/Dive'

// The scroll-story homepage and the tutorial environment are separate chunks.
const StoryPage = lazy(() => import('./pages/StoryPage'))
const TutorialPage = lazy(() => import('./pages/TutorialPage'))

export default function App() {
  const lang = useSettings((s) => s.lang)
  const reduced = useSettings((s) => s.reducedMotion)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    document.documentElement.classList.toggle('cv-reduced', reduced)
  }, [reduced])

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <BrowserRouter>
        <Suspense fallback={<LoadingScreen />}>
          <Routes>
            <Route path="/" element={<StoryPage />} />
            <Route path="/learn/:gameId" element={<TutorialPage />} />
            <Route path="/next" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <DiveOverlay />
      </BrowserRouter>
    </MotionConfig>
  )
}
