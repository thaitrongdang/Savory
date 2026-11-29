import { useMemo } from 'react'

/** Decorative VietQR-style matrix (deterministic, not a scannable code). */
export function QrGraphic({ seed = 486, size = 188 }: { seed?: number; size?: number }) {
  const n = 29
  const cells = useMemo(() => {
    let s = seed
    const rand = () => {
      s = (s * 9301 + 49297) % 233280
      return s / 233280
    }
    const out: Array<[number, number]> = []
    const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)
    const inLogo = (x: number, y: number) => x > 10 && x < 18 && y > 10 && y < 18
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inFinder(x, y) && !inLogo(x, y) && rand() > 0.52) out.push([x, y])
    return out
  }, [seed])
  const u = size / n
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x * u} y={y * u} width={7 * u} height={7 * u} rx={u * 1.6} fill="#191A18" />
      <rect x={(x + 1) * u} y={(y + 1) * u} width={5 * u} height={5 * u} rx={u * 1.1} fill="#fff" />
      <rect x={(x + 2) * u} y={(y + 2) * u} width={3 * u} height={3 * u} rx={u * 0.7} fill="#191A18" />
    </g>
  )
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Mã VietQR thanh toán">
      {cells.map(([x, y]) => (
        <rect key={`${x}.${y}`} x={x * u + 0.4} y={y * u + 0.4} width={u - 0.8} height={u - 0.8} rx={u * 0.3} fill="#191A18" />
      ))}
      {finder(0, 0)}
      {finder(n - 7, 0)}
      {finder(0, n - 7)}
      <rect x={11 * u} y={11 * u} width={7 * u} height={7 * u} rx={u * 2} fill="#E84C2B" />
      <text x={size / 2} y={size / 2 + 4} textAnchor="middle" fontSize={u * 2.6} fontWeight={600} fill="#fff" fontFamily="Inter, sans-serif">
        S
      </text>
    </svg>
  )
}
