import { describe, expect, it } from 'vitest'
import { Schema } from 'effect'
import { KlipyResponse } from './schemas'

describe('KLIPY response schema', () => {
  it('decodes the MP4 and JPEG renditions used by inline results', () => {
    const response = Schema.decodeUnknownSync(KlipyResponse)({
      result: true,
      data: {
        data: [
          {
            id: 42,
            slug: 'hello-42',
            title: 'Hello',
            file: {
              hd: {
                mp4: { url: 'https://cdn.example/42-hd.mp4', width: 498, height: 280, size: 300 }
              },
              sm: {
                jpg: { url: 'https://cdn.example/42-sm.jpg', width: 320, height: 180, size: 5 }
              }
            }
          }
        ],
        current_page: 1,
        per_page: 50,
        has_next: false
      }
    })

    expect(response.data.data[0].file.hd.mp4.url).toBe('https://cdn.example/42-hd.mp4')
    expect(response.data.data[0].file.sm.jpg.url).toBe('https://cdn.example/42-sm.jpg')
  })
})
