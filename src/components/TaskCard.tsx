import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, CircleOff, GripVertical, PauseCircle, PencilLine, Play, Target, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getTaskStepGroups, getTaskSteps } from '@/utils/taskSteps'
import { formatRelativeTime } from '@/utils/taskSelectors'
import { priorityMeta, statusMeta, type ParallelTask } from '@/types/tasks'

interface TaskCardProps {
  task: ParallelTask
  dragEnabled?: boolean
  dragging?: boolean
  dropTarget?: boolean
  onEdit: (taskId: string) => void
  onDelete: (task: ParallelTask) => void
  onPrimaryFocus: (taskId: string) => void
  onStatusChange: (taskId: string, status: ParallelTask['status']) => void
  onCompleteStep?: (taskId: string, stepId: string) => void
  canMoveUp?: boolean
  canMoveDown?: boolean
  onMoveUp?: (taskId: string) => void
  onMoveDown?: (taskId: string) => void
  onDragStart?: (taskId: string) => void
  onDragEnd?: () => void
  onDragOver?: (taskId: string) => void
  onDrop?: (taskId: string) => void
}

export default function TaskCard({
  task,
  dragEnabled = false,
  dragging = false,
  dropTarget = false,
  onEdit,
  onDelete,
  onPrimaryFocus,
  onStatusChange,
  onCompleteStep,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: TaskCardProps) {
  const isDormant = task.status === 'paused' || task.status === 'done'
  const secondaryActionClass = 'icon-button h-8 w-8'
  const taskSteps = getTaskSteps(task)
  const stepGroups = getTaskStepGroups(task)

  return (
    <article
      className={cn(
        'panel group flex h-full min-h-[188px] flex-col gap-2.5 p-2.5 transition duration-300 hover:-translate-y-0.5 hover:border-white/20',
        task.isPrimaryFocus && 'border-cyan-300/45 shadow-[0_0_60px_rgba(34,211,238,0.12)]',
        isDormant && 'opacity-80',
        dragEnabled && 'cursor-default',
        dragging && 'scale-[0.98] opacity-45',
        dropTarget && 'border-cyan-300/65 bg-cyan-300/5',
      )}
      onDragOver={(event) => {
        if (!dragEnabled || !onDragOver) {
          return
        }
        event.preventDefault()
        onDragOver(task.id)
      }}
      onDrop={(event) => {
        if (!dragEnabled || !onDrop) {
          return
        }
        event.preventDefault()
        onDrop(task.id)
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={cn('rounded-full border px-2.5 py-1 text-[10px]', statusMeta[task.status].tone)}>
              {statusMeta[task.status].label}
            </span>
            <span className={cn('text-[10px] uppercase tracking-[0.18em]', priorityMeta[task.priority].tone)}>
              {priorityMeta[task.priority].label}
            </span>
            {task.isPrimaryFocus ? <span className="signal-dot">主专注</span> : null}
          </div>
          <div>
            <h3 className="truncate font-display text-lg leading-tight text-white">{task.title}</h3>
            <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
              {formatRelativeTime(task.updatedAt)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {dragEnabled ? (
            <button
              className={secondaryActionClass}
              disabled={!canMoveUp}
              onClick={() => onMoveUp?.(task.id)}
              title="上移"
              type="button"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          ) : null}
          {dragEnabled ? (
            <button
              className={secondaryActionClass}
              disabled={!canMoveDown}
              onClick={() => onMoveDown?.(task.id)}
              title="下移"
              type="button"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          ) : null}
          {dragEnabled ? (
            <button
              aria-label="拖拽排序"
              className={`${secondaryActionClass} cursor-grab active:cursor-grabbing`}
              draggable
              onDragEnd={() => onDragEnd?.()}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', task.id)
                onDragStart?.(task.id)
              }}
              type="button"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <button className={secondaryActionClass} onClick={() => onEdit(task.id)} title="查看详情" type="button">
            <PencilLine className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="rounded-2xl border border-white/8 bg-black/10 px-2.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <p className="data-label">此刻专注</p>
            {stepGroups.currentStep ? (
              <button
                className="pill-button px-2 py-1 text-[10px]"
                onClick={() => onCompleteStep?.(task.id, stepGroups.currentStep!.id)}
                type="button"
              >
                <CheckCircle2 className="h-3 w-3" />
                完成这一步
              </button>
            ) : null}
          </div>
          <p className="mt-1 text-xs leading-5 text-slate-100">
            {task.focusNow || '还没有写当前专注，点右上角编辑可补充。'}
          </p>
        </div>
        <div className="flex items-start gap-2 rounded-2xl border border-white/8 bg-black/12 px-2.5 py-2 text-[11px] leading-5 text-slate-300">
          <ArrowRight className="mt-1 h-3 w-3 shrink-0 text-cyan-200" />
          <span>{task.nextStep || '先把当前这一步做完。'}</span>
        </div>
        {task.blockedReason ? (
          <div className="rounded-2xl border border-amber-300/15 bg-amber-300/8 px-2.5 py-2">
            <p className="data-label">当前阻塞</p>
            <p className="mt-1 text-[11px] leading-5 text-amber-50">
              {task.blockedReason}
            </p>
          </div>
        ) : null}
      </div>

      {task.tags.length ? (
        <div className="mt-auto flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <span className="rounded-full border border-white/10 px-2 py-1 text-[10px] text-slate-300" key={tag}>
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      {taskSteps.length ? (
        <div className="flex flex-wrap gap-1 text-[10px] text-slate-400">
          <span className="rounded-full border border-white/10 px-2 py-1">
            当前 {stepGroups.currentStep ? 1 : 0}
          </span>
          <span className="rounded-full border border-white/10 px-2 py-1">
            待执行 {stepGroups.pendingSteps.length}
          </span>
          <span className="rounded-full border border-white/10 px-2 py-1">
            已完成 {stepGroups.completedSteps.length}
          </span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-2">
        {!isDormant ? (
          <button className="pill-button pill-button-primary px-2.5 py-1" onClick={() => onPrimaryFocus(task.id)} type="button">
            <Target className="h-3.5 w-3.5" />
            设为主专注
          </button>
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <button className={secondaryActionClass} onClick={() => onDelete(task)} title="删除事项" type="button">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          {task.status !== 'done' ? (
            <button className={secondaryActionClass} onClick={() => onStatusChange(task.id, 'done')} title="标记完成" type="button">
              <CircleOff className="h-3.5 w-3.5" />
            </button>
          ) : null}
          {task.status !== 'paused' ? (
            <button className={secondaryActionClass} onClick={() => onStatusChange(task.id, 'paused')} title="暂停事项" type="button">
              <PauseCircle className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button className={secondaryActionClass} onClick={() => onStatusChange(task.id, 'active')} title="继续事项" type="button">
              <Play className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
