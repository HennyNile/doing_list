import { describe, expect, it } from 'vitest'
import { parsePersistedTaskState } from '@/lib/desktopDataStorage'

describe('desktopDataStorage', () => {
  it('parses a valid persisted snapshot', () => {
    const parsed = parsePersistedTaskState(
      JSON.stringify({
        tasks: [],
        filterStatus: 'blocked',
        sortBy: 'priority',
      }),
    )

    expect(parsed.tasks).toEqual([])
    expect(parsed.filterStatus).toBe('blocked')
    expect(parsed.sortBy).toBe('priority')
  })

  it('falls back to defaults for invalid json', () => {
    const parsed = parsePersistedTaskState('{invalid json')

    expect(parsed.tasks.length).toBeGreaterThan(0)
    expect(parsed.filterStatus).toBe('all')
    expect(parsed.sortBy).toBe('manual')
  })

  it('falls back to defaults when tasks field is missing', () => {
    const parsed = parsePersistedTaskState(
      JSON.stringify({
        filterStatus: 'done',
        sortBy: 'focus',
      }),
    )

    expect(parsed.tasks.length).toBeGreaterThan(0)
    expect(parsed.filterStatus).toBe('all')
  })
})
