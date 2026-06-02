import { useMemo } from 'react'
import { BarChart3, PauseCircle, Target, Trophy } from 'lucide-react'
import ProgressStatsPanel from '@/components/ProgressStatsPanel'
import SummaryPanel from '@/components/SummaryPanel'
import { useTaskStore } from '@/store/useTaskStore'
import { getTaskStats } from '@/utils/taskSelectors'

export default function StatsPage() {
  const tasks = useTaskStore((state) => state.tasks)
  const stats = useMemo(() => getTaskStats(tasks), [tasks])

  return (
    <div className="grid h-full min-h-0 gap-2.5 xl:grid-cols-[minmax(0,1.4fr)_320px]">
      <div className="min-h-0 overflow-y-auto">
        <ProgressStatsPanel stats={stats} />
      </div>

      <div className="grid min-h-0 gap-2.5">
        <SummaryPanel stats={stats} />

        <section className="panel flex flex-col gap-2.5 p-2.5">
          <div>
            <p className="eyebrow">推进信号</p>
            <p className="text-[11px] text-slate-400">把当前多线程状态压缩成几个最容易判断的指标。</p>
          </div>

          <div className="grid gap-1.5">
            {[
              { icon: Target, iconClassName: 'text-cyan-200', label: '主专注', value: stats.primaryFocus ? stats.primaryFocus.title : '还没有指定' },
              { icon: PauseCircle, iconClassName: 'text-slate-300', label: '暂停缓冲', value: `${stats.pausedCount} 个任务在归档区待恢复` },
              { icon: Trophy, iconClassName: 'text-emerald-200', label: '完成节奏', value: `今天已关掉 ${stats.completedToday} 个线程` },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div className="rounded-2xl border border-white/8 bg-black/10 px-2.5 py-2 text-[11px] text-slate-200" key={item.label}>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Icon className={`h-3.5 w-3.5 ${item.iconClassName}`} />
                    {item.label}
                  </div>
                  <p className="mt-1 text-sm text-white">{item.value}</p>
                </div>
              )
            })}

            <div className="rounded-2xl border border-cyan-300/15 bg-cyan-300/8 px-2.5 py-2 text-[11px] leading-5 text-cyan-50">
              <div className="flex items-center gap-1.5">
                <BarChart3 className="h-3.5 w-3.5" />
                统计页现在独立出来，不再占用主看板空间。
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
