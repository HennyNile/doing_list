import { describe, expect, it } from 'vitest'
import type { ParallelTask } from '@/types/tasks'
import {
  addStepToTask,
  completeTaskStep,
  createTaskStepsFromInput,
  deleteTaskStep,
  getTaskStepGroups,
  reorderTaskStep,
  setCurrentTaskStep,
  syncTaskFocusFieldsToSteps,
  syncTaskWithSteps,
} from '@/utils/taskSteps'

const baseTask: ParallelTask = {
  id: 'task-1',
  title: '并行任务舱',
  focusNow: '先把当前专注点写清楚',
  nextStep: '再补下一步动作',
  tags: [],
  priority: 'high',
  status: 'active',
  isPrimaryFocus: true,
  blockedReason: '',
  steps: [
    {
      id: 'step-1',
      title: '把当前专注点写清楚',
      status: 'current',
      createdAt: '2026-06-02T08:00:00.000Z',
    },
    {
      id: 'step-2',
      title: '补上下一步动作',
      status: 'pending',
      createdAt: '2026-06-02T08:10:00.000Z',
    },
  ],
  notes: [],
  createdAt: '2026-06-02T08:00:00.000Z',
  updatedAt: '2026-06-02T08:00:00.000Z',
}

describe('taskSteps', () => {
  it('creates initial current and pending steps from create form input', () => {
    const steps = createTaskStepsFromInput('先把当前专注写下来', '再补一个下一步动作')

    expect(steps).toHaveLength(2)
    expect(steps[0].title).toBe('先把当前专注写下来')
    expect(steps[0].status).toBe('current')
    expect(steps[1].title).toBe('再补一个下一步动作')
    expect(steps[1].status).toBe('pending')
  })

  it('syncs focus fields from step flow', () => {
    const synced = syncTaskWithSteps(baseTask)
    expect(synced.focusNow).toBe('把当前专注点写清楚')
    expect(synced.nextStep).toBe('补上下一步动作')
  })

  it('completes current step and promotes next pending step', () => {
    const completed = completeTaskStep(baseTask, 'step-1')
    const groups = getTaskStepGroups(completed)

    expect(groups.currentStep?.id).toBe('step-2')
    expect(groups.completedSteps[0].id).toBe('step-1')
    expect(completed.focusNow).toBe('补上下一步动作')
    expect(completed.nextStep).toBe('')
  })

  it('sets any pending step as current focus', () => {
    const switched = setCurrentTaskStep(baseTask, 'step-2')
    const groups = getTaskStepGroups(switched)

    expect(groups.currentStep?.id).toBe('step-2')
    expect(switched.focusNow).toBe('补上下一步动作')
  })

  it('syncs drawer edits of current focus back to the current step', () => {
    const updated = syncTaskFocusFieldsToSteps(baseTask, {
      focusNow: '把当前卡住的交互先打通',
    })

    expect(updated.focusNow).toBe('把当前卡住的交互先打通')
    expect(updated.steps?.find((step) => step.status === 'current')?.title).toBe('把当前卡住的交互先打通')
  })

  it('syncs drawer edits of next step back to the first pending step', () => {
    const updated = syncTaskFocusFieldsToSteps(baseTask, {
      nextStep: '接着整理下一轮验收动作',
    })

    expect(updated.nextStep).toBe('接着整理下一轮验收动作')
    expect(updated.steps?.find((step) => step.status === 'pending')?.title).toBe('接着整理下一轮验收动作')
  })

  it('creates a pending step when editing next step on a task without one', () => {
    const updated = syncTaskFocusFieldsToSteps(
      {
        ...baseTask,
        nextStep: '',
        steps: [
          {
            id: 'step-1',
            title: '把当前专注点写清楚',
            status: 'current',
            createdAt: '2026-06-02T08:00:00.000Z',
          },
        ],
      },
      {
        nextStep: '补一个新的下一步',
      },
    )

    expect(updated.nextStep).toBe('补一个新的下一步')
    expect(updated.steps).toHaveLength(2)
    expect(updated.steps?.find((step) => step.status === 'pending')?.title).toBe('补一个新的下一步')
  })

  it('adds the first step as current when task had no step flow', () => {
    const emptyTask = { ...baseTask, steps: [], focusNow: '手动内容', nextStep: '' }
    const next = addStepToTask(emptyTask, '先整理任务结构')
    const groups = getTaskStepGroups(next)

    expect(groups.currentStep?.title).toBe('先整理任务结构')
    expect(next.focusNow).toBe('先整理任务结构')
  })

  it('reorders active steps and promotes the first one to current focus', () => {
    const reordered = reorderTaskStep(baseTask, 'step-2', 'up')
    const groups = getTaskStepGroups(reordered)

    expect(groups.currentStep?.id).toBe('step-2')
    expect(reordered.focusNow).toBe('补上下一步动作')
    expect(reordered.nextStep).toBe('把当前专注点写清楚')
  })

  it('deletes the current step and promotes the next pending step', () => {
    const deleted = deleteTaskStep(baseTask, 'step-1')
    const groups = getTaskStepGroups(deleted)

    expect(groups.currentStep?.id).toBe('step-2')
    expect(deleted.focusNow).toBe('补上下一步动作')
  })
})
