/**
 * Logo do Pratio com cloche laranja e wordmark verde.
 * Usado nas telas de autenticação e no shell.
 * Fase 0 - Task 0.1: Wordmark visível com contraste AA.
 */

interface LogoPratioProps {
  width?: number
  height?: number
  className?: string
}

export function LogoPratio({ width = 140, height = 140, className }: LogoPratioProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Pratio"
    >
      {/* Cloche laranja */}
      <circle cx="70" cy="45" r="30" fill="#E8783A" opacity="0.2" />
      <path
        d="M50 45 Q50 25 70 25 Q90 25 90 45 L90 55 L50 55 Z"
        fill="#E8783A"
        stroke="#E8783A"
        strokeWidth="2"
      />
      <circle cx="70" cy="60" r="3" fill="#E8783A" />
      <rect x="40" y="55" width="60" height="4" rx="2" fill="#E8783A" />
      
      {/* Folha decorativa */}
      <path
        d="M70 35 Q75 30 78 35 Q75 40 70 38 Z"
        fill="#1E6E4D"
      />
      
      {/* Wordmark "Pratio" em verde escuro */}
      <text
        x="70"
        y="95"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="28"
        fontWeight="600"
        fill="#1E6E4D"
        textAnchor="middle"
      >
        Pratio
      </text>
    </svg>
  )
}
