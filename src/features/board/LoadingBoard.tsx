import { GameController, Pulse } from '@phosphor-icons/react'
import type { CSSProperties } from 'react'

import { BOARD_COLUMNS } from './boardModel'

export function LoadingBoard() {
  return (
    <div className="app-shell">
      <header className="utility-bar">
        <a className="brand-lockup" href="#board" aria-label="Stageboard home">
          <span className="brand-mark" aria-hidden="true">
            <GameController size={21} weight="fill" />
          </span>
          <span className="brand-name">NEXT PLAY</span>
          <span className="brand-divider">/</span>
          <span className="brand-product">STAGEBOARD</span>
        </a>

        <div className="system-status system-status--syncing">
          <Pulse size={16} weight="bold" aria-hidden="true" />
          <span>CONNECTING</span>
        </div>
      </header>

      <main id="board" className="workspace workspace--loading">
        <section
          className="loading-intro"
          role="status"
          aria-label="Synchronizing production board"
        >
          <div>
            <span className="eyebrow">NEON RIFT / RC-04</span>
            <h1>Preparing the stage</h1>
            <p>Synchronizing production tickets and release telemetry.</p>
          </div>
          <span className="loading-indicator" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </section>

        <div className="board-scroll" aria-hidden="true">
          <div className="board-grid">
            {BOARD_COLUMNS.map((column, index) => (
              <div
                className="board-column loading-column"
                key={column.id}
                style={{ '--sequence': index } as CSSProperties}
              >
                <div className="loading-column__header">
                  <span className="skeleton skeleton--signal" />
                  <span className="skeleton skeleton--heading" />
                  <span className="skeleton skeleton--count" />
                </div>
                <span className="skeleton skeleton--subheading" />
                <div className="loading-column__cards">
                  <span className="skeleton skeleton--card" />
                  <span className="skeleton skeleton--card skeleton--card-short" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
