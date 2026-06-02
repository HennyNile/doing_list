import { Activity, ListChecks, Route, ScanSearch } from 'lucide-react'

interface ProgressStatsPanelProps {
  stats: {
    stepDoneCount: number
    stepPendingCount: number
    stepCurrentCount: number
    tasksWithSteps: number
    tasksWithoutSteps: number
    focusCoverage: number
  }
}

const panelItems = [
  { key: 'stepDoneCount', label: '已完成步骤', icon: ListChecks },
  { key: 'stepPendingCount', label: '待推进步骤', icon: Route },
  { key: 'tasksWithoutSteps', label: '未拆步骤', icon: ScanSearch },
  { key: 'focusCoverage', label: '专注覆盖', icon: Activity, suffix: '%' },
] as const

export default function ProgressStatsPanel({ stats }: ProgressStatsPanelProps) {
  return (
    <section className="panel flex flex-col gap-2 p-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="eyebrow">推进统计</p>
          <p className="text-[11px] text-slate-400">看当前任务拆解得够不够清楚，步骤有没有真正往前走。</p>
        </div>
        <div className="rounded-2xl border border-white/8 bg-white/5 px-2.5 py-1.5 text-[10px] text-slate-300">
          已拆解 {stats.tasksWithSteps} 个任务
        </div>
      </div>

      <div className="grid gap-1.5 md:grid-cols-4">
        {panelItems.map((item) => {
          const Icon = item.icon
          const value = stats[item.key]
          return (
            <div className="rounded-2xl border border-white/8 bg-black/10 px-2.5 py-2" key={item.key}>
              <div className="flex items-center gap-1.5 text-slate-300">
                <Icon className="h-3.5 w-3.5" />
                <span className="text-[10px] uppercase tracking-[0.14em] text-slate-500">{item.label}</span>
              </div>
              <p className="mt-1 font-display text-lg leading-none text-white">
                {value}
                {'suffix' in item ? item.suffix : ''}
              </p>
            </div>
          )
        })}
      </div>

      <div className="rounded-2xl border border-cyan-300/15 bg-cyan-300/8 px-2.5 py-2 text-[11px] leading-5 text-cyan-50">
        {stats.tasksWithoutSteps > 0
          ? `还有 ${stats.tasksWithoutSteps} 个进行中的任务没有拆成步骤，补一下会更容易在切换时找回上下文。`
          : `当前进行中的任务都已经有步骤流了，继续按顺序推进就行。`}
      </div>
    </section>
  )
}
