import { describe, expect, it } from 'vitest'
import type { KlipyGif } from '@/klipy/schemas'
import { mapKlipyGif } from './map-result'

const gif: KlipyGif = {
  id: 42,
  slug: 'hello-42',
  title: 'Hello',
  file: {
    hd: {
      mp4: {
        url: 'https://static.klipy.com/hello-hd.mp4',
        width: 498,
        height: 280,
        size: 300
      }
    },
    sm: {
      jpg: {
        url: 'https://static.klipy.com/hello-small.jpg',
        width: 320,
        height: 180,
        size: 5
      }
    }
  }
}

describe('KLIPY GIF mapping', () => {
  it('uses the HD MP4 with a static JPEG thumbnail', () => {
    expect(mapKlipyGif(gif)).toEqual({
      type: 'mpeg4_gif',
      id: '42',
      mpeg4_url: 'https://static.klipy.com/hello-hd.mp4',
      mpeg4_width: 498,
      mpeg4_height: 280,
      thumbnail_url: 'https://static.klipy.com/hello-small.jpg',
      thumbnail_mime_type: 'image/jpeg',
      title: 'Hello'
    })
  })
})
