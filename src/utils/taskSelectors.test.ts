import { describe, expect, it } from 'vitest'
import type { ParallelTask } from '@/types/tasks'
import { getArchiveGroups, getTaskStats, getVisibleTasks, reorderTasksByVisibleIds } from '@/utils/taskSelectors'

const tasks: ParallelTask[] = [
  {
    id: '1',
    title: '写首页',
    focusNow: '完成卡片布局',
    nextStep: '补交互动效',
    tags: ['开发'],
    priority: 'high',
    status: 'active',
    isPrimaryFocus: true,
    blockedReason: '',
    notes: [],
    createdAt: '2026-06-01T08:00:00.000Z',
    updatedAt: '2026-06-01T09:00:00.000Z',
  },
  {
    id: '2',
    title: '写周报',
    focusNow: '整理这周三件进展',
    nextStep: '发给团队',
    tags: ['工作'],
    priority: 'medium',
    status: 'paused',
    isPrimaryFocus: false,
    blockedReason: '',
    notes: [],
    createdAt: '2026-06-01T07:00:00.000Z',
    updatedAt: '2026-06-01T08:00:00.000Z',
  },
  {
    id: '3',
    title: '报销材料',
    focusNow: '找缺的发票',
    nextStep: '上传附件',
    tags: ['生活'],
    priority: 'low',
    status: 'done',
    isPrimaryFocus: false,
    blockedReason: '',
    notes: [],
    createdAt: '2026-06-01T06:00:00.000Z',
    updatedAt: '2026-06-01T07:00:00.000Z',
    completedAt: new Date().toISOString(),
  },
]

describe('taskSelectors', () => {
  it('returns correct task stats', () => {
    const stats = getTaskStats(tasks)
    expect(stats.total).toBe(3)
    expect(stats.activeCount).toBe(1)
    expect(stats.pausedCount).toBe(1)
    expect(stats.doneCount).toBe(1)
    expect(stats.primaryFocus?.id).toBe('1')
    expect(stats.stepCurrentCount).toBe(0)
    expect(stats.tasksWithoutSteps).toBe(2)
  })

  it('filters and sorts visible tasks by query and focus', () => {
    const visible = getVisibleTasks(tasks, 'all', 'focus', '开发')
    expect(visible).toHaveLength(1)
    expect(visible[0].id).toBe('1')
  })

  it('groups archive tasks into paused and done buckets', () => {
    const archive = getArchiveGroups(tasks)
    expect(archive.paused.map((task) => task.id)).toEqual(['2'])
    expect(archive.done.map((task) => task.id)).toEqual(['3'])
  })

  it('reorders visible tasks while preserving hidden task positions', () => {
    const reordered = reorderTasksByVisibleIds(tasks, ['1', '3'], '3', '1')
    expect(reordered.map((task) => task.id)).toEqual(['3', '2', '1'])
  })
})
