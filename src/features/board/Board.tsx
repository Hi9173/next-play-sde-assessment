import { GameController, Pulse } from '@phosphor-icons/react'

import { BoardColumn } from './BoardColumn'
import { BoardHeader } from './BoardHeader'
import {
  BOARD_COLUMNS,
  deriveBoardStats,
  groupTasksByStatus,
} from './boardModel'
import type { Task } from './types'

interface BoardProps {
  tasks: Task[]
  today?: Date
}

export function Board({ tasks, today = new Date() }: BoardProps) {
  const groupedTasks = groupTasksByStatus(tasks)
  const stats = deriveBoardStats(tasks, today)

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

        <div className="system-status" aria-label="Preview environment status">
          <Pulse size={16} weight="bold" aria-hidden="true" />
          <span>LOCAL PREVIEW</span>
          <span className="system-status__mode">FIXTURE DATA</span>
        </div>
      </header>

      <main id="board" className="workspace">
        <BoardHeader stats={stats} />

        <div className="board-scroll" aria-label="Launch Readiness task board">
          <div className="board-grid">
            {BOARD_COLUMNS.map((column, index) => (
              <BoardColumn
                key={column.id}
                column={column}
                tasks={groupedTasks[column.id]}
                today={today}
                sequence={index}
              />
            ))}
          </div>
        </div>

        <footer className="workspace-footer">
          <span>BUILD VIEW / RC-04</span>
          <span>Drag controls activate in checkpoint 3</span>
        </footer>
      </main>
    </div>
  )
}
