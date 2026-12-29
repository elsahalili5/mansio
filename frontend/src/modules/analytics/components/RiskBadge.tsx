import type { RiskLevel } from '@mansio/shared'

const RISKS: Record<RiskLevel, { label: string; className: string }> = {
  high: { label: 'High', className: 'bg-red-100 text-red-700' },
  medium: { label: 'Medium', className: 'bg-amber-100 text-amber-800' },
  low: { label: 'Low', className: 'bg-green-100 text-green-700' },
}

interface RiskBadgeProps {
  risk: RiskLevel
  probability?: number
}

export function RiskBadge({ risk, probability }: RiskBadgeProps) {
  const { label, className } = RISKS[risk]

  return (
    <span
      className={`text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${className}`}
    >
      {label}
      {probability !== undefined && ` ${Math.round(probability * 100)}%`}
    </span>
  )
}
