import { useEffect, useState } from 'react'
import { BRAND_A_BAR, BRAND_A_LEGS, BRAND_A_TRANSFORM } from './BrandMark'

const SEEN_KEY = 'argus.intro.seen'
const TOTAL_MS = 2900

function shouldShow(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try {
    return sessionStorage.getItem(SEEN_KEY) !== '1'
  } catch {
    return false
  }
}

/**
 * Entrada do app (DS ARGUS.LLP): o "A" com a travessa em aurora, que desliza para a esquerda e
 * abre espaço para o nome ARGUS.LLP ao lado. Uma vez por sessão, ~2,9s, some com um clique ou tecla; quem pede
 * "reduzir movimento" nunca a vê.
 */
export function IntroSplash() {
  const [phase, setPhase] = useState<'on' | 'leaving' | 'off'>(() => (shouldShow() ? 'on' : 'off'))

  useEffect(() => {
    if (phase !== 'on') return
    try {
      sessionStorage.setItem(SEEN_KEY, '1')
    } catch {
      /* ignore */
    }
    const leave = () => setPhase('leaving')
    const t = window.setTimeout(leave, TOTAL_MS)
    window.addEventListener('keydown', leave)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', leave)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'leaving') return
    const t = window.setTimeout(() => setPhase('off'), 380)
    return () => window.clearTimeout(t)
  }, [phase])

  if (phase === 'off') return null

  return (
    <div
      className={`argus-intro ${phase === 'leaving' ? 'is-leaving' : ''}`}
      role="presentation"
      onClick={() => setPhase('leaving')}
    >
      <div className="argus-intro__lock" aria-label="ARGUS.LLP">
        <svg className="argus-intro__a" viewBox="0 0 800 800" aria-hidden="true">
          <defs>
            <linearGradient id="argus-aurora" x1="0" x2="1" y1="0" y2="0" gradientUnits="objectBoundingBox">
              <stop offset="0" stopColor="#03355E" />
              <stop offset="0.2" stopColor="#0796D7" />
              <stop offset="0.4" stopColor="#48BDEC" />
              <stop offset="0.5" stopColor="#B8DCEF" />
              <stop offset="0.6" stopColor="#48BDEC" />
              <stop offset="0.8" stopColor="#0796D7" />
              <stop offset="1" stopColor="#03355E" />
              <animateTransform attributeName="gradientTransform" type="translate" from="-1 0" to="1 0" dur="2.6s" repeatCount="indefinite" />
            </linearGradient>
            <filter id="argus-glow" x="-50%" y="-200%" width="200%" height="500%">
              <feGaussianBlur stdDeviation="28" />
            </filter>
          </defs>
          <g transform={BRAND_A_TRANSFORM}>
            <path className="argus-intro__glow" d={BRAND_A_BAR} fill="#0796D7" filter="url(#argus-glow)" />
            <path d={BRAND_A_LEGS} fill="currentColor" />
            <path d={BRAND_A_BAR} fill="url(#argus-aurora)" />
          </g>
        </svg>
        <span className="argus-intro__rest" aria-hidden="true">
          <span>
            ARGUS<span className="text-primary">.</span>LLP
          </span>
        </span>
      </div>
      <p className="argus-intro__tag">A planta primeiro.</p>
    </div>
  )
}
