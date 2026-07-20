import { CheckCircle, Warning, X } from '@phosphor-icons/react'

import type { BoardNotice } from './useTaskBoard'

interface OperationNoticeProps {
  notice: BoardNotice
  onDismiss(): void
}

export function OperationNotice({ notice, onDismiss }: OperationNoticeProps) {
  const isError = notice.tone === 'error'

  return (
    <div
      className={`operation-notice operation-notice--${notice.tone}`}
      role={isError ? 'alert' : 'status'}
    >
      <span className="operation-notice__icon" aria-hidden="true">
        {isError ? (
          <Warning size={18} weight="fill" />
        ) : (
          <CheckCircle size={18} weight="fill" />
        )}
      </span>
      <span>{notice.message}</span>
      <button type="button" aria-label="Dismiss notification" onClick={onDismiss}>
        <X size={16} weight="bold" aria-hidden="true" />
      </button>
    </div>
  )
}
