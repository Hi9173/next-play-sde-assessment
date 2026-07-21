export const LABEL_COLORS = [
  'cyan',
  'violet',
  'amber',
  'green',
  'red',
  'blue',
  'pink',
  'slate',
] as const

export type LabelColor = (typeof LABEL_COLORS)[number]

export interface Label {
  id: string
  name: string
  color: LabelColor
}

export interface LabelDraft {
  name: string
  color: LabelColor
}

export function isLabelColor(value: string): value is LabelColor {
  return LABEL_COLORS.includes(value as LabelColor)
}
