import { Board } from '../features/board/Board'
import { fixtureTasks } from '../features/board/fixtureTasks'

export function App() {
  return <Board tasks={fixtureTasks} />
}
