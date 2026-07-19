import { Board } from '../features/board/Board'
import { fixtureTasks } from '../features/board/fixtureTasks'
import { LoadingBoard } from '../features/board/LoadingBoard'

export function App() {
  const previewState = new URLSearchParams(window.location.search).get('state')

  if (previewState === 'loading') {
    return <LoadingBoard />
  }

  if (previewState === 'empty') {
    return <Board tasks={[]} />
  }

  return <Board tasks={fixtureTasks} />
}
