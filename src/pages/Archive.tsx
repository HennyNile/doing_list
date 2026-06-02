import { ArchiveRestore, PauseCircle, RefreshCcw, Trophy } from 'lucide-react'
import Empty from '@/components/Empty'
import { useTaskStore } from '@/store/useTaskStore'
import { getArchiveGroups, formatRelativeTime } from '@/utils/taskSelectors'

export default function ArchivePage() {
  const tasks = useTaskStore((state) => state.tasks)
  const reopenTask = useTaskStore((state) => state.reopenTask)
  const selectTask = useTaskStore((state) => state.selectTask)
  const { paused, done } = getArchiveGroups(tasks)

  return (
    <div className="grid h-full min-h-0 gap-3 xl:grid-cols-2">
      <section className="panel flex min-h-0 flex-col p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="eyebrow">暂停事项</p>
            <h1 className="font-display text-xl text-white">先停放，不代表丢失</h1>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
            {paused.length} 项
          </div>
        </div>

        <div className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto">
          {paused.length ? (
            paused.map((task) => (
              <article className="rounded-[22px] border border-white/8 bg-black/10 p-3" key={task.id}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-slate-400">
                      <PauseCircle className="h-3.5 w-3.5" />
                      <span className="text-[10px] uppercase tracking-[0.2em]">{formatRelativeTime(task.updatedAt)}</span>
                    </div>
                    <h2 className="mt-2 font-display text-xl text-white">{task.title}</h2>
                    <p className="mt-2 text-xs leading-5 text-slate-300">{task.focusNow}</p>
                  </div>
                  <button className="pill-button" onClick={() => selectTask(task.id)} type="button">
                    查看详情
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button className="pill-button pill-button-primary" onClick={() => reopenTask(task.id)} type="button">
                    <RefreshCcw className="h-4 w-4" />
                    重新激活
                  </button>
                  {task.tags.map((tag) => (
                    <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-slate-300" key={tag}>
                      #{tag}
                    </span>
                  ))}
                </div>
              </article>
            ))
          ) : (
            <Empty
              description="暂停区是一个临时停机坪。你可以放心把不该此刻处理的事停在这里，而不是靠脑子一直记着。"
              icon={<ArchiveRestore className="h-5 w-5" />}
              title="还没有暂停事项"
            />
          )}
        </div>
      </section>

      <section className="panel flex min-h-0 flex-col p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="eyebrow">完成复盘</p>
            <h2 className="font-display text-xl text-white">已经跑完的线程</h2>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
            {done.length} 项
          </div>
        </div>

        <div className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto">
          {done.length ? (
            done.map((task) => (
              <article className="rounded-[22px] border border-emerald-300/10 bg-emerald-300/5 p-3" key={task.id}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-emerald-200/70">
                      <Trophy className="h-3.5 w-3.5" />
                      <span className="text-[10px] uppercase tracking-[0.2em]">
                        {task.completedAt ? formatRelativeTime(task.completedAt) : '已完成'}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-xl text-white">{task.title}</h2>
                    <p className="mt-2 text-xs leading-5 text-slate-200">最后一段专注：{task.focusNow}</p>
                    {task.nextStep ? (
                      <p className="mt-1 text-xs leading-5 text-slate-400">收尾动作：{task.nextStep}</p>
                    ) : null}
                  </div>
                  <button className="pill-button" onClick={() => reopenTask(task.id)} type="button">
                    <RefreshCcw className="h-4 w-4" />
                    再次激活
                  </button>
                </div>
              </article>
            ))
          ) : (
            <Empty
              description="完成区会记录你已经真正关掉的线程。哪怕只是一个小闭环，也值得留在这里，让你看见自己在前进。"
              icon={<Trophy className="h-5 w-5" />}
              title="还没有完成事项"
            />
          )}
        </div>
      </section>
    </div>
  )
}
