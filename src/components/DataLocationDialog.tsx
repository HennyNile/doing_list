import { Database, FolderOpen, RefreshCw } from 'lucide-react'

interface DataLocationDialogProps {
  open: boolean
  currentPath: string
  configPath: string
  usesDefaultLocation: boolean
  loading?: boolean
  onClose: () => void
  onChangeLocation: () => void
}

export default function DataLocationDialog({
  open,
  currentPath,
  configPath,
  usesDefaultLocation,
  loading = false,
  onClose,
  onChangeLocation,
}: DataLocationDialogProps) {
  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm">
      <button aria-label="关闭数据位置设置" className="absolute inset-0 cursor-default" onClick={onClose} type="button" />
      <div className="panel relative z-10 w-full max-w-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 p-2 text-cyan-100">
            <Database className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">数据位置</p>
            <h2 className="mt-1 font-display text-xl text-white">把任务数据保存到应用外部</h2>
            <p className="mt-2 text-xs leading-6 text-slate-300">
              这样即使重新安装桌面版，也可以继续加载之前写过的数据。
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-2xl border border-white/8 bg-black/10 p-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">当前数据文件</p>
            <p className="mt-2 break-all text-xs leading-6 text-slate-100">{currentPath}</p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-black/10 p-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">位置配置文件</p>
            <p className="mt-2 break-all text-xs leading-6 text-slate-300">{configPath}</p>
          </div>

          <div className="rounded-2xl border border-cyan-300/15 bg-cyan-300/8 p-3 text-xs leading-6 text-cyan-50">
            {usesDefaultLocation
              ? '当前使用默认位置。重装后会优先从这个默认文件恢复数据。'
              : '当前使用自定义位置。这个位置会被记录到配置文件中，重装后仍可继续读取。'}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button className="pill-button" onClick={onClose} type="button">
            关闭
          </button>
          <button className="pill-button pill-button-primary" disabled={loading} onClick={onChangeLocation} type="button">
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <FolderOpen className="h-4 w-4" />}
            {loading ? '处理中' : '更换数据位置'}
          </button>
        </div>
      </div>
    </div>
  )
}
