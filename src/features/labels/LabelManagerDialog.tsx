import {
  FloppyDisk,
  Plus,
  Tag,
  Trash,
  X,
} from '@phosphor-icons/react'
import {
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'

import { usePageScrollLock } from '../../lib/usePageScrollLock'
import { LabelChip } from './LabelChip'
import { LABEL_COLORS, type Label, type LabelColor, type LabelDraft } from './types'

interface LabelManagerDialogProps {
  labels: Label[]
  usageCounts: Record<string, number>
  isBusy?: boolean
  onCreate(draft: LabelDraft): Promise<unknown>
  onUpdate(labelId: string, draft: LabelDraft): Promise<unknown>
  onDelete(labelId: string): Promise<unknown>
  onClose(): void
}

const colorNames: Record<LabelColor, string> = {
  cyan: 'Cyan',
  violet: 'Violet',
  amber: 'Amber',
  green: 'Green',
  red: 'Red',
  blue: 'Blue',
  pink: 'Pink',
  slate: 'Slate',
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'The label change could not be saved.'
}

export function LabelManagerDialog({
  labels,
  usageCounts,
  isBusy = false,
  onCreate,
  onUpdate,
  onDelete,
  onClose,
}: LabelManagerDialogProps) {
  usePageScrollLock()

  const titleId = useId()
  const nameId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [color, setColor] = useState<LabelColor>('cyan')
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    nameRef.current?.focus()

    return () => previousFocusRef.current?.focus()
  }, [])

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isBusy) {
        event.preventDefault()
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isBusy, onClose])

  function trapFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab' || !dialogRef.current) return

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled])',
      ),
    )
    const first = focusable[0]
    const last = focusable.at(-1)

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  function resetForm() {
    setEditingId(null)
    setName('')
    setColor('cyan')
    setFormError(null)
    nameRef.current?.focus()
  }

  function beginEditing(label: Label) {
    setEditingId(label.id)
    setDeleteId(null)
    setName(label.name)
    setColor(label.color)
    setFormError(null)
    nameRef.current?.focus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()

    if (!trimmedName) {
      setFormError('Enter a label name.')
      nameRef.current?.focus()
      return
    }

    if (trimmedName.length > 24) {
      setFormError('Keep label names under 24 characters.')
      nameRef.current?.focus()
      return
    }

    const isDuplicate = labels.some(
      (label) =>
        label.id !== editingId &&
        label.name.toLowerCase() === trimmedName.toLowerCase(),
    )
    if (isDuplicate) {
      setFormError('Use a unique label name.')
      nameRef.current?.focus()
      return
    }

    setFormError(null)
    try {
      const draft = { name: trimmedName, color }
      if (editingId) {
        await onUpdate(editingId, draft)
      } else {
        await onCreate(draft)
      }
      resetForm()
    } catch (error) {
      setFormError(errorMessage(error))
    }
  }

  async function confirmDelete(labelId: string) {
    setFormError(null)
    try {
      await onDelete(labelId)
      if (editingId === labelId) resetForm()
      setDeleteId(null)
    } catch (error) {
      setFormError(errorMessage(error))
    }
  }

  return (
    <div
      className="task-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="label-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={trapFocus}
      >
        <header className="task-dialog__header">
          <div>
            <span className="task-dialog__eyebrow">BOARD TAXONOMY</span>
            <h2 id={titleId}>Manage labels</h2>
          </div>
          <button
            className="task-dialog__close"
            type="button"
            aria-label="Close label manager"
            disabled={isBusy}
            onClick={onClose}
          >
            <X size={20} weight="bold" aria-hidden="true" />
          </button>
        </header>

        <form className="label-dialog__creator" onSubmit={handleSubmit}>
          <div className="task-field">
            <label htmlFor={nameId}>
              {editingId ? 'Rename label' : 'New label'}
            </label>
            <input
              ref={nameRef}
              id={nameId}
              value={name}
              maxLength={24}
              disabled={isBusy}
              placeholder="e.g. Blocked"
              onChange={(event) => {
                setName(event.target.value)
                setFormError(null)
              }}
            />
          </div>

          <fieldset className="label-color-picker" disabled={isBusy}>
            <legend>Color</legend>
            <div>
              {LABEL_COLORS.map((labelColor) => (
                <button
                  key={labelColor}
                  className={`label-color-option label-color-option--${labelColor}`}
                  type="button"
                  aria-label={colorNames[labelColor]}
                  aria-pressed={color === labelColor}
                  title={colorNames[labelColor]}
                  onClick={() => setColor(labelColor)}
                >
                  <span aria-hidden="true" />
                </button>
              ))}
            </div>
          </fieldset>

          <div className="label-dialog__form-actions">
            <button className="primary-action" type="submit" disabled={isBusy}>
              {editingId ? (
                <FloppyDisk size={16} weight="bold" aria-hidden="true" />
              ) : (
                <Plus size={16} weight="bold" aria-hidden="true" />
              )}
              {editingId ? 'Save label' : 'Create label'}
            </button>
          </div>

          {formError && (
            <div className="label-dialog__error" role="alert">
              {formError}
            </div>
          )}
        </form>

        <div className="label-dialog__list" role="list" aria-label="Your labels">
          {labels.length === 0 ? (
            <div className="label-dialog__empty">
              <Tag size={22} weight="duotone" aria-hidden="true" />
              <strong>No custom labels yet</strong>
              <span>Create one above to organize your tasks.</span>
            </div>
          ) : (
            labels.map((label) => (
              <div
                className={`label-dialog__card label-dialog__card--${label.color}`}
                role="listitem"
                key={label.id}
              >
                <button
                  className="label-dialog__card-edit"
                  type="button"
                  aria-label={`Edit ${label.name}`}
                  disabled={isBusy || deleteId === label.id}
                  onClick={() => beginEditing(label)}
                >
                  <LabelChip label={label} />
                  <span className="label-dialog__usage">
                    {usageCounts[label.id] ?? 0}{' '}
                    {(usageCounts[label.id] ?? 0) === 1 ? 'task' : 'tasks'}
                  </span>
                </button>
                {deleteId === label.id ? (
                  <div className="label-dialog__confirm">
                    <span>Delete?</span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteId(null)}
                    >
                      Cancel
                    </button>
                    <button
                      className="danger-action"
                      type="button"
                      disabled={isBusy}
                      onClick={() => void confirmDelete(label.id)}
                    >
                      Confirm
                    </button>
                  </div>
                ) : (
                  <div className="label-dialog__row-actions">
                    <button
                      type="button"
                      aria-label={`Delete ${label.name}`}
                      disabled={isBusy}
                      onClick={() => {
                        setDeleteId(label.id)
                        setFormError(null)
                      }}
                    >
                      <Trash size={16} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
