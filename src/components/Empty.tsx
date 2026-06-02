import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyProps {
  title: string
  description: string
  icon?: ReactNode
  actionLabel?: string
  onAction?: () => void
  className?: string
}

export default function Empty({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  className,
}: EmptyProps) {
  return (
    <div className={cn('panel flex h-full flex-col items-start gap-4 p-6', className)}>
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-cyan-200">
        {icon ?? <Sparkles className="h-5 w-5" />}
      </div>
      <div className="space-y-2">
        <h3 className="font-display text-2xl text-white">{title}</h3>
        <p className="max-w-lg text-sm leading-6 text-slate-300">{description}</p>
      </div>
      {actionLabel && onAction ? (
        <button className="pill-button" onClick={onAction} type="button">
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}
