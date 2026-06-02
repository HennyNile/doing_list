import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTaskStore } from '@/store/useTaskStore'
import { priorityMeta, statusMeta, type TaskPriority, type TaskStatus } from '@/types/tasks'

const quickStatusLabel: Record<TaskStatus, string> = {
  active: '进行',
  blocked: '卡住',
  paused: '暂停',
  done: '完成',
}

interface QuickAddBarProps {
  framed?: boolean
  onOpenEditor: (draft: {
    title: string
    focusNow: string
    status: TaskStatus
    priority: TaskPriority
    isPrimaryFocus: boolean
  }) => void
}

export default function QuickAddBar({ framed = true, onOpenEditor }: QuickAddBarProps) {
  const addTask = useTaskStore((state) => state.addTask)
  const [expanded, setExpanded] = useState(false)
  const [title, setTitle] = useState('')
  const [focusNow, setFocusNow] = useState('')
  const [status, setStatus] = useState<TaskStatus>('active')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [isPrimaryFocus, setIsPrimaryFocus] = useState(true)

  function resetDraft() {
    setTitle('')
    setFocusNow('')
    setStatus('active')
    setPriority('medium')
    setIsPrimaryFocus(true)
    setExpanded(false)
  }

  function submitDraft(openEditor = false) {
    if (!title.trim()) {
      return
    }

    if (openEditor) {
      onOpenEditor({ title, focusNow, status, priority, isPrimaryFocus })
    } else {
      addTask({ title, focusNow, status, priority, isPrimaryFocus })
    }
    resetDraft()
  }

  return (
    <form
      className={cn('flex flex-col gap-2.5', framed && 'panel p-2.5')}
      onSubmit={(event) => {
        event.preventDefault()
        submitDraft()
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="eyebrow">快速新增</p>
          <h2 className="font-display text-base text-white">加一个新线程</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button className="pill-button" onClick={() => setExpanded((current) => !current)} type="button">
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {expanded ? '收起新增' : '展开新增'}
          </button>
        </div>
      </div>

      {expanded ? (
        <>
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>事项名称</span>
            <input
              className="input-shell"
              maxLength={48}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="比如：补完首页交互、写完周报、整理面试题"
              value={title}
            />
          </label>

          <label className="space-y-1.5 text-xs text-slate-300">
            <span>此刻只需要专注什么</span>
            <textarea
              className="input-shell min-h-16 resize-none"
              maxLength={120}
              onChange={(event) => setFocusNow(event.target.value)}
              placeholder="比如：先把列表筛选逻辑写通，不要分心处理样式细节"
              value={focusNow}
            />
          </label>

          <div className="flex flex-wrap items-center gap-2 rounded-[18px] border border-white/8 bg-black/10 px-2.5 py-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500">状态</span>
              <div className="flex flex-wrap gap-1">
                {(['active', 'blocked', 'paused'] as TaskStatus[]).map((option) => (
                  <button
                    className={cn(
                      'pill-button px-2 py-1',
                      status === option && statusMeta[option].tone,
                    )}
                    key={option}
                    onClick={() => {
                      setStatus(option)
                      if (option === 'paused') {
                        setIsPrimaryFocus(false)
                      }
                    }}
                    type="button"
                  >
                    {quickStatusLabel[option]}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-5 w-px bg-white/8" />

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500">优先</span>
              <div className="flex flex-wrap gap-1">
                {(['high', 'medium', 'low'] as TaskPriority[]).map((option) => (
                  <button
                    className={cn(
                      'pill-button px-2 py-1',
                      priority === option && 'pill-button-primary',
                    )}
                    key={option}
                    onClick={() => setPriority(option)}
                    type="button"
                  >
                    {priorityMeta[option].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-5 w-px bg-white/8" />

            <button
              aria-pressed={status !== 'paused' && isPrimaryFocus}
              className={cn(
                'pill-button px-2 py-1',
                status !== 'paused' && isPrimaryFocus && 'pill-button-primary',
                status === 'paused' && 'cursor-not-allowed opacity-60',
              )}
              disabled={status === 'paused'}
              onClick={() => setIsPrimaryFocus((current) => !current)}
              type="button"
            >
              主焦点
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] leading-5 text-slate-400">名称必填；专注可选，这一行配置会一起带入新事项。</p>
            <div className="flex flex-wrap gap-1.5">
              <button className="pill-button pill-button-primary" type="submit">
                <Plus className="h-4 w-4" />
                加入看板
              </button>
              <button className="pill-button" onClick={() => submitDraft(true)} type="button">
                展开编辑
              </button>
            </div>
          </div>
        </>
      ) : (
        <p className="text-[10px] leading-5 text-slate-400">先点“展开新增”，可以直接加入看板，也可以继续打开详情抽屉完善。</p>
      )}
    </form>
  )
}
