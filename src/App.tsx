import { useEffect, useMemo, useRef, useState } from 'react'
import { Database, Palette } from 'lucide-react'
import { BrowserRouter, NavLink, Outlet, Route, Routes } from 'react-router-dom'
import AppearanceDialog from '@/components/AppearanceDialog'
import DataLocationDialog from '@/components/DataLocationDialog'
import {
  createDefaultAppearanceStorageSnapshot,
  createUploadBackgroundDataUrl,
  defaultAppearance,
  getUploadedImageUrl,
  loadAppAppearance,
  parseAppearanceStorageSnapshot,
  saveAppAppearance,
  serializeAppearanceStorageSnapshot,
  type AppAppearance,
  type UploadedBackgroundImage,
} from '@/lib/appAppearance'
import {
  deleteDesktopUploadedBackground,
  initializeDesktopAppearanceStorage,
  initializeDesktopDataStorage,
  isTauriRuntime,
  parsePersistedTaskState,
  saveDesktopUploadedBackground,
  selectDesktopDataFile,
  serializePersistedTaskState,
  writeDesktopAppearanceStorage,
  updateDesktopDataLocation,
  writeDesktopDataStorage,
  type DataStorageInfo,
} from '@/lib/desktopDataStorage'
import ArchivePage from '@/pages/Archive'
import Home from '@/pages/Home'
import StatsPage from '@/pages/Stats'
import { getPersistedTaskState, useTaskStore } from '@/store/useTaskStore'

const isDesktopApp = isTauriRuntime()

function AppFrame() {
  const [showDataLocationDialog, setShowDataLocationDialog] = useState(false)
  const [showAppearanceDialog, setShowAppearanceDialog] = useState(false)
  const [dataStorageInfo, setDataStorageInfo] = useState<DataStorageInfo | null>(null)
  const [updatingDataLocation, setUpdatingDataLocation] = useState(false)
  const [appearance, setAppearance] = useState<AppAppearance>(() => loadAppAppearance())
  const [uploadedImages, setUploadedImages] = useState<UploadedBackgroundImage[]>([])
  const hydratePersistedState = useTaskStore((state) => state.hydratePersistedState)
  const dataFilePathRef = useRef<string | null>(null)
  const writeTimerRef = useRef<number | null>(null)

  const appBackgroundStyle = useMemo(() => {
    const hasImage = appearance.mode === 'image' && Boolean(appearance.imageUrl)
    const primaryGlow = hexToRgba(appearance.color, hasImage ? 0.12 : 0.42)
    const secondaryGlow = hexToRgba(shiftHex(appearance.color, 22), hasImage ? 0.08 : 0.26)
    const colorWashTop = hexToRgba(appearance.color, hasImage ? 0.14 : 0.54)
    const colorWashBottom = hexToRgba(shiftHex(appearance.color, -12), hasImage ? 0.08 : 0.34)

    return {
      backgroundColor: appearance.color,
      backgroundImage: hasImage
        ? [
            `radial-gradient(circle at 18% 14%, ${primaryGlow}, transparent 28%)`,
            'linear-gradient(180deg, rgba(4, 8, 15, 0.48), rgba(9, 17, 30, 0.78))',
            `url("${appearance.imageUrl}")`,
          ].join(', ')
        : [
            `radial-gradient(circle at 14% 14%, ${primaryGlow}, transparent 34%)`,
            `radial-gradient(circle at 84% 12%, ${secondaryGlow}, transparent 28%)`,
            `linear-gradient(180deg, ${colorWashTop}, ${colorWashBottom})`,
            'linear-gradient(180deg, rgba(4, 8, 15, 0.56), rgba(9, 17, 30, 0.72))',
          ].join(', '),
      backgroundPosition: hasImage ? 'center' : undefined,
      backgroundRepeat: hasImage ? 'no-repeat' : undefined,
      backgroundSize: hasImage ? 'cover' : undefined,
      ['--ambient-primary' as const]: primaryGlow,
      ['--ambient-secondary' as const]: secondaryGlow,
    }
  }, [appearance])

  useEffect(() => {
    saveAppAppearance(appearance)
  }, [appearance])

  useEffect(() => {
    if (!isDesktopApp || !dataStorageInfo) {
      return
    }

    const payload = serializeAppearanceStorageSnapshot({
      appearance,
      uploadedImages,
    })
    void writeDesktopAppearanceStorage(payload)
  }, [appearance, uploadedImages, dataStorageInfo])

  useEffect(() => {
    if (!isDesktopApp) {
      return
    }

    let cancelled = false

    async function setupDataStorage() {
      const initialPayload = serializePersistedTaskState(getPersistedTaskState(useTaskStore.getState()))
      const storage = await initializeDesktopDataStorage(initialPayload)
      const appearanceStorage = await initializeDesktopAppearanceStorage(
        serializeAppearanceStorageSnapshot(createDefaultAppearanceStorageSnapshot()),
      )
      if (cancelled) {
        return
      }

      dataFilePathRef.current = storage.dataFilePath
      setDataStorageInfo({
        dataFilePath: storage.dataFilePath,
        configPath: storage.configPath,
        usesDefaultLocation: storage.usesDefaultLocation,
      })
      hydratePersistedState(parsePersistedTaskState(storage.payload))
      const appearanceSnapshot = parseAppearanceStorageSnapshot(appearanceStorage.payload, { desktop: true })
      setAppearance(appearanceSnapshot.appearance)
      setUploadedImages(appearanceSnapshot.uploadedImages)
    }

    void setupDataStorage()

    const unsubscribe = useTaskStore.subscribe((state) => {
      if (!dataFilePathRef.current) {
        return
      }

      if (writeTimerRef.current) {
        window.clearTimeout(writeTimerRef.current)
      }

      writeTimerRef.current = window.setTimeout(() => {
        const payload = serializePersistedTaskState(getPersistedTaskState(state))
        void writeDesktopDataStorage(dataFilePathRef.current!, payload)
      }, 250)
    })

    return () => {
      cancelled = true
      unsubscribe()
      if (writeTimerRef.current) {
        window.clearTimeout(writeTimerRef.current)
      }
    }
  }, [hydratePersistedState])

  async function handleChangeDataLocation() {
    if (!dataStorageInfo) {
      return
    }

    setUpdatingDataLocation(true)
    try {
      const selectedPath = await selectDesktopDataFile(dataStorageInfo.dataFilePath)
      if (!selectedPath) {
        return
      }

      const payload = serializePersistedTaskState(getPersistedTaskState(useTaskStore.getState()))
      const nextInfo = await updateDesktopDataLocation(selectedPath, payload)
      const nextAppearanceStorage = await initializeDesktopAppearanceStorage(
        serializeAppearanceStorageSnapshot({
          appearance,
          uploadedImages,
        }),
      )
      dataFilePathRef.current = nextInfo.dataFilePath
      setDataStorageInfo(nextInfo)
      const appearanceSnapshot = parseAppearanceStorageSnapshot(nextAppearanceStorage.payload, { desktop: true })
      setAppearance(appearanceSnapshot.appearance)
      setUploadedImages(appearanceSnapshot.uploadedImages)
    } finally {
      setUpdatingDataLocation(false)
    }
  }

  function handleSelectColor(color: string) {
    setAppearance({
      mode: 'color',
      color,
      imageUrl: '',
      imagePath: '',
      imageSource: 'upload',
      presetImageId: null,
    })
  }

  function handleSelectUploadedImage(image: UploadedBackgroundImage) {
    setAppearance((current) => ({
      ...current,
      mode: 'image',
      imageUrl: image.imageUrl,
      imagePath: image.filePath,
      imageSource: 'upload',
      presetImageId: null,
    }))
  }

  async function handleUploadImage(file: File) {
    const imageUrl = await createUploadBackgroundDataUrl(file)
    if (isDesktopApp && dataStorageInfo) {
      const savedImage = await saveDesktopUploadedBackground(imageUrl)
      const nextImage: UploadedBackgroundImage = {
        ...savedImage,
        imageUrl: getUploadedImageUrl(savedImage.filePath, { desktop: true }),
      }

      setUploadedImages((current) => {
        const deduped = current.filter((item) => item.filePath !== nextImage.filePath)
        return [nextImage, ...deduped]
      })
      handleSelectUploadedImage(nextImage)
      return
    }

    setAppearance((current) => ({
      ...current,
      mode: 'image',
      imageUrl,
      imagePath: '',
      imageSource: 'upload',
      presetImageId: null,
    }))
  }

  async function handleDeleteUploadedImage(image: UploadedBackgroundImage) {
    if (isDesktopApp && dataStorageInfo && image.filePath) {
      await deleteDesktopUploadedBackground(image.filePath)
    }

    setUploadedImages((current) => current.filter((item) => item.filePath !== image.filePath))
    setAppearance((current) => {
      const isCurrentImage =
        current.mode === 'image' && current.imageSource === 'upload' && current.imagePath === image.filePath

      if (!isCurrentImage) {
        return current
      }

      return {
        mode: 'color',
        color: current.color || defaultAppearance.color,
        imageUrl: '',
        imagePath: '',
        imageSource: 'upload',
        presetImageId: null,
      }
    })
  }

  return (
    <div className="h-screen overflow-hidden bg-[var(--app-bg)] text-[var(--text-main)]" style={appBackgroundStyle}>
      <div className="ambient-grid" />
      <div className="mx-auto flex h-screen max-w-[1120px] flex-col px-2.5 pb-2.5 pt-2.5 md:px-3">
        <header className="panel z-20 mb-2.5 flex shrink-0 items-center justify-between gap-2 px-2.5 py-2.5 md:px-3">
          <div className="min-w-0 rounded-2xl border border-white/10 bg-black/10 px-2.5 py-2">
            <p className="eyebrow">Parallel Focus Capsule</p>
            <div className="mt-1 flex items-center gap-2.5">
              <h1 className="font-display text-lg leading-none text-white">并行任务舱</h1>
              <p className="truncate text-[11px] text-slate-400">并行中的事，与此刻最该做的一步</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <nav className="flex flex-wrap gap-1 rounded-full border border-white/10 bg-white/5 p-1">
              <NavItem label="主看板" to="/" />
              <NavItem label="归档区" to="/archive" />
              <NavItem label="统计" to="/stats" />
            </nav>
            <button className="pill-button" onClick={() => setShowAppearanceDialog(true)} type="button" title="设置背景外观">
              <Palette className="h-4 w-4" />
              背景外观
            </button>
            {isDesktopApp && dataStorageInfo ? (
              <button className="pill-button" onClick={() => setShowDataLocationDialog(true)} type="button" title="设置数据位置">
                <Database className="h-4 w-4" />
                数据位置
              </button>
            ) : null}
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
      <AppearanceDialog
        appearance={appearance}
        onClose={() => setShowAppearanceDialog(false)}
        onReset={() => setAppearance(defaultAppearance)}
        onDeleteUploadedImage={(image) => {
          void handleDeleteUploadedImage(image)
        }}
        onSelectColor={handleSelectColor}
        onSelectUploadedImage={handleSelectUploadedImage}
        onUploadImage={(file) => {
          void handleUploadImage(file)
        }}
        open={showAppearanceDialog}
        uploadedImages={uploadedImages}
      />
      {dataStorageInfo ? (
        <DataLocationDialog
          configPath={dataStorageInfo.configPath}
          currentPath={dataStorageInfo.dataFilePath}
          loading={updatingDataLocation}
          onChangeLocation={() => {
            void handleChangeDataLocation()
          }}
          onClose={() => setShowDataLocationDialog(false)}
          open={showDataLocationDialog}
          usesDefaultLocation={dataStorageInfo.usesDefaultLocation}
        />
      ) : null}
    </div>
  )
}

function NavItem({ label, to }: { label: string; to: string }) {
  return (
    <NavLink
      className={({ isActive }) =>
        isActive ? 'pill-button pill-button-primary' : 'pill-button border-transparent bg-transparent text-slate-300'
      }
      to={to}
    >
      {label}
    </NavLink>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppFrame />}>
          <Route element={<Home />} path="/" />
          <Route element={<ArchivePage />} path="/archive" />
          <Route element={<StatsPage />} path="/stats" />
          <Route element={<Home />} path="*" />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace('#', '')
  const safeAlpha = Math.max(0, Math.min(1, alpha))
  const value =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized

  if (!/^[\da-fA-F]{6}$/.test(value)) {
    return `rgba(99, 243, 255, ${safeAlpha})`
  }

  const red = Number.parseInt(value.slice(0, 2), 16)
  const green = Number.parseInt(value.slice(2, 4), 16)
  const blue = Number.parseInt(value.slice(4, 6), 16)

  return `rgba(${red}, ${green}, ${blue}, ${safeAlpha})`
}

function shiftHex(hex: string, amount: number) {
  const normalized = hex.replace('#', '')
  const value =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized

  if (!/^[\da-fA-F]{6}$/.test(value)) {
    return hex
  }

  const channels = [0, 2, 4].map((offset) =>
    clampChannel(Number.parseInt(value.slice(offset, offset + 2), 16) + amount)
      .toString(16)
      .padStart(2, '0'),
  )

  return `#${channels.join('')}`
}

function clampChannel(value: number) {
  return Math.max(0, Math.min(255, value))
}
