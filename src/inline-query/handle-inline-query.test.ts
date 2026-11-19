import { assert, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { Klipy } from '@/klipy/service'
import type { KlipySearchRequest, KlipyShape } from '@/klipy/service'
import type { KlipyGif } from '@/klipy/schemas'
import { Telegram } from '@/telegram/service'
import type { TelegramShape } from '@/telegram/service'
import type { TelegramInlineAnswer } from '@/telegram/schemas'
import { handleInlineQuery } from './handle-inline-query'

const makeGif = (id: number): KlipyGif => ({
  id,
  slug: `gif-${id}`,
  title: `GIF ${id}`,
  file: {
    hd: {
      mp4: { url: `https://cdn.example/${id}-hd.mp4`, width: 498, height: 280, size: 300 }
    },
    sm: {
      jpg: { url: `https://cdn.example/${id}-sm.jpg`, width: 320, height: 180, size: 5 }
    }
  }
})

it.effect('searches a trimmed query and answers with pagination', () => {
  let searched: KlipySearchRequest | undefined
  let answer: TelegramInlineAnswer | undefined

  const klipy: KlipyShape = {
    search: request => {
      searched = request
      return Effect.succeed({
        result: true,
        data: { data: [makeGif(1)], current_page: 2, per_page: 50, has_next: true }
      })
    },
    trending: () => Effect.die(new Error('Unexpected trending request'))
  }
  const telegram: TelegramShape = {
    authenticateWebhook: () => true,
    sendStartMessage: () => Effect.die(new Error('Unexpected start message')),
    answerInlineQuery: value => {
      answer = value
      return Effect.void
    }
  }
  const TestLayer = Layer.merge(Layer.succeed(Klipy, klipy), Layer.succeed(Telegram, telegram))

  return Effect.gen(function* () {
    yield* handleInlineQuery({
      id: 'inline-1',
      from: { id: 123 },
      query: '  cats  ',
      offset: '2'
    })

    assert.deepStrictEqual(searched, { customerId: '123', page: 2, query: 'cats' })
    assert.deepStrictEqual(answer, {
      inline_query_id: 'inline-1',
      results: [
        {
          type: 'mpeg4_gif',
          id: '1',
          mpeg4_url: 'https://cdn.example/1-hd.mp4',
          mpeg4_width: 498,
          mpeg4_height: 280,
          thumbnail_url: 'https://cdn.example/1-sm.jpg',
          thumbnail_mime_type: 'image/jpeg',
          title: 'GIF 1'
        }
      ],
      cache_time: 300,
      is_personal: true,
      next_offset: '3'
    })
  }).pipe(Effect.provide(TestLayer))
})

it.effect('loads trending GIFs for an empty query and stops on the final page', () => {
  let answer: TelegramInlineAnswer | undefined
  const klipy: KlipyShape = {
    search: () => Effect.die(new Error('Unexpected search')),
    trending: request => {
      assert.deepStrictEqual(request, { customerId: '456', page: 1 })
      return Effect.succeed({
        result: true,
        data: { data: [], current_page: 1, per_page: 50, has_next: false }
      })
    }
  }
  const telegram: TelegramShape = {
    authenticateWebhook: () => true,
    sendStartMessage: () => Effect.die(new Error('Unexpected start message')),
    answerInlineQuery: value => {
      answer = value
      return Effect.void
    }
  }
  const TestLayer = Layer.merge(Layer.succeed(Klipy, klipy), Layer.succeed(Telegram, telegram))

  return Effect.gen(function* () {
    yield* handleInlineQuery({
      id: 'inline-2',
      from: { id: 456 },
      query: '   ',
      offset: ''
    })

    assert.deepStrictEqual(answer, {
      inline_query_id: 'inline-2',
      results: [],
      cache_time: 300,
      is_personal: true,
      next_offset: ''
    })
  }).pipe(Effect.provide(TestLayer))
})
