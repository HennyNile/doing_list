import type { LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, CheckCircle2, History, ListTodo, PanelRightOpen, Plus, Trash2, X } from 'lucide-react'
import { useTaskStore } from '@/store/useTaskStore'
import {
  priorityMeta,
  statusMeta,
  type ParallelTask,
  type TaskNote,
  type TaskPriority,
  type TaskStatus,
  type TaskStep,
} from '@/types/tasks'
import {
  addStepToTask,
  completeTaskStep as completeTaskStepFlow,
  deleteTaskStep as deleteTaskStepFlow,
  getTaskStepGroups,
  getTaskSteps,
  reorderTaskStep as reorderTaskStepFlow,
  setCurrentTaskStep as setCurrentTaskStepFlow,
  syncTaskFocusFieldsToSteps,
  syncTaskWithSteps,
  updateTaskStepTitle as updateTaskStepTitleFlow,
} from '@/utils/taskSteps'
import { formatRelativeTime } from '@/utils/taskSelectors'

const statusOptions: TaskStatus[] = ['active', 'blocked', 'paused', 'done']
const priorityOptions: TaskPriority[] = ['low', 'medium', 'high']

interface TaskEditorDrawerProps {
  draftTask?: ParallelTask | null
  onCloseDraft?: () => void
  onDraftChange?: (draftTask: ParallelTask | null) => void
  onRequestDelete: (taskId: string, taskTitle: string) => void
  onSubmitDraft?: (task: ParallelTask) => void
}

export default function TaskEditorDrawer({
  draftTask = null,
  onCloseDraft,
  onDraftChange,
  onRequestDelete,
  onSubmitDraft,
}: TaskEditorDrawerProps) {
  const tasks = useTaskStore((state) => state.tasks)
  const selectedTaskId = useTaskStore((state) => state.selectedTaskId)
  const selectTask = useTaskStore((state) => state.selectTask)
  const updateTask = useTaskStore((state) => state.updateTask)
  const updateTaskFocusFields = useTaskStore((state) => state.updateTaskFocusFields)
  const addTaskStep = useTaskStore((state) => state.addTaskStep)
  const updateTaskStepTitle = useTaskStore((state) => state.updateTaskStepTitle)
  const completeTaskStep = useTaskStore((state) => state.completeTaskStep)
  const setCurrentTaskStep = useTaskStore((state) => state.setCurrentTaskStep)
  const reorderTaskStep = useTaskStore((state) => state.reorderTaskStep)
  const deleteTaskStep = useTaskStore((state) => state.deleteTaskStep)
  const addNote = useTaskStore((state) => state.addNote)
  const setPrimaryFocus = useTaskStore((state) => state.setPrimaryFocus)
  const [draftNote, setDraftNote] = useState('')
  const [draftStep, setDraftStep] = useState('')

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [selectedTaskId, tasks],
  )

  const isDraftMode = Boolean(draftTask)
  const editorTask = draftTask ?? selectedTask
  const stepGroups = useMemo(() => (editorTask ? getTaskStepGroups(editorTask) : null), [editorTask])
  const steps = useMemo(() => (editorTask ? getTaskSteps(editorTask) : []), [editorTask])
  const activeSteps = useMemo(() => steps.filter((step) => step.status !== 'done'), [steps])

  if (!editorTask) {
    return null
  }

  function applyDraftTask(nextTask: ParallelTask) {
    onDraftChange?.({
      ...syncTaskWithSteps(nextTask),
      updatedAt: new Date().toISOString(),
    })
  }

  function closeDrawer() {
    if (isDraftMode) {
      onCloseDraft?.()
      return
    }

    selectTask(null)
  }

  function updateEditorTask(updates: Partial<ParallelTask>) {
    if (isDraftMode) {
      applyDraftTask({
        ...editorTask,
        ...updates,
        tags: updates.tags ?? editorTask.tags,
        steps: updates.steps ?? editorTask.steps ?? [],
        notes: updates.notes ?? editorTask.notes,
        isPrimaryFocus:
          updates.status === 'paused' || updates.status === 'done'
            ? false
            : (updates.isPrimaryFocus ?? editorTask.isPrimaryFocus),
        completedAt: updates.status === 'done' ? new Date().toISOString() : undefined,
      })
      return
    }

    updateTask(editorTask.id, updates)
  }

  function updateEditorTaskFocusFields(updates: Pick<ParallelTask, 'focusNow' | 'nextStep'>) {
    if (isDraftMode) {
      applyDraftTask(syncTaskFocusFieldsToSteps(editorTask, updates))
      return
    }

    updateTaskFocusFields(editorTask.id, updates)
  }

  function updateTags(tagsText: string) {
    updateEditorTask({
      tags: tagsText
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    })
  }

  function handleAddNote() {
    if (!draftNote.trim()) {
      return
    }

    if (isDraftMode) {
      const note: TaskNote = {
        id: crypto.randomUUID(),
        content: draftNote.trim(),
        createdAt: new Date().toISOString(),
      }
      applyDraftTask({
        ...editorTask,
        notes: [note, ...editorTask.notes],
      })
    } else {
      addNote(editorTask.id, draftNote.trim())
    }

    setDraftNote('')
  }

  function handleDeleteTask() {
    onRequestDelete(editorTask.id, editorTask.title)
  }

  function handleAddStep() {
    if (!draftStep.trim()) {
      return
    }

    if (isDraftMode) {
      applyDraftTask(addStepToTask(editorTask, draftStep.trim()))
    } else {
      addTaskStep(editorTask.id, draftStep.trim())
    }

    setDraftStep('')
  }

  function getActiveStepIndex(stepId: string) {
    return activeSteps.findIndex((step) => step.id === stepId)
  }

  function applyStepMutation(nextTask: ParallelTask, action: () => void) {
    if (isDraftMode) {
      applyDraftTask(nextTask)
      return
    }
    action()
  }

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-slate-950/60 backdrop-blur-sm">
      <button aria-label="关闭详情抽屉" className="hidden flex-1 cursor-default lg:block" onClick={closeDrawer} type="button" />
      <aside className="drawer-panel h-full w-full max-w-2xl overflow-y-auto p-5 md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">{isDraftMode ? '新事项草稿' : '事项详情'}</p>
            <h2 className="mt-2 font-display text-3xl text-white">{editorTask.title || '还没命名的新事项'}</h2>
            <p className="mt-2 text-sm text-slate-400">
              {isDraftMode ? '先在这里补充信息，确认后再加入看板。' : formatRelativeTime(editorTask.updatedAt)}
            </p>
          </div>
          <button className="icon-button" onClick={closeDrawer} type="button">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm text-slate-300 md:col-span-2">
            <span>事项名称</span>
            <input
              className="input-shell"
              onChange={(event) => updateEditorTask({ title: event.target.value })}
              value={editorTask.title}
            />
          </label>
          <label className="space-y-2 text-sm text-slate-300 md:col-span-2">
            <span>当前专注点</span>
            <textarea
              className="input-shell min-h-28 resize-none"
              onChange={(event) => updateEditorTaskFocusFields({ focusNow: event.target.value, nextStep: editorTask.nextStep })}
              placeholder="这里的修改会同步到当前步骤"
              value={editorTask.focusNow}
            />
          </label>
          <label className="space-y-2 text-sm text-slate-300 md:col-span-2">
            <span>下一步动作</span>
            <textarea
              className="input-shell min-h-24 resize-none"
              onChange={(event) => updateEditorTaskFocusFields({ focusNow: editorTask.focusNow, nextStep: event.target.value })}
              placeholder="这里的修改会同步到第一条待执行步骤"
              value={editorTask.nextStep}
            />
          </label>
          <label className="space-y-2 text-sm text-slate-300">
            <span>标签</span>
            <input
              className="input-shell"
              onChange={(event) => updateTags(event.target.value)}
              placeholder="工作, 产品, 学习"
              value={editorTask.tags.join(', ')}
            />
          </label>
          <label className="space-y-2 text-sm text-slate-300">
            <span>阻塞原因</span>
            <input
              className="input-shell"
              onChange={(event) => updateEditorTask({ blockedReason: event.target.value })}
              placeholder="如果当前被卡住，可以写在这里"
              value={editorTask.blockedReason ?? ''}
            />
          </label>
        </div>

        <div className="mt-6 rounded-[28px] border border-white/8 bg-black/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="data-label">步骤推进</p>
              <p className="mt-1 text-sm text-slate-400">每一步都可以存档，完成后会自动把下一步顶到“此刻专注”。</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/5 px-3 py-2 text-xs text-slate-300">
              已经历 {stepGroups?.completedSteps.length ?? 0} 步
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 md:flex-row">
            <input
              className="input-shell flex-1"
              onChange={(event) => setDraftStep(event.target.value)}
              placeholder="新增一个步骤，比如：把筛选逻辑补齐"
              value={draftStep}
            />
            <button className="pill-button pill-button-primary h-fit" onClick={handleAddStep} type="button">
              <Plus className="h-4 w-4" />
              添加步骤
            </button>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <ListTodo className="h-4 w-4 text-cyan-200" />
              当前与待执行步骤
            </div>
            {stepGroups?.currentStep || stepGroups?.pendingSteps.length ? (
              <>
                {stepGroups.currentStep ? (
                  <EditableStepCard
                    actions={[
                      {
                        label: '上移',
                        icon: ArrowUp,
                        disabled: getActiveStepIndex(stepGroups.currentStep.id) === 0,
                        onClick: () =>
                          applyStepMutation(reorderTaskStepFlow(editorTask, stepGroups.currentStep!.id, 'up'), () =>
                            reorderTaskStep(editorTask.id, stepGroups.currentStep!.id, 'up'),
                          ),
                      },
                      {
                        label: '下移',
                        icon: ArrowDown,
                        disabled: getActiveStepIndex(stepGroups.currentStep.id) === activeSteps.length - 1,
                        onClick: () =>
                          applyStepMutation(reorderTaskStepFlow(editorTask, stepGroups.currentStep!.id, 'down'), () =>
                            reorderTaskStep(editorTask.id, stepGroups.currentStep!.id, 'down'),
                          ),
                      },
                      {
                        label: '完成这一步',
                        icon: CheckCircle2,
                        onClick: () =>
                          applyStepMutation(completeTaskStepFlow(editorTask, stepGroups.currentStep!.id), () =>
                            completeTaskStep(editorTask.id, stepGroups.currentStep!.id),
                          ),
                      },
                      {
                        label: '删除',
                        icon: Trash2,
                        onClick: () =>
                          applyStepMutation(deleteTaskStepFlow(editorTask, stepGroups.currentStep!.id), () =>
                            deleteTaskStep(editorTask.id, stepGroups.currentStep!.id),
                          ),
                      },
                    ]}
                    badgeClassName="signal-dot"
                    cardClassName="rounded-3xl border border-cyan-300/20 bg-cyan-300/8 p-4"
                    key={stepGroups.currentStep.id}
                    label="当前专注"
                    onChange={(title) =>
                      applyStepMutation(updateTaskStepTitleFlow(editorTask, stepGroups.currentStep!.id, title), () =>
                        updateTaskStepTitle(editorTask.id, stepGroups.currentStep!.id, title),
                      )
                    }
                    step={stepGroups.currentStep}
                  />
                ) : null}

                {stepGroups?.pendingSteps.map((step) => (
                  <EditableStepCard
                    actions={[
                      {
                        label: '上移',
                        icon: ArrowUp,
                        disabled: getActiveStepIndex(step.id) === 0,
                        onClick: () =>
                          applyStepMutation(reorderTaskStepFlow(editorTask, step.id, 'up'), () =>
                            reorderTaskStep(editorTask.id, step.id, 'up'),
                          ),
                      },
                      {
                        label: '下移',
                        icon: ArrowDown,
                        disabled: getActiveStepIndex(step.id) === activeSteps.length - 1,
                        onClick: () =>
                          applyStepMutation(reorderTaskStepFlow(editorTask, step.id, 'down'), () =>
                            reorderTaskStep(editorTask.id, step.id, 'down'),
                          ),
                      },
                      {
                        label: '设为此刻专注',
                        onClick: () =>
                          applyStepMutation(setCurrentTaskStepFlow(editorTask, step.id), () =>
                            setCurrentTaskStep(editorTask.id, step.id),
                          ),
                      },
                      {
                        label: '标记完成',
                        icon: CheckCircle2,
                        onClick: () =>
                          applyStepMutation(completeTaskStepFlow(editorTask, step.id), () =>
                            completeTaskStep(editorTask.id, step.id),
                          ),
                      },
                      {
                        label: '删除',
                        icon: Trash2,
                        onClick: () =>
                          applyStepMutation(deleteTaskStepFlow(editorTask, step.id), () =>
                            deleteTaskStep(editorTask.id, step.id),
                          ),
                      },
                    ]}
                    badgeClassName="rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-slate-300"
                    cardClassName="rounded-3xl border border-white/8 bg-white/5 p-4"
                    key={step.id}
                    label="待执行"
                    onChange={(title) =>
                      applyStepMutation(updateTaskStepTitleFlow(editorTask, step.id, title), () =>
                        updateTaskStepTitle(editorTask.id, step.id, title),
                      )
                    }
                    step={step}
                  />
                ))}
              </>
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 p-4 text-sm text-slate-400">
                还没有步骤。你可以先补一组步骤，后面每完成一步都会自动进入历史。
              </div>
            )}
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <History className="h-4 w-4 text-emerald-200" />
              已经历的步骤
            </div>
            {stepGroups?.completedSteps.length ? (
              stepGroups.completedSteps.map((step) => (
                <CompletedStepCard
                  key={step.id}
                  onDelete={() =>
                    applyStepMutation(deleteTaskStepFlow(editorTask, step.id), () => deleteTaskStep(editorTask.id, step.id))
                  }
                  step={step}
                />
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 p-4 text-sm text-slate-400">
                这里会记录这个任务已经走过的每一步。
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 space-y-4 rounded-[28px] border border-white/8 bg-black/10 p-4">
          <div>
            <p className="data-label">状态</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {statusOptions.map((status) => (
                <button
                  className={editorTask.status === status ? `pill-button ${statusMeta[status].tone}` : 'pill-button'}
                  key={status}
                  onClick={() => updateEditorTask({ status })}
                  type="button"
                >
                  {statusMeta[status].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="data-label">优先级</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {priorityOptions.map((priority) => (
                <button
                  className={editorTask.priority === priority ? 'pill-button pill-button-primary' : 'pill-button'}
                  key={priority}
                  onClick={() => updateEditorTask({ priority })}
                  type="button"
                >
                  {priorityMeta[priority].label}
                </button>
              ))}
            </div>
          </div>

          {isDraftMode ? null : (
            <>
              <button className="pill-button pill-button-primary" onClick={() => setPrimaryFocus(editorTask.id)} type="button">
                <PanelRightOpen className="h-4 w-4" />
                设为当前主专注
              </button>
              <button className="pill-button" onClick={handleDeleteTask} type="button">
                <Trash2 className="h-4 w-4" />
                删除事项
              </button>
            </>
          )}
        </div>

        <div className="mt-6 rounded-[28px] border border-white/8 bg-black/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="data-label">备注时间线</p>
              <p className="mt-1 text-sm text-slate-400">每次切换前记一句，下次就能迅速找回上下文。</p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 md:flex-row">
            <textarea
              className="input-shell min-h-24 flex-1 resize-none"
              onChange={(event) => setDraftNote(event.target.value)}
              placeholder="写下离开这个事项前，最重要的一句提醒"
              value={draftNote}
            />
            <button className="pill-button pill-button-primary h-fit" onClick={handleAddNote} type="button">
              <Plus className="h-4 w-4" />
              追加备注
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {editorTask.notes.map((note) => (
              <div className="rounded-3xl border border-white/8 bg-white/5 p-4" key={note.id}>
                <p className="text-sm leading-6 text-slate-200">{note.content}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.22em] text-slate-500">
                  {formatRelativeTime(note.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {isDraftMode ? (
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button className="pill-button" onClick={closeDrawer} type="button">
              先不加入
            </button>
            <button
              className="pill-button pill-button-primary"
              onClick={() => {
                if (!editorTask.title.trim()) {
                  return
                }
                onSubmitDraft?.(editorTask)
                onCloseDraft?.()
              }}
              type="button"
            >
              <Plus className="h-4 w-4" />
              加入看板
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  )
}

interface StepAction {
  label: string
  onClick: () => void
  disabled?: boolean
  icon?: LucideIcon
}

function EditableStepCard({
  label,
  step,
  onChange,
  actions,
  cardClassName,
  badgeClassName,
}: {
  label: string
  step: TaskStep
  onChange: (title: string) => void
  actions: StepAction[]
  cardClassName: string
  badgeClassName: string
}) {
  return (
    <div className={cardClassName}>
      <div className="flex items-center justify-between gap-3">
        <span className={badgeClassName}>{label}</span>
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => {
            const Icon = action.icon
            return (
              <button className="pill-button" disabled={action.disabled} key={action.label} onClick={action.onClick} type="button">
                {Icon ? <Icon className="h-4 w-4" /> : null}
                {action.label}
              </button>
            )
          })}
        </div>
      </div>
      <input className="input-shell mt-3" onChange={(event) => onChange(event.target.value)} value={step.title} />
    </div>
  )
}

function CompletedStepCard({
  step,
  onDelete,
}: {
  step: TaskStep
  onDelete: () => void
}) {
  return (
    <div className="rounded-3xl border border-emerald-300/10 bg-emerald-300/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm leading-6 text-slate-100">{step.title}</p>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-emerald-300/20 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-emerald-200">
            已完成
          </span>
          <button className="pill-button" onClick={onDelete} type="button">
            <Trash2 className="h-4 w-4" />
            删除
          </button>
        </div>
      </div>
      <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">
        {formatRelativeTime(step.completedAt ?? step.createdAt)}
      </p>
    </div>
  )
}
