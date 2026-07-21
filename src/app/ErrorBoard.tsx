import {
  ArrowClockwise,
  GameController,
  WarningOctagon,
} from '@phosphor-icons/react'

interface ErrorBoardProps {
  error: Error
  onRetry: () => void
}

export function ErrorBoard({ error, onRetry }: ErrorBoardProps) {
  return (
    <div className="app-shell">
      <header className="utility-bar">
        <a className="brand-lockup" href="#sync-error" aria-label="Task Board home">
          <span className="brand-mark" aria-hidden="true">
            <GameController size={21} weight="fill" />
          </span>
          <span className="brand-name">NEXT PLAY</span>
          <span className="brand-divider">/</span>
          <span className="brand-product">TASK BOARD</span>
        </a>

        <div className="system-status system-status--error">
          <WarningOctagon size={16} weight="fill" aria-hidden="true" />
          <span>LINK DEGRADED</span>
          <span className="system-status__mode">RETRY READY</span>
        </div>
      </header>

      <main id="sync-error" className="workspace error-workspace">
        <section className="error-panel" role="alert" aria-labelledby="error-title">
          <span className="error-panel__signal" aria-hidden="true">
            <WarningOctagon size={30} weight="duotone" />
          </span>

          <div className="error-panel__copy">
            <span className="eyebrow">SYNC INTERRUPTION / RECOVERABLE</span>
            <h1 id="error-title">Production link interrupted</h1>
            <p>
              We could not sync this guest board. Your local session is still
              intact, so retry when the connection is ready.
            </p>
            <code>{error.message}</code>
          </div>

          <button className="retry-action" type="button" onClick={onRetry}>
            <ArrowClockwise size={18} weight="bold" aria-hidden="true" />
            <span>Retry sync</span>
          </button>
        </section>
      </main>
    </div>
  )
}
