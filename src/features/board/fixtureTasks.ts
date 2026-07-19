import type { Task } from './types'

function dateFromToday(offset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const fixtureTasks: Task[] = [
  {
    id: 'NP-148',
    title: 'Tune boss phase transition',
    description: 'Smooth the state handoff and reduce the damage spike.',
    status: 'todo',
    priority: 'high',
    dueDate: dateFromToday(1),
    discipline: 'Design',
    position: 0,
  },
  {
    id: 'NP-152',
    title: 'Profile hub-world traversal',
    description: 'Capture GPU timings across the market and transit zones.',
    status: 'todo',
    priority: 'normal',
    dueDate: dateFromToday(5),
    discipline: 'Engineering',
    position: 1,
  },
  {
    id: 'NP-161',
    title: 'Finalize biome ambience mix',
    description: 'Balance wind beds against wildlife and traversal cues.',
    status: 'in_progress',
    priority: 'normal',
    dueDate: dateFromToday(2),
    discipline: 'Audio',
    position: 0,
  },
  {
    id: 'NP-166',
    title: 'Controller aim-assist pass',
    description: 'Validate response curves at close and medium range.',
    status: 'in_progress',
    priority: 'high',
    dueDate: dateFromToday(-1),
    discipline: 'Design',
    position: 1,
  },
  {
    id: 'NP-171',
    title: 'Combat telemetry overlay',
    description: 'Expose encounter duration and hit-source events.',
    status: 'in_progress',
    priority: 'low',
    dueDate: null,
    discipline: 'Engineering',
    position: 2,
  },
  {
    id: 'NP-177',
    title: 'Review ultimate ability VFX',
    description: 'Check silhouette clarity at maximum combat density.',
    status: 'in_review',
    priority: 'normal',
    dueDate: dateFromToday(4),
    discipline: 'Art',
    position: 0,
  },
  {
    id: 'NP-139',
    title: 'Verify save migration path',
    description: 'Regression complete across the last two release builds.',
    status: 'done',
    priority: 'high',
    dueDate: dateFromToday(-2),
    discipline: 'QA',
    position: 0,
  },
  {
    id: 'NP-143',
    title: 'Lock localization font atlas',
    description: 'Confirmed glyph coverage for all launch languages.',
    status: 'done',
    priority: 'normal',
    dueDate: dateFromToday(-3),
    discipline: 'Engineering',
    position: 1,
  },
]
