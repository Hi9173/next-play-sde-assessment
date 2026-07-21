import type { Label } from './types'

interface LabelChipProps {
  label: Label
  compact?: boolean
}

export function LabelChip({ label, compact = false }: LabelChipProps) {
  return (
    <span
      className={`label-chip label-chip--${label.color}${compact ? ' label-chip--compact' : ''}`}
      title={label.name}
    >
      <span className="label-chip__signal" aria-hidden="true" />
      <span>{label.name}</span>
    </span>
  )
}
