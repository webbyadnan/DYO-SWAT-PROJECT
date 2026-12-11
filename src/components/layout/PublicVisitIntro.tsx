import { useEffect, useState } from 'react'
import './PublicVisitIntro.css'

type IntroPhase = 'visible' | 'leaving' | 'hidden'

export default function PublicVisitIntro() {
  const [phase, setPhase] = useState<IntroPhase>('visible')

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setPhase('leaving'), 900)
    const removeTimer = window.setTimeout(() => setPhase('hidden'), 1250)
    return () => {
      window.clearTimeout(leaveTimer)
      window.clearTimeout(removeTimer)
    }
  }, [])

  useEffect(() => {
    if (phase === 'hidden') return
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = previousOverflow
    }
  }, [phase === 'hidden'])

  if (phase === 'hidden') return null

  return (
    <div className="public-visit-intro" data-phase={phase} role="status" aria-label="Opening District Youth Office Swat website">
      <div className="public-visit-intro__brand">
        <span className="public-visit-intro__rule" aria-hidden="true" />
        <img src="/assets/images/dyo-swat-logo.png" alt="" loading="eager" fetchPriority="high" />
        <div>
          <p>District Youth Office</p>
          <strong>Swat</strong>
        </div>
        <span className="public-visit-intro__message">Opportunity · Skills · Participation</span>
        <span className="public-visit-intro__progress" aria-hidden="true"><i /></span>
      </div>
    </div>
  )
}
