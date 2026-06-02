import { useMemo, useState } from 'react'
import { Grip, Search, SlidersHorizontal } from 'lucide-react'
import ConfirmDialog from '@/components/ConfirmDialog'
import Empty from '@/components/Empty'
import QuickAddBar from '@/components/QuickAddBar'
import SummaryPanel from '@/components/SummaryPanel'
import TaskCard from '@/components/TaskCard'
import TaskEditorDrawer from '@/components/TaskEditorDrawer'
import { createTaskDraft, useTaskStore } from '@/store/useTaskStore'
import type { ParallelTask } from '@/types/tasks'
import type { SortOption, TaskFilter, TaskPriority, TaskStatus } from '@/types/tasks'
import { getStatusOptions, getTaskStats, getVisibleTasks } from '@/utils/taskSelectors'

const sortOptions: Array<{ value: SortOption; label: string }> = [
  { value: 'manual', label: '手动排序' },
  { value: 'focus', label: '按主专注' },
  { value: 'updatedAt', label: '按最近更新' },
  { value: 'priority', label: '按优先级' },
]

export default function Home() {
  const tasks = useTaskStore((state) => state.tasks)
  const filterStatus = useTaskStore((state) => state.filterStatus)
  const sortBy = useTaskStore((state) => state.sortBy)
  const searchQuery = useTaskStore((state) => state.searchQuery)
  const setFilterStatus = useTaskStore((state) => state.setFilterStatus)
  const setSortBy = useTaskStore((state) => state.setSortBy)
  const setSearchQuery = useTaskStore((state) => state.setSearchQuery)
  const setPrimaryFocus = useTaskStore((state) => state.setPrimaryFocus)
  const reorderTasks = useTaskStore((state) => state.reorderTasks)
  const deleteTask = useTaskStore((state) => state.deleteTask)
  const addPreparedTask = useTaskStore((state) => state.addPreparedTask)
  const updateTask = useTaskStore((state) => state.updateTask)
  const completeTaskStep = useTaskStore((state) => state.completeTaskStep)
  const selectTask = useTaskStore((state) => state.selectTask)
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null)
  const [pendingDeleteTask, setPendingDeleteTask] = useState<{ id: string; title: string } | null>(null)
  const [draftTask, setDraftTask] = useState<ParallelTask | null>(null)

  const stats = useMemo(() => getTaskStats(tasks), [tasks])
  const visibleTasks = useMemo(
    () => getVisibleTasks(tasks, filterStatus, sortBy, searchQuery),
    [tasks, filterStatus, sortBy, searchQuery],
  )
  const isManualSort = sortBy === 'manual'
  const visibleTaskIds = useMemo(() => visibleTasks.map((task) => task.id), [visibleTasks])

  function handleDrop(targetTaskId: string) {
    if (!draggedTaskId || draggedTaskId === targetTaskId) {
      setDraggedTaskId(null)
      setDragOverTaskId(null)
      return
    }

    reorderTasks(draggedTaskId, targetTaskId, visibleTaskIds)
    setDraggedTaskId(null)
    setDragOverTaskId(null)
  }

  function moveTask(taskId: string, direction: 'up' | 'down') {
    const currentIndex = visibleTaskIds.indexOf(taskId)
    if (currentIndex < 0) {
      return
    }

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    const targetTaskId = visibleTaskIds[targetIndex]

    if (!targetTaskId) {
      return
    }

    reorderTasks(taskId, targetTaskId, visibleTaskIds)
  }

  return (
    <div className="grid h-full min-h-0 gap-2.5 xl:grid-cols-[296px_minmax(0,1fr)]">
      <section className="panel flex min-h-0 flex-col gap-3 overflow-y-auto p-2.5">
        <QuickAddBar framed={false} onOpenEditor={(draft) => setDraftTask(createTaskDraft(draft))} />
        <div className="border-t border-white/8 pt-3">
          <SummaryPanel framed={false} stats={stats} />
        </div>
      </section>

      <section className="panel flex min-h-0 flex-col overflow-hidden p-2.5">
        <div className="flex shrink-0 flex-col gap-2.5 border-b border-white/8 pb-2.5">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <label className="relative block lg:min-w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
              <input
                className="input-shell pl-10"
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="搜索事项、专注点、标签或阻塞词"
                value={searchQuery}
              />
            </label>
            <div className="flex items-center gap-1.5 rounded-2xl border border-white/8 bg-white/5 px-2.5 py-1.5 text-[10px] leading-5 text-slate-300">
              <Grip className="h-3 w-3 text-cyan-200" />
              {isManualSort ? '手动排序已开启，可拖拽，也可用卡片右上角上下按钮调整顺序。' : '切到手动排序后，可拖拽或用上下按钮自定义顺序。'}
            </div>
          </div>

          <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap gap-1">
              {getStatusOptions().map((option) => (
                <button
                  className={filterStatus === option.value ? 'pill-button pill-button-primary' : 'pill-button'}
                  key={option.value}
                  onClick={() => setFilterStatus(option.value as TaskFilter)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <SlidersHorizontal className="h-3 w-3" />
                排序
              </span>
              {sortOptions.map((option) => (
                <button
                  className={sortBy === option.value ? 'pill-button pill-button-primary' : 'pill-button'}
                  key={option.value}
                  onClick={() => setSortBy(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto">
          {visibleTasks.length ? (
            <section className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
              {visibleTasks.map((task) => (
                <TaskCard
                  canMoveDown={visibleTaskIds.indexOf(task.id) < visibleTaskIds.length - 1}
                  canMoveUp={visibleTaskIds.indexOf(task.id) > 0}
                  dragEnabled={isManualSort}
                  dragging={draggedTaskId === task.id}
                  dropTarget={dragOverTaskId === task.id && draggedTaskId !== task.id}
                  key={task.id}
                  onDelete={(task) => setPendingDeleteTask({ id: task.id, title: task.title })}
                  onDragEnd={() => {
                    setDraggedTaskId(null)
                    setDragOverTaskId(null)
                  }}
                  onDragOver={setDragOverTaskId}
                  onDragStart={setDraggedTaskId}
                  onDrop={handleDrop}
                  onEdit={selectTask}
                  onCompleteStep={completeTaskStep}
                  onMoveDown={(taskId) => moveTask(taskId, 'down')}
                  onMoveUp={(taskId) => moveTask(taskId, 'up')}
                  onPrimaryFocus={setPrimaryFocus}
                  onStatusChange={(taskId, status) => updateTask(taskId, { status: status as TaskStatus })}
                  task={task}
                />
              ))}
            </section>
          ) : (
            <Empty
              actionLabel="清空筛选"
              className="h-full"
              description="先写下这件事的名字，再写一句‘此刻最该做什么’，你的并行状态就已经被外显出来了。"
              onAction={() => {
                setFilterStatus('all')
                setSearchQuery('')
              }}
              title="当前筛选条件下没有事项"
            />
          )}
        </div>
      </section>

      <TaskEditorDrawer
        draftTask={draftTask}
        onCloseDraft={() => setDraftTask(null)}
        onDraftChange={setDraftTask}
        onRequestDelete={(taskId, taskTitle) => {
          setPendingDeleteTask({ id: taskId, title: taskTitle })
        }}
        onSubmitDraft={(task) => {
          addPreparedTask(task)
          setDraftTask(null)
        }}
      />
      <ConfirmDialog
        cancelLabel="保留事项"
        confirmLabel="确认删除"
        description={
          pendingDeleteTask
            ? `删除“${pendingDeleteTask.title}”后将无法恢复，相关备注和当前专注信息也会一起移除。`
            : ''
        }
        onCancel={() => setPendingDeleteTask(null)}
        onConfirm={() => {
          if (!pendingDeleteTask) {
            return
          }
          deleteTask(pendingDeleteTask.id)
          setPendingDeleteTask(null)
        }}
        open={Boolean(pendingDeleteTask)}
        title="确定要删除这个事项吗？"
      />
    </div>
  )
}
