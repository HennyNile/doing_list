import { invoke } from '@tauri-apps/api/core'
import {
  createDefaultPersistedState,
  normalizePersistedTaskState,
  type PersistedTaskState,
} from '@/store/useTaskStore'

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown
  }
}

export interface DataStorageInfo {
  dataFilePath: string
  configPath: string
  usesDefaultLocation: boolean
}

export interface AppearanceStorageInfo {
  appearanceFilePath: string
  payload: string
}

export interface UploadedBackgroundFile {
  id: string
  label: string
  filePath: string
  createdAt: string
}

interface InitializeDataStorageResponse extends DataStorageInfo {
  payload: string
}

export function isTauriRuntime() {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__)
}

export async function initializeDesktopDataStorage(initialPayload: string) {
  const response = await invokeDesktop<InitializeDataStorageResponse>('initialize_data_storage', { initialPayload })
  return {
    ...response,
    payload: response.payload || initialPayload,
  } satisfies InitializeDataStorageResponse
}

export async function selectDesktopDataFile(currentPath?: string | null) {
  return invokeDesktop<string | null>('select_data_file', {
    currentPath: currentPath ?? null,
  })
}

export async function updateDesktopDataLocation(path: string, payload: string) {
  return invokeDesktop<DataStorageInfo>('update_data_storage_location', {
    path,
    payload,
  })
}

export async function writeDesktopDataStorage(path: string, payload: string) {
  return invokeDesktop<void>('write_data_storage', {
    path,
    payload,
  })
}

export async function initializeDesktopAppearanceStorage(initialPayload: string) {
  const response = await invokeDesktop<AppearanceStorageInfo>('initialize_appearance_storage', {
    initialPayload,
  })

  return {
    ...response,
    payload: response.payload || initialPayload,
  } satisfies AppearanceStorageInfo
}

export async function writeDesktopAppearanceStorage(payload: string) {
  return invokeDesktop<void>('write_appearance_storage', {
    payload,
  })
}

export async function saveDesktopUploadedBackground(dataUrl: string) {
  return invokeDesktop<UploadedBackgroundFile>('save_uploaded_background', {
    dataUrl,
  })
}

export async function deleteDesktopUploadedBackground(filePath: string) {
  return invokeDesktop<void>('delete_uploaded_background', {
    filePath,
  })
}

export function serializePersistedTaskState(snapshot: PersistedTaskState) {
  return JSON.stringify(snapshot, null, 2)
}

export function parsePersistedTaskState(raw: string): PersistedTaskState {
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedTaskState>
    if (!Array.isArray(parsed.tasks)) {
      return createDefaultPersistedState()
    }

    return normalizePersistedTaskState({
      tasks: parsed.tasks,
      filterStatus: isTaskFilter(parsed.filterStatus) ? parsed.filterStatus : 'all',
      sortBy: isSortOption(parsed.sortBy) ? parsed.sortBy : 'manual',
    })
  } catch {
    return createDefaultPersistedState()
  }
}

function isTaskFilter(value: unknown): value is PersistedTaskState['filterStatus'] {
  return value === 'all' || value === 'active' || value === 'blocked' || value === 'paused' || value === 'done'
}

function isSortOption(value: unknown): value is PersistedTaskState['sortBy'] {
  return value === 'manual' || value === 'focus' || value === 'updatedAt' || value === 'priority'
}

function invokeDesktop<T>(command: string, payload?: Record<string, unknown>) {
  return invoke<T>(command, payload)
}
