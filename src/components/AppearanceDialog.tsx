import { Check, ChevronLeft, ChevronRight, ImagePlus, Palette, Trash2, Upload, X } from 'lucide-react'
import { useRef } from 'react'
import {
  colorPresets,
  type AppAppearance,
  type UploadedBackgroundImage,
} from '@/lib/appAppearance'
import { cn } from '@/lib/utils'

interface AppearanceDialogProps {
  open: boolean
  appearance: AppAppearance
  onClose: () => void
  onSelectColor: (color: string) => void
  uploadedImages: UploadedBackgroundImage[]
  onSelectUploadedImage: (image: UploadedBackgroundImage) => void
  onDeleteUploadedImage: (image: UploadedBackgroundImage) => void
  onUploadImage: (file: File) => void
  onReset: () => void
}

export default function AppearanceDialog({
  open,
  appearance,
  onClose,
  onSelectColor,
  uploadedImages,
  onSelectUploadedImage,
  onDeleteUploadedImage,
  onUploadImage,
  onReset,
}: AppearanceDialogProps) {
  const uploadedStripRef = useRef<HTMLDivElement | null>(null)

  if (!open) {
    return null
  }

  function scrollUploadedImages(direction: 'left' | 'right') {
    uploadedStripRef.current?.scrollBy({
      left: direction === 'left' ? -220 : 220,
      behavior: 'smooth',
    })
  }

  const appearanceModeSummary =
    appearance.mode === 'color'
      ? { label: '纯色模式', detail: appearance.color, icon: Palette }
      : { label: '图片模式', detail: '已上传图片背景', icon: ImagePlus }
  const AppearanceModeIcon = appearanceModeSummary.icon

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/62 backdrop-blur-sm">
      <button aria-label="关闭外观设置" className="flex-1 cursor-default" onClick={onClose} type="button" />
      <aside className="drawer-panel relative z-10 flex h-full w-full max-w-[min(560px,100vw)] flex-col overflow-hidden px-4 py-4 md:px-5 md:py-5">
        <div className="sticky top-0 z-10 -mx-4 -mt-4 shrink-0 border-b border-white/8 bg-[rgba(7,13,24,0.9)] px-4 py-4 backdrop-blur-2xl md:-mx-5 md:-mt-5 md:px-5 md:py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-slate-500">SETTINGS</p>
              <h2 className="mt-1 text-sm font-medium tracking-[0.01em] text-white">背景外观</h2>
              <p className="mt-1 text-[11px] leading-5 text-slate-400">调整背景氛围，不改变正文面板的可读性。</p>
            </div>
            <button className="icon-button" onClick={onClose} type="button">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/6 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-slate-300">
              当前模式
            </span>
            <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-[11px] text-cyan-50 shadow-[0_8px_24px_rgba(56,189,248,0.12)]">
              <AppearanceModeIcon className="h-3.5 w-3.5 shrink-0 text-cyan-200" />
              <span className="font-medium">{appearanceModeSummary.label}</span>
              <span className="truncate text-cyan-100/75">{appearanceModeSummary.detail}</span>
            </span>
          </div>
        </div>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
          <section className="rounded-[20px] border border-white/8 bg-black/10 p-3.5">
            <SectionHeader
              description="现在纯色会直接参与主背景渲染，切换后整体氛围会更明显。"
              icon={Palette}
              kicker="APPEARANCE"
              title="纯色背景"
            />
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {colorPresets.map((preset) => {
                const active = appearance.mode === 'color' && appearance.color === preset.value

                return (
                  <button
                    className={cn(
                      'rounded-[18px] border border-white/10 bg-black/10 p-3 text-left transition hover:border-white/20 hover:bg-white/5',
                      active && 'border-cyan-300/40 bg-cyan-300/10',
                    )}
                    key={preset.id}
                    onClick={() => onSelectColor(preset.value)}
                    type="button"
                  >
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-10 rounded-2xl border border-white/10" style={{ backgroundColor: preset.value }} />
                      <div>
                        <p className="text-sm text-slate-100">{preset.label}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{preset.value}</p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="mt-4 rounded-[20px] border border-white/8 bg-black/10 p-3.5">
            <SectionHeader
              description="不再内置软件预设图片，只保留你自己上传并长期复用的背景。"
              icon={ImagePlus}
              kicker="LIBRARY"
              title="背景图片"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-white/8 bg-black/15 p-3">
              <div>
                <p className="text-sm text-slate-100">自定义图片</p>
                <p className="mt-1 text-[11px] leading-5 text-slate-400">
                  上传后会保存到数据目录，下次还能继续选择。
                </p>
              </div>
              <label className="pill-button cursor-pointer">
                <Upload className="h-4 w-4" />
                上传图片
                <input
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) {
                      onUploadImage(file)
                    }
                    event.currentTarget.value = ''
                  }}
                  type="file"
                />
              </label>
            </div>

            {uploadedImages.length ? (
              <div className="mt-3">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm text-slate-200">
                    <Upload className="h-4 w-4 text-cyan-200" />
                    已上传背景
                  </div>
                  <div className="flex items-center gap-1">
                    <button className="icon-button h-7 w-7" onClick={() => scrollUploadedImages('left')} type="button">
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button className="icon-button h-7 w-7" onClick={() => scrollUploadedImages('right')} type="button">
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div
                  className="flex gap-3 overflow-x-auto pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  ref={uploadedStripRef}
                >
                  {uploadedImages.map((image) => {
                    const active =
                      appearance.mode === 'image' && appearance.imageSource === 'upload' && appearance.imagePath === image.filePath

                    return (
                      <div
                        className={cn(
                          'group relative min-w-[176px] shrink-0 overflow-hidden rounded-[20px] border bg-black/10 text-left transition duration-200',
                          active
                            ? 'border-cyan-300/50 ring-2 ring-cyan-300/25 shadow-[0_12px_36px_rgba(78,217,255,0.18)]'
                            : 'border-white/10 hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_14px_36px_rgba(2,6,23,0.35)]',
                        )}
                        key={image.id}
                      >
                        <div className="pointer-events-none absolute inset-x-3 top-2 z-10 flex items-center justify-between opacity-90">
                          <div className="flex gap-1">
                            {Array.from({ length: 5 }).map((_, index) => (
                              <span className="h-1.5 w-3 rounded-full bg-black/45 ring-1 ring-white/10" key={index} />
                            ))}
                          </div>
                          {active ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300/30 bg-cyan-300/14 px-2 py-0.5 text-[10px] text-cyan-50">
                              <Check className="h-3 w-3" />
                              当前
                            </span>
                          ) : null}
                        </div>
                        <button
                          className="absolute right-2 top-2 z-20 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-slate-950/70 text-slate-200 opacity-0 transition hover:border-rose-300/40 hover:bg-rose-500/15 hover:text-rose-50 group-hover:opacity-100"
                          onClick={() => onDeleteUploadedImage(image)}
                          title="删除这张背景"
                          type="button"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <button className="block w-full text-left" onClick={() => onSelectUploadedImage(image)} type="button">
                          <div
                            className={cn(
                              'h-32 w-full bg-cover bg-center transition duration-300 group-hover:scale-[1.06]',
                              active && 'scale-[1.03]',
                            )}
                            style={{
                              backgroundImage: `linear-gradient(180deg, rgba(8, 15, 30, 0.16), rgba(8, 15, 30, 0.46)), url("${image.imageUrl}")`,
                            }}
                          />
                          <div className="border-t border-white/6 bg-black/18 p-3">
                            <p className="truncate text-sm text-slate-100">{image.label}</p>
                            <p className="mt-1 text-[11px] leading-5 text-slate-400">{active ? '当前正在使用这张背景' : '点击切换到这张背景'}</p>
                          </div>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </section>

        </div>

        <div className="mt-4 flex shrink-0 flex-wrap justify-end gap-2 border-t border-white/8 pt-4">
          <button className="pill-button" onClick={onReset} type="button">
            恢复默认
          </button>
          <button className="pill-button pill-button-primary" onClick={onClose} type="button">
            完成
          </button>
        </div>
      </aside>
    </div>
  )
}

function SectionHeader({
  kicker,
  title,
  description,
  icon: Icon,
}: {
  kicker: string
  title: string
  description: string
  icon: typeof Palette
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-[9px] font-medium uppercase tracking-[0.24em] text-slate-500">{kicker}</span>
        <span className="h-px flex-1 bg-white/8" />
      </div>
      <div className="mt-2 flex items-center gap-2 text-sm text-slate-200">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-cyan-300/18 bg-cyan-300/8 text-cyan-200">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span>{title}</span>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-slate-400">{description}</p>
    </div>
  )
}
