import type { ParallelTask, TaskStep, TaskStepStatus } from '@/types/tasks'

export function getTaskSteps(task: ParallelTask) {
  return task.steps ?? []
}

export function createTaskStepsFromInput(focusNow: string, nextStep?: string) {
  const currentTitle = focusNow.trim()
  const pendingTitle = nextStep?.trim() ?? ''
  const steps: TaskStep[] = []

  if (currentTitle) {
    steps.push(createTaskStep(currentTitle, 'current'))
  }

  if (pendingTitle) {
    steps.push(createTaskStep(pendingTitle, steps.length ? 'pending' : 'current'))
  }

  return steps
}

export function syncTaskFocusFieldsToSteps(
  task: ParallelTask,
  updates: {
    focusNow?: string
    nextStep?: string
  },
) {
  const normalizedTask = syncTaskWithSteps(task)
  const steps = [...getTaskSteps(normalizedTask)]

  if (updates.focusNow !== undefined) {
    const trimmedFocus = updates.focusNow.trim()
    const currentIndex = steps.findIndex((step) => step.status === 'current')

    if (currentIndex >= 0) {
      steps[currentIndex] = {
        ...steps[currentIndex],
        title: trimmedFocus || steps[currentIndex].title,
      }
    } else if (trimmedFocus) {
      steps.unshift(createTaskStep(trimmedFocus, 'current'))
    }
  }

  if (updates.nextStep !== undefined) {
    const trimmedNextStep = updates.nextStep.trim()
    const pendingIndex = steps.findIndex((step) => step.status === 'pending')

    if (pendingIndex >= 0) {
      steps[pendingIndex] = {
        ...steps[pendingIndex],
        title: trimmedNextStep || steps[pendingIndex].title,
      }
    } else if (trimmedNextStep) {
      const firstCompletedIndex = steps.findIndex((step) => step.status === 'done')
      const insertIndex = firstCompletedIndex >= 0 ? firstCompletedIndex : steps.length
      steps.splice(insertIndex, 0, createTaskStep(trimmedNextStep, 'pending'))
    }
  }

  return syncTaskWithSteps({
    ...normalizedTask,
    focusNow: updates.focusNow ?? normalizedTask.focusNow,
    nextStep: updates.nextStep ?? normalizedTask.nextStep,
    steps,
  })
}

export function getTaskStepGroups(task: ParallelTask) {
  const normalizedTask = syncTaskWithSteps(task)
  const steps = getTaskSteps(normalizedTask)

  return {
    currentStep: steps.find((step) => step.status === 'current') ?? null,
    pendingSteps: steps.filter((step) => step.status === 'pending'),
    completedSteps: [...steps]
      .filter((step) => step.status === 'done')
      .sort((left, right) => new Date(right.completedAt ?? right.createdAt).getTime() - new Date(left.completedAt ?? left.createdAt).getTime()),
  }
}

export function syncTaskWithSteps(task: ParallelTask): ParallelTask {
  const steps = normalizeTaskSteps(getTaskSteps(task))

  if (!steps.length) {
    return {
      ...task,
      steps: [],
    }
  }

  const currentIndex = steps.findIndex((step) => step.status === 'current')
  const currentStep = currentIndex >= 0 ? steps[currentIndex] : null
  const nextStep = currentIndex >= 0 ? steps.slice(currentIndex + 1).find((step) => step.status === 'pending') : null

  return {
    ...task,
    steps,
    focusNow: currentStep?.title ?? task.focusNow,
    nextStep: nextStep?.title ?? '',
  }
}

export function addStepToTask(task: ParallelTask, title: string) {
  const trimmedTitle = title.trim()
  if (!trimmedTitle) {
    return syncTaskWithSteps(task)
  }

  const normalizedTask = syncTaskWithSteps(task)
  const steps = getTaskSteps(normalizedTask)
  const nextStatus: TaskStepStatus = steps.some((step) => step.status === 'current' || step.status === 'pending')
    ? 'pending'
    : 'current'

  return syncTaskWithSteps({
    ...normalizedTask,
    steps: [
      ...steps,
      createTaskStep(trimmedTitle, nextStatus),
    ],
  })
}

export function updateTaskStepTitle(task: ParallelTask, stepId: string, title: string) {
  const normalizedTask = syncTaskWithSteps(task)

  return syncTaskWithSteps({
    ...normalizedTask,
    steps: getTaskSteps(normalizedTask).map((step) => (step.id === stepId ? { ...step, title: title.trim() || step.title } : step)),
  })
}

export function setCurrentTaskStep(task: ParallelTask, stepId: string) {
  const normalizedTask = syncTaskWithSteps(task)

  return syncTaskWithSteps({
    ...normalizedTask,
    steps: getTaskSteps(normalizedTask).map((step) => {
      if (step.status === 'done') {
        return step
      }

      return {
        ...step,
        status: step.id === stepId ? 'current' : 'pending',
      }
    }),
  })
}

export function completeTaskStep(task: ParallelTask, stepId: string) {
  const normalizedTask = syncTaskWithSteps(task)
  const now = new Date().toISOString()

  return syncTaskWithSteps({
    ...normalizedTask,
    steps: getTaskSteps(normalizedTask).map((step) =>
      step.id === stepId
        ? {
            ...step,
            status: 'done',
            completedAt: step.completedAt ?? now,
          }
        : step,
    ),
  })
}

export function reorderTaskStep(task: ParallelTask, stepId: string, direction: 'up' | 'down') {
  const normalizedTask = syncTaskWithSteps(task)
  const activeSteps = getTaskSteps(normalizedTask).filter((step) => step.status !== 'done')
  const completedSteps = getTaskSteps(normalizedTask).filter((step) => step.status === 'done')
  const sourceIndex = activeSteps.findIndex((step) => step.id === stepId)

  if (sourceIndex < 0) {
    return normalizedTask
  }

  const targetIndex = direction === 'up' ? sourceIndex - 1 : sourceIndex + 1
  if (targetIndex < 0 || targetIndex >= activeSteps.length) {
    return normalizedTask
  }

  const reordered = [...activeSteps]
  const [movedStep] = reordered.splice(sourceIndex, 1)
  reordered.splice(targetIndex, 0, movedStep)

  return syncTaskWithSteps({
    ...normalizedTask,
    steps: [
      ...reordered.map((step, index) => {
        const status: TaskStepStatus = index === 0 ? 'current' : 'pending'
        return {
          ...step,
          status,
        }
      }),
      ...completedSteps,
    ],
  })
}

export function deleteTaskStep(task: ParallelTask, stepId: string) {
  const normalizedTask = syncTaskWithSteps(task)
  const remainingSteps = getTaskSteps(normalizedTask).filter((step) => step.id !== stepId)

  if (!remainingSteps.length) {
    return {
      ...normalizedTask,
      steps: [],
      focusNow: '',
      nextStep: '',
    }
  }

  return syncTaskWithSteps({
    ...normalizedTask,
    steps: remainingSteps,
  })
}

function normalizeTaskSteps(steps: TaskStep[]) {
  let seenCurrent = false

  const normalized = steps.map((step) => {
    if (step.status !== 'current') {
      return step
    }

    if (seenCurrent) {
      return { ...step, status: 'pending' as const }
    }

    seenCurrent = true
    return step
  })

  if (seenCurrent) {
    return normalized
  }

  const firstPendingIndex = normalized.findIndex((step) => step.status === 'pending')
  if (firstPendingIndex < 0) {
    return normalized
  }

  return normalized.map((step, index) =>
    index === firstPendingIndex ? { ...step, status: 'current' as const } : step,
  )
}

function createTaskStep(title: string, status: TaskStepStatus): TaskStep {
  return {
    id: crypto.randomUUID(),
    title,
    status,
    createdAt: new Date().toISOString(),
  }
}
