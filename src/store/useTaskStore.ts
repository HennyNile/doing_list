import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  ParallelTask,
  SortOption,
  TaskFilter,
  TaskNote,
  TaskPriority,
  TaskStatus,
} from '@/types/tasks'
import {
  addStepToTask,
  completeTaskStep,
  createTaskStepsFromInput,
  deleteTaskStep,
  reorderTaskStep,
  setCurrentTaskStep,
  syncTaskFocusFieldsToSteps,
  syncTaskWithSteps,
  updateTaskStepTitle,
} from '@/utils/taskSteps'
import { reorderTasksByVisibleIds } from '@/utils/taskSelectors'

interface CreateTaskInput {
  title: string
  focusNow?: string
  nextStep?: string
  status?: TaskStatus
  priority?: TaskPriority
  isPrimaryFocus?: boolean
  tags?: string[]
}

interface AddTaskOptions {
  openEditor?: boolean
}

export interface PersistedTaskState {
  tasks: ParallelTask[]
  filterStatus: TaskFilter
  sortBy: SortOption
}

interface TaskStore extends PersistedTaskState {
  tasks: ParallelTask[]
  searchQuery: string
  selectedTaskId: string | null
  addTask: (input: CreateTaskInput, options?: AddTaskOptions) => void
  addPreparedTask: (task: ParallelTask, options?: AddTaskOptions) => void
  deleteTask: (taskId: string) => void
  updateTask: (taskId: string, updates: Partial<ParallelTask>) => void
  updateTaskFocusFields: (taskId: string, updates: Pick<ParallelTask, 'focusNow' | 'nextStep'>) => void
  addTaskStep: (taskId: string, title: string) => void
  updateTaskStepTitle: (taskId: string, stepId: string, title: string) => void
  completeTaskStep: (taskId: string, stepId: string) => void
  setCurrentTaskStep: (taskId: string, stepId: string) => void
  reorderTaskStep: (taskId: string, stepId: string, direction: 'up' | 'down') => void
  deleteTaskStep: (taskId: string, stepId: string) => void
  addNote: (taskId: string, content: string) => void
  reorderTasks: (sourceId: string, targetId: string, visibleTaskIds: string[]) => void
  setPrimaryFocus: (taskId: string) => void
  reopenTask: (taskId: string) => void
  setFilterStatus: (filterStatus: TaskFilter) => void
  setSortBy: (sortBy: SortOption) => void
  setSearchQuery: (query: string) => void
  selectTask: (taskId: string | null) => void
  hydratePersistedState: (snapshot: PersistedTaskState) => void
}

const STORAGE_KEY = 'parallel-focus-capsule'

const seedTasks: ParallelTask[] = [
  createSeedTask({
    title: '并行任务舱首版界面',
    focusNow: '把主看板上的信息层级理顺，只保留最关键的两个字段',
    nextStep: '把详情抽屉里的字段补齐并检查切换流程',
    priority: 'high',
    status: 'active',
    tags: ['产品', '设计'],
    isPrimaryFocus: true,
    note: '先把核心交互做顺，再考虑提醒和番茄钟。',
    hoursAgo: 1,
  }),
  createSeedTask({
    title: '整理这周内容选题',
    focusNow: '把已经有雏形的 3 个选题归类，决定本周只推进哪一个',
    nextStep: '给选中的主题补 5 条关键论点',
    priority: 'medium',
    status: 'blocked',
    tags: ['内容'],
    blockedReason: '需要先翻一下昨天收藏的两篇参考资料。',
    note: '不是没想法，是还没收敛。',
    hoursAgo: 3,
  }),
  createSeedTask({
    title: '报销材料补充',
    focusNow: '确认缺的是哪张发票截图',
    nextStep: '午饭后统一上传并发给财务',
    priority: 'low',
    status: 'paused',
    tags: ['生活'],
    note: '暂停是为了不打断当前编码。',
    hoursAgo: 8,
  }),
]

export const useTaskStore = create<TaskStore>()(
  persist(
    (set) => ({
      ...createDefaultPersistedState(),
      searchQuery: '',
      selectedTaskId: null,
      addTask: (input, options) => {
        const task = createTask(input)
        set((state) => insertTask(state, task, options))
      },
      addPreparedTask: (task, options) => {
        set((state) => insertTask(state, syncTaskWithSteps(task), options))
      },
      deleteTask: (taskId) => {
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== taskId),
          selectedTaskId: state.selectedTaskId === taskId ? null : state.selectedTaskId,
        }))
      },
      updateTask: (taskId, updates) => {
        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task, now) => {
            const nextStatus = updates.status ?? task.status
            return syncTaskWithSteps({
              ...task,
              ...updates,
              tags: updates.tags ?? task.tags,
              steps: updates.steps ?? task.steps ?? [],
              notes: updates.notes ?? task.notes,
              isPrimaryFocus:
                nextStatus === 'paused' || nextStatus === 'done'
                  ? false
                  : (updates.isPrimaryFocus ?? task.isPrimaryFocus),
              updatedAt: now,
              completedAt: nextStatus === 'done' ? now : undefined,
            })
          }, updates.isPrimaryFocus ? (task) => ({ ...task, isPrimaryFocus: false }) : undefined),
        }))
      },
      updateTaskFocusFields: (taskId, updates) => {
        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task, now) => ({
            ...syncTaskFocusFieldsToSteps(task, updates),
            updatedAt: now,
          })),
        }))
      },
      addTaskStep: (taskId, title) => {
        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task, now) => ({
            ...addStepToTask(task, title),
            updatedAt: now,
          })),
        }))
      },
      updateTaskStepTitle: (taskId, stepId, title) => {
        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task, now) => ({
            ...updateTaskStepTitle(task, stepId, title),
            updatedAt: now,
          })),
        }))
      },
      completeTaskStep: (taskId, stepId) => {
        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task, now) => ({
            ...completeTaskStep(task, stepId),
            updatedAt: now,
          })),
        }))
      },
      setCurrentTaskStep: (taskId, stepId) => {
        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task, now) => ({
            ...setCurrentTaskStep(task, stepId),
            updatedAt: now,
          })),
        }))
      },
      reorderTaskStep: (taskId, stepId, direction) => {
        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task, now) => ({
            ...reorderTaskStep(task, stepId, direction),
            updatedAt: now,
          })),
        }))
      },
      deleteTaskStep: (taskId, stepId) => {
        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task, now) => ({
            ...deleteTaskStep(task, stepId),
            updatedAt: now,
          })),
        }))
      },
      addNote: (taskId, content) => {
        const createdAt = new Date().toISOString()
        const note: TaskNote = { id: crypto.randomUUID(), content, createdAt }

        set((state) => ({
          tasks: updateTasksById(state.tasks, taskId, (task) => ({
            ...task,
            notes: [note, ...task.notes],
            updatedAt: createdAt,
          })),
        }))
      },
      reorderTasks: (sourceId, targetId, visibleTaskIds) => {
        set((state) => ({
          tasks: reorderTasksByVisibleIds(state.tasks, visibleTaskIds, sourceId, targetId),
        }))
      },
      setPrimaryFocus: (taskId) => {
        set((state) => ({
          tasks: updateTasksById(
            state.tasks,
            taskId,
            (task, now) => ({ ...task, isPrimaryFocus: true, updatedAt: now }),
            (task) => ({ ...task, isPrimaryFocus: false }),
          ),
        }))
      },
      reopenTask: (taskId) => {
        set((state) => ({
          tasks: updateTasksById(
            state.tasks,
            taskId,
            (task, now) => ({
              ...task,
              status: 'active',
              isPrimaryFocus: true,
              completedAt: undefined,
              updatedAt: now,
            }),
            (task) => ({ ...task, isPrimaryFocus: false }),
          ),
        }))
      },
      setFilterStatus: (filterStatus) => set({ filterStatus }),
      setSortBy: (sortBy) => set({ sortBy }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      selectTask: (selectedTaskId) => set({ selectedTaskId }),
      hydratePersistedState: (snapshot) =>
        set({
          ...normalizePersistedTaskState(snapshot),
          selectedTaskId: null,
        }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => getPersistedTaskState(state),
    },
  ),
)

export function getPersistedTaskState(state: PersistedTaskState): PersistedTaskState {
  return {
    tasks: state.tasks,
    filterStatus: state.filterStatus,
    sortBy: state.sortBy,
  }
}

export function createDefaultPersistedState(): PersistedTaskState {
  return {
    tasks: seedTasks.map(syncTaskWithSteps),
    filterStatus: 'all',
    sortBy: 'manual',
  }
}

export function normalizePersistedTaskState(snapshot: PersistedTaskState): PersistedTaskState {
  return {
    tasks: snapshot.tasks.map(syncTaskWithSteps),
    filterStatus: snapshot.filterStatus,
    sortBy: snapshot.sortBy,
  }
}

export function createTaskDraft(input: CreateTaskInput): ParallelTask {
  return createTask(input)
}

function createTask(input: CreateTaskInput): ParallelTask {
  const now = new Date().toISOString()
  const focusNow = input.focusNow?.trim() ?? ''
  const nextStep = input.nextStep?.trim() ?? ''
  const status = input.status ?? 'active'
  const isPrimaryFocus = status === 'paused' || status === 'done' ? false : (input.isPrimaryFocus ?? true)

  return {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    focusNow,
    nextStep,
    tags: input.tags ?? [],
    priority: input.priority ?? 'medium',
    status,
    isPrimaryFocus,
    blockedReason: '',
    steps: createTaskStepsFromInput(focusNow, nextStep),
    notes: [],
    createdAt: now,
    updatedAt: now,
  }
}

function createSeedTask(input: {
  title: string
  focusNow: string
  nextStep: string
  priority: TaskPriority
  status: TaskStatus
  tags: string[]
  blockedReason?: string
  isPrimaryFocus?: boolean
  note: string
  hoursAgo: number
}): ParallelTask {
  const updatedAt = new Date(Date.now() - input.hoursAgo * 60 * 60 * 1000).toISOString()
  return {
    id: crypto.randomUUID(),
    title: input.title,
    focusNow: input.focusNow,
    nextStep: input.nextStep,
    tags: input.tags,
    priority: input.priority,
    status: input.status,
    isPrimaryFocus: Boolean(input.isPrimaryFocus),
    blockedReason: input.blockedReason,
    steps: [
      {
        id: crypto.randomUUID(),
        title: input.focusNow,
        status: 'current',
        createdAt: updatedAt,
      },
      {
        id: crypto.randomUUID(),
        title: input.nextStep,
        status: 'pending',
        createdAt: updatedAt,
      },
    ],
    notes: [
      {
        id: crypto.randomUUID(),
        content: input.note,
        createdAt: updatedAt,
      },
    ],
    createdAt: updatedAt,
    updatedAt,
    completedAt: input.status === 'done' ? updatedAt : undefined,
  }
}

function insertTask(
  state: Pick<TaskStore, 'tasks'>,
  task: ParallelTask,
  options?: AddTaskOptions,
): Pick<TaskStore, 'tasks' | 'selectedTaskId'> {
  const normalizedTask = syncTaskWithSteps({
    ...task,
    isPrimaryFocus: task.status === 'paused' || task.status === 'done' ? false : task.isPrimaryFocus,
    updatedAt: new Date().toISOString(),
  })

  return {
    tasks: [
      normalizedTask,
      ...state.tasks.map((item) => ({
        ...item,
        isPrimaryFocus: normalizedTask.isPrimaryFocus ? false : item.isPrimaryFocus,
      })),
    ],
    selectedTaskId: options?.openEditor ? normalizedTask.id : null,
  }
}

function updateTasksById(
  tasks: ParallelTask[],
  taskId: string,
  updateMatchedTask: (task: ParallelTask, now: string) => ParallelTask,
  updateOtherTask?: (task: ParallelTask) => ParallelTask,
) {
  const now = new Date().toISOString()
  return tasks.map((task) => {
    if (task.id === taskId) {
      return updateMatchedTask(task, now)
    }
    return updateOtherTask ? updateOtherTask(task) : task
  })
}
