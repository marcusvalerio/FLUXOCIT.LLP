import { useId } from 'react'

interface BrandMarkProps {
  size?: number
  className?: string
  /** Rótulo acessível; use `null` quando a marca vier acompanhada do nome em texto. */
  title?: string | null
}

/** Contorno do "A" da Syne Bold (pernas) e a travessa, extraídos da fonte — o símbolo não
 * depende da fonte carregar. Coordenadas do glifo (y para cima, 1000 unidades por em). */
export const BRAND_A_LEGS = 'M17 0 321 647H465L772 0H627L361 583H425L161 0Z'
export const BRAND_A_BAR = 'M178 141V252H606V141Z'
/** Posiciona o glifo centrado num quadrado de 800. */
export const BRAND_A_TRANSFORM = 'translate(22.5 723.5) scale(1 -1) translate(-17 0)'

/**
 * Símbolo do ARGUS.LLP: o "A" da Syne com a travessa num degradê azul (Royal Light → Smooth →
 * Regal Blue). As pernas usam `currentColor`, então herdam a cor do tema; a travessa é a assinatura.
 * Na entrada do app (`IntroSplash`) o mesmo degradê corre como aurora.
 */
export function BrandMark({ size = 24, className = '', title = 'ARGUS.LLP' }: BrandMarkProps) {
  const gid = `argus-bar-${useId().replace(/:/g, '')}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 800 800"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title ?? undefined}
    >
      <defs>
        <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#48BDEC" />
          <stop offset="0.5" stopColor="#0796D7" />
          <stop offset="1" stopColor="#03355E" />
        </linearGradient>
      </defs>
      <g transform={BRAND_A_TRANSFORM}>
        <path d={BRAND_A_LEGS} fill="currentColor" />
        <path d={BRAND_A_BAR} fill={`url(#${gid})`} />
      </g>
    </svg>
  )
}
