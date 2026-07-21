import { Check } from '@phosphor-icons/react'

import { LabelChip } from './LabelChip'
import type { Label } from './types'

interface LabelPickerProps {
  labels: Label[]
  selectedIds: string[]
  disabled?: boolean
  onChange(selectedIds: string[]): void
}

export function LabelPicker({
  labels,
  selectedIds,
  disabled = false,
  onChange,
}: LabelPickerProps) {
  function toggleLabel(labelId: string) {
    onChange(
      selectedIds.includes(labelId)
        ? selectedIds.filter((selectedId) => selectedId !== labelId)
        : [...selectedIds, labelId],
    )
  }

  if (labels.length === 0) {
    return (
      <div className="label-picker label-picker--empty">
        Create a custom label from the board toolbar, then assign it here.
      </div>
    )
  }

  return (
    <div className="label-picker" role="group" aria-label="Task labels">
      {labels.map((label) => {
        const isSelected = selectedIds.includes(label.id)

        return (
          <button
            key={label.id}
            className="label-picker__option"
            type="button"
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={() => toggleLabel(label.id)}
          >
            <LabelChip label={label} compact />
            <span className="label-picker__check" aria-hidden="true">
              {isSelected && <Check size={13} weight="bold" />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
