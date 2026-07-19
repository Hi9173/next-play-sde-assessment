import { useEffect, useState } from 'react'

import { Board } from '../features/board/Board'
import { LoadingBoard } from '../features/board/LoadingBoard'
import type { Task } from '../features/board/types'
import { ErrorBoard } from './ErrorBoard'
import {
  loadLiveTaskBoard,
  type TaskBoardLoadResult,
} from './loadTaskBoard'

interface AppProps {
  loadBoard?: () => Promise<TaskBoardLoadResult>
}

type StartupState =
  | { status: 'loading' }
  | { status: 'ready'; tasks: Task[]; userId: string }
  | { status: 'error'; error: Error }

function normalizeError(error: unknown): Error {
  return error instanceof Error
    ? error
    : new Error('An unexpected synchronization error occurred.')
}

function LiveApp({ loadBoard }: Required<AppProps>) {
  const [attempt, setAttempt] = useState(0)
  const [startup, setStartup] = useState<StartupState>({ status: 'loading' })

  useEffect(() => {
    let isCurrentAttempt = true

    loadBoard().then(
      ({ tasks, userId }) => {
        if (isCurrentAttempt) {
          setStartup({ status: 'ready', tasks, userId })
        }
      },
      (error: unknown) => {
        if (isCurrentAttempt) {
          setStartup({ status: 'error', error: normalizeError(error) })
        }
      },
    )

    return () => {
      isCurrentAttempt = false
    }
  }, [attempt, loadBoard])

  if (startup.status === 'ready') {
    return (
      <Board
        tasks={startup.tasks}
        connection="cloud"
        guestId={startup.userId}
      />
    )
  }

  if (startup.status === 'error') {
    return (
      <ErrorBoard
        error={startup.error}
        onRetry={() => {
          setStartup({ status: 'loading' })
          setAttempt((currentAttempt) => currentAttempt + 1)
        }}
      />
    )
  }

  return <LoadingBoard />
}

export function App({ loadBoard = loadLiveTaskBoard }: AppProps) {
  const previewState = new URLSearchParams(window.location.search).get('state')

  if (previewState === 'loading') {
    return <LoadingBoard />
  }

  if (previewState === 'empty') {
    return <Board tasks={[]} />
  }

  return <LiveApp loadBoard={loadBoard} />
}
