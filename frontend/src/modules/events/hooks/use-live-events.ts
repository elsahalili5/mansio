import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { reservationKeys } from '#/modules/reservation/hooks/use-reservations'
import { roomKeys } from '#/modules/rooms/room/hooks/use-rooms'
import { eventsApi } from '../api/events-api'
import { readFeedStream } from '../utils/read-feed-stream'
import type { EventFeed } from '@mansio/shared'

const RECONNECT_MS = 5_000

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function useLiveEvents() {
  const queryClient = useQueryClient()
  const [feed, setFeed] = useState<EventFeed>({
    status: 'connecting',
    events: [],
  })

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let newestId: string | undefined

    const handleFeed = (next: EventFeed) => {
      setFeed(next)
      const nextId = next.events.at(0)?.id
      // The first feed is history. After that, a new event means the page data is old.
      if (newestId && nextId !== newestId) {
        void queryClient.invalidateQueries({ queryKey: reservationKeys.all })
        void queryClient.invalidateQueries({ queryKey: roomKeys.all })
      }
      newestId = nextId ?? newestId
    }

    const listen = async () => {
      for (;;) {
        try {
          const stream = await eventsApi.openStream(signal)
          await readFeedStream({ stream, onFeed: handleFeed })
        } catch {
          // The server is away or the page closed: show it and try again below.
        }
        if (signal.aborted) return
        setFeed((current) => ({ ...current, status: 'connecting' }))
        await wait(RECONNECT_MS)
      }
    }

    void listen()
    return () => controller.abort()
  }, [queryClient])

  return feed
}
