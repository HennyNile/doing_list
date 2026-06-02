import { describe, expect, it } from 'vitest'
import { defaultAppearance, normalizeAppearance } from '@/lib/appAppearance'

describe('appAppearance', () => {
  it('fills missing fields with defaults', () => {
    expect(normalizeAppearance({ color: '#123456' })).toEqual({
      ...defaultAppearance,
      color: '#123456',
    })
  })

  it('keeps image mode and upload source when provided', () => {
    expect(
      normalizeAppearance({
        mode: 'image',
        color: '#111111',
        imageUrl: 'data:image/jpeg;base64,abc',
        imageSource: 'upload',
      }),
    ).toEqual({
      mode: 'image',
      color: '#111111',
      imageUrl: 'data:image/jpeg;base64,abc',
      imagePath: '',
      imageSource: 'upload',
      presetImageId: null,
    })
  })
})
