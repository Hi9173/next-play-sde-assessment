import { FloppyDisk, Plus, Trash, X } from '@phosphor-icons/react'
import {
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'

import { BOARD_COLUMNS } from '../board/boardModel'
import type {
  Task,
  TaskDiscipline,
  TaskDraft,
  TaskDraftErrors,
  TaskPriority,
  TaskStatus,
} from '../board/types'
import { validateTaskDraft } from './taskValidation'

interface BaseTaskDialogProps {
  onSubmit(draft: TaskDraft): Promise<unknown>
  onClose(): void
}

type TaskDialogProps =
  | (BaseTaskDialogProps & {
      mode: 'create'
      initialStatus: TaskStatus
      task?: never
      onDelete?: never
    })
  | (BaseTaskDialogProps & {
      mode: 'edit'
      task: Task
      initialStatus?: never
      onDelete(): Promise<unknown>
    })

const disciplines: TaskDiscipline[] = [
  'Art',
  'Audio',
  'Design',
  'Engineering',
  'QA',
]

const priorities: Array<{ value: TaskPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
]

function createDraft(props: TaskDialogProps): TaskDraft {
  if (props.mode === 'edit') {
    return {
      title: props.task.title,
      description: props.task.description,
      status: props.task.status,
      priority: props.task.priority,
      dueDate: props.task.dueDate,
      discipline: props.task.discipline,
    }
  }

  return {
    title: '',
    description: '',
    status: props.initialStatus,
    priority: 'normal',
    dueDate: null,
    discipline: 'Engineering',
  }
}

function normalizedDraft(draft: TaskDraft): TaskDraft {
  return {
    ...draft,
    title: draft.title.trim(),
    description: draft.description.trim(),
    dueDate: draft.dueDate || null,
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'The board could not save this task. Try again.'
}

export function TaskDialog(props: TaskDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const statusId = useId()
  const priorityId = useId()
  const disciplineId = useId()
  const dueDateId = useId()
  const dialogTitleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const [draft, setDraft] = useState<TaskDraft>(() => createDraft(props))
  const [errors, setErrors] = useState<TaskDraftErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    titleRef.current?.focus()

    return () => {
      previousFocusRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isBusy) {
        event.preventDefault()
        props.onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isBusy, props])

  function trapFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab' || !dialogRef.current) {
      return
    }

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])',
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

  function updateDraft<Key extends keyof TaskDraft>(
    key: Key,
    value: TaskDraft[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setSubmitError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextDraft = normalizedDraft(draft)
    const nextErrors = validateTaskDraft(nextDraft)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.title) titleRef.current?.focus()
      return
    }

    setIsBusy(true)
    setSubmitError(null)
    try {
      await props.onSubmit(nextDraft)
      props.onClose()
    } catch (error) {
      setSubmitError(errorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  async function handleDelete() {
    if (props.mode !== 'edit') {
      return
    }

    setIsBusy(true)
    setSubmitError(null)
    try {
      await props.onDelete()
      props.onClose()
    } catch (error) {
      setSubmitError(errorMessage(error))
      setIsConfirmingDelete(false)
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div
      className="task-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) props.onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="task-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={dialogTitleId}
        onKeyDown={trapFocus}
      >
        <header className="task-dialog__header">
          <div>
            <span className="task-dialog__eyebrow">
              {props.mode === 'create' ? 'TASK INTAKE' : 'TASK DETAIL'}
            </span>
            <h2 id={dialogTitleId}>
              {props.mode === 'create' ? 'Create production task' : 'Edit production task'}
            </h2>
          </div>
          <button
            className="task-dialog__close"
            type="button"
            aria-label="Close task dialog"
            disabled={isBusy}
            onClick={props.onClose}
          >
            <X size={20} weight="bold" aria-hidden="true" />
          </button>
        </header>

        <form className="task-dialog__form" onSubmit={handleSubmit} noValidate>
          {submitError && (
            <div className="task-dialog__error" role="alert">
              <strong>SYNC INTERRUPTED</strong>
              <span>{submitError}</span>
            </div>
          )}

          <div className="task-field task-field--full">
            <label htmlFor={titleId}>Title <span aria-hidden="true">*</span></label>
            <input
              ref={titleRef}
              id={titleId}
              value={draft.title}
              maxLength={121}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? `${titleId}-error` : undefined}
              onChange={(event) => updateDraft('title', event.target.value)}
            />
            {errors.title && (
              <span id={`${titleId}-error`} className="task-field__error">
                {errors.title}
              </span>
            )}
          </div>

          <div className="task-field task-field--full">
            <label htmlFor={descriptionId}>Description</label>
            <textarea
              id={descriptionId}
              value={draft.description}
              rows={4}
              maxLength={501}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? `${descriptionId}-error` : undefined
              }
              onChange={(event) =>
                updateDraft('description', event.target.value)
              }
            />
            <span className="task-field__counter">
              {draft.description.length}/500
            </span>
            {errors.description && (
              <span id={`${descriptionId}-error`} className="task-field__error">
                {errors.description}
              </span>
            )}
          </div>

          <div className="task-dialog__field-grid">
            <div className="task-field">
              <label htmlFor={statusId}>Workflow status</label>
              <select
                id={statusId}
                value={draft.status}
                onChange={(event) =>
                  updateDraft('status', event.target.value as TaskStatus)
                }
              >
                {BOARD_COLUMNS.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="task-field">
              <label htmlFor={priorityId}>Priority</label>
              <select
                id={priorityId}
                value={draft.priority}
                onChange={(event) =>
                  updateDraft('priority', event.target.value as TaskPriority)
                }
              >
                {priorities.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="task-field">
              <label htmlFor={disciplineId}>Discipline</label>
              <select
                id={disciplineId}
                value={draft.discipline}
                onChange={(event) =>
                  updateDraft(
                    'discipline',
                    event.target.value as TaskDiscipline,
                  )
                }
              >
                {disciplines.map((discipline) => (
                  <option key={discipline} value={discipline}>
                    {discipline}
                  </option>
                ))}
              </select>
            </div>

            <div className="task-field">
              <label htmlFor={dueDateId}>Due date</label>
              <input
                id={dueDateId}
                type="date"
                value={draft.dueDate ?? ''}
                aria-invalid={Boolean(errors.dueDate)}
                aria-describedby={
                  errors.dueDate ? `${dueDateId}-error` : undefined
                }
                onChange={(event) =>
                  updateDraft('dueDate', event.target.value || null)
                }
              />
              {errors.dueDate && (
                <span id={`${dueDateId}-error`} className="task-field__error">
                  {errors.dueDate}
                </span>
              )}
            </div>
          </div>

          {isConfirmingDelete && (
            <div className="task-dialog__delete-confirm" role="group" aria-label="Delete confirmation">
              <div>
                <strong>Delete this task?</strong>
                <span>This action cannot be undone.</span>
              </div>
              <div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setIsConfirmingDelete(false)}
                >
                  Cancel
                </button>
                <button
                  className="danger-action"
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDelete()}
                >
                  Confirm delete
                </button>
              </div>
            </div>
          )}

          <footer className="task-dialog__footer">
            {props.mode === 'edit' ? (
              <button
                className="delete-action"
                type="button"
                disabled={isBusy || isConfirmingDelete}
                onClick={() => setIsConfirmingDelete(true)}
              >
                <Trash size={17} weight="bold" aria-hidden="true" />
                Delete task
              </button>
            ) : (
              <span className="task-dialog__required">* Required field</span>
            )}

            <div className="task-dialog__footer-actions">
              <button type="button" disabled={isBusy} onClick={props.onClose}>
                Cancel
              </button>
              <button className="primary-action" type="submit" disabled={isBusy}>
                {props.mode === 'create' ? (
                  <Plus size={17} weight="bold" aria-hidden="true" />
                ) : (
                  <FloppyDisk size={17} weight="bold" aria-hidden="true" />
                )}
                {isBusy
                  ? 'Saving…'
                  : props.mode === 'create'
                    ? 'Create task'
                    : 'Save changes'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  )
}
