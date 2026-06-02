import type {
  ParallelTask,
  SortOption,
  TaskFilter,
  TaskPriority,
  TaskStatus,
} from '@/types/tasks'
import { getTaskSteps } from '@/utils/taskSteps'

const priorityOrder: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
}

export function getTaskStats(tasks: ParallelTask[]) {
  const activeCount = tasks.filter((task) => task.status === 'active' || task.status === 'blocked').length
  const pausedCount = tasks.filter((task) => task.status === 'paused').length
  const doneCount = tasks.filter((task) => task.status === 'done').length
  const primaryFocus = tasks.find((task) => task.isPrimaryFocus) ?? null
  const today = new Date().toDateString()
  const completedToday = tasks.filter(
    (task) => task.completedAt && new Date(task.completedAt).toDateString() === today,
  ).length
  const allSteps = tasks.flatMap((task) => getTaskSteps(task))
  const stepDoneCount = allSteps.filter((step) => step.status === 'done').length
  const stepPendingCount = allSteps.filter((step) => step.status === 'pending').length
  const stepCurrentCount = allSteps.filter((step) => step.status === 'current').length
  const tasksWithSteps = tasks.filter((task) => getTaskSteps(task).length > 0).length
  const tasksWithoutSteps = tasks.filter((task) => task.status !== 'done' && getTaskSteps(task).length === 0).length
  const focusCoverage = activeCount ? Math.round((stepCurrentCount / activeCount) * 100) : 0

  return {
    total: tasks.length,
    activeCount,
    pausedCount,
    doneCount,
    completedToday,
    primaryFocus,
    stepDoneCount,
    stepPendingCount,
    stepCurrentCount,
    tasksWithSteps,
    tasksWithoutSteps,
    focusCoverage,
  }
}

export function getVisibleTasks(
  tasks: ParallelTask[],
  filterStatus: TaskFilter,
  sortBy: SortOption,
  query: string,
) {
  const normalizedQuery = query.trim().toLowerCase()

  return tasks
    .filter((task) => {
      if (filterStatus !== 'all' && task.status !== filterStatus) {
        return false
      }

      if (!normalizedQuery) {
        return true
      }

      const haystack = [task.title, task.focusNow, task.nextStep, task.blockedReason ?? '', ...task.tags]
        .join(' ')
        .toLowerCase()

      return haystack.includes(normalizedQuery)
    })
    .sort((left, right) => sortTasks(left, right, sortBy))
}

export function getArchiveGroups(tasks: ParallelTask[]) {
  const paused = tasks
    .filter((task) => task.status === 'paused')
    .sort((left, right) => sortTasks(left, right, 'updatedAt'))
  const done = tasks
    .filter((task) => task.status === 'done')
    .sort((left, right) => sortTasks(left, right, 'updatedAt'))

  return { paused, done }
}

export function formatRelativeTime(isoString: string) {
  const now = Date.now()
  const time = new Date(isoString).getTime()
  const diffMinutes = Math.max(0, Math.floor((now - time) / 60000))

  if (diffMinutes < 1) {
    return '刚刚更新'
  }
  if (diffMinutes < 60) {
    return `${diffMinutes} 分钟前更新`
  }

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) {
    return `${diffHours} 小时前更新`
  }

  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays} 天前更新`
}

export function getStatusOptions(): Array<{ value: TaskStatus | 'all'; label: string }> {
  return [
    { value: 'all', label: '全部' },
    { value: 'active', label: '推进中' },
    { value: 'blocked', label: '卡住了' },
    { value: 'paused', label: '已暂停' },
    { value: 'done', label: '已完成' },
  ]
}

export function reorderTasksByVisibleIds(
  tasks: ParallelTask[],
  visibleTaskIds: string[],
  sourceId: string,
  targetId: string,
) {
  if (sourceId === targetId) {
    return tasks
  }

  const visibleIndexMap = new Set(visibleTaskIds)
  const reorderedVisibleIds = [...visibleTaskIds]
  const sourceIndex = reorderedVisibleIds.indexOf(sourceId)
  const targetIndex = reorderedVisibleIds.indexOf(targetId)

  if (sourceIndex < 0 || targetIndex < 0) {
    return tasks
  }

  const [movedTaskId] = reorderedVisibleIds.splice(sourceIndex, 1)
  reorderedVisibleIds.splice(targetIndex, 0, movedTaskId)

  const nextVisibleTasks = reorderedVisibleIds.map((taskId) =>
    tasks.find((task) => task.id === taskId),
  )

  let replacementIndex = 0

  return tasks.map((task) => {
    if (!visibleIndexMap.has(task.id)) {
      return task
    }

    const replacementTask = nextVisibleTasks[replacementIndex]
    replacementIndex += 1
    return replacementTask ?? task
  })
}

function sortTasks(left: ParallelTask, right: ParallelTask, sortBy: SortOption) {
  if (sortBy === 'manual') {
    return 0
  }

  if (sortBy === 'priority') {
    return priorityOrder[right.priority] - priorityOrder[left.priority] || compareByUpdatedAt(left, right)
  }

  if (sortBy === 'updatedAt') {
    return compareByUpdatedAt(left, right)
  }

  const leftFocusScore = Number(left.isPrimaryFocus) * 10 + Number(left.status === 'active') * 2
  const rightFocusScore = Number(right.isPrimaryFocus) * 10 + Number(right.status === 'active') * 2

  return rightFocusScore - leftFocusScore || compareByUpdatedAt(left, right)
}

function compareByUpdatedAt(left: ParallelTask, right: ParallelTask) {
  return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
}
