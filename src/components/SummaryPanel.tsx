import { ArrowRight, CheckCircle2, Layers3, PauseCircle, Radar } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ParallelTask } from '@/types/tasks'

interface SummaryPanelProps {
  framed?: boolean
  stats: {
    total: number
    activeCount: number
    pausedCount: number
    doneCount: number
    completedToday: number
    primaryFocus: ParallelTask | null
  }
}

const statItems = [
  { key: 'total', label: '并行总数', icon: Layers3 },
  { key: 'activeCount', label: '正在推进', icon: Radar },
  { key: 'pausedCount', label: '暂停中', icon: PauseCircle },
  { key: 'completedToday', label: '今日完成', icon: CheckCircle2 },
] as const

export default function SummaryPanel({ framed = true, stats }: SummaryPanelProps) {
  return (
    <section className={cn('flex flex-wrap items-stretch gap-1.5', framed && 'panel p-2')}>
      <div className="flex shrink-0 items-center rounded-2xl border border-white/8 bg-black/10 px-2.5 py-1.5">
        <span className="eyebrow">任务舱概览</span>
      </div>
      {statItems.map((item) => {
        const Icon = item.icon
        return (
          <div className="flex min-w-[86px] flex-1 items-center gap-1.5 rounded-2xl border border-white/8 bg-black/10 px-2.5 py-1.5" key={item.key}>
            <div className="rounded-full bg-white/6 p-1 text-slate-300">
              <Icon className="h-3 w-3" />
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.14em] text-slate-500">{item.label}</p>
              <p className="font-display text-base leading-none text-white">{stats[item.key]}</p>
            </div>
          </div>
        )
      })}
      <div className="flex min-w-[210px] flex-[2] items-center gap-2 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1.5 text-xs text-cyan-50">
        <div className="shrink-0 rounded-full bg-cyan-300/10 p-1">
          <ArrowRight className="h-3 w-3" />
        </div>
        {stats.primaryFocus ? (
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-[0.14em] text-cyan-200/70">当前主专注</p>
            <p className="truncate font-display text-sm text-white">{stats.primaryFocus.title}</p>
            <p className="truncate text-[10px] text-cyan-50/90">
              {stats.primaryFocus.nextStep || stats.primaryFocus.focusNow}
            </p>
          </div>
        ) : (
          <p className="text-[10px] leading-5 text-cyan-50/90">还没有主专注，可以在卡片里设定一个当前最重要的线程。</p>
        )}
      </div>
    </section>
  )
}
