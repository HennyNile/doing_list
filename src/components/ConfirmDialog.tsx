import { AlertTriangle } from 'lucide-react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = '确认删除',
  cancelLabel = '取消',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm">
      <button aria-label="关闭确认弹窗" className="absolute inset-0 cursor-default" onClick={onCancel} type="button" />
      <div className="panel relative z-10 w-full max-w-md p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border border-rose-300/20 bg-rose-300/10 p-2 text-rose-100">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">删除确认</p>
            <h2 className="mt-1 font-display text-xl text-white">{title}</h2>
            <p className="mt-2 text-xs leading-6 text-slate-300">{description}</p>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button className="pill-button" onClick={onCancel} type="button">
            {cancelLabel}
          </button>
          <button className="pill-button border-rose-300/20 bg-rose-300/10 text-rose-50 hover:border-rose-300/30 hover:bg-rose-300/15" onClick={onConfirm} type="button">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
