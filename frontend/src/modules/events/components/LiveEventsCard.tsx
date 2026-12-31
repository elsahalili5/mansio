import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { useLiveEvents } from '../hooks/use-live-events'
import { describeEvent } from '../utils/describe-event'
import type { EventFeed } from '@mansio/shared'

const SHOWN_EVENTS = 8

const STATUSES: Record<
  EventFeed['status'],
  { label: string; dot: string; empty: string }
> = {
  live: {
    label: 'Live',
    dot: 'bg-green-600',
    empty: 'Nothing happened yet. New bookings and payments show up here.',
  },
  connecting: {
    label: 'Connecting',
    dot: 'bg-amber-500',
    empty: 'Connecting to live events...',
  },
  off: {
    label: 'Off',
    dot: 'bg-mansio-ink/30',
    empty: 'Live events are off. Start Kafka and set KAFKA_BROKERS.',
  },
}

const time = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function LiveEventsCard() {
  const { status, events } = useLiveEvents()
  const { label, dot, empty } = STATUSES[status]

  return (
    <DashboardCard>
      <div className="flex items-center justify-between px-6 py-4 border-b border-mansio-ink/10">
        <h2 className="font-serif text-base text-mansio-ink">Live Events</h2>
        <span
          role="status"
          className="flex items-center gap-2 text-xs text-mansio-mocha"
        >
          <span className={`size-2 rounded-full ${dot}`} />
          {label}
        </span>
      </div>

      {events.length === 0 ? (
        <p className="text-sm text-center px-6 py-10 text-mansio-mocha">
          {empty}
        </p>
      ) : (
        <ul className="divide-y divide-mansio-ink/10">
          {events.slice(0, SHOWN_EVENTS).map((event) => {
            const { title, detail } = describeEvent(event)
            return (
              <li
                key={event.id}
                className="flex items-center justify-between gap-4 px-6 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm text-mansio-ink">{title}</p>
                  <p className="text-xs text-mansio-mocha">{detail}</p>
                </div>
                <time
                  dateTime={event.occurred_at}
                  className="text-xs text-mansio-mocha whitespace-nowrap tabular-nums"
                >
                  {time.format(new Date(event.occurred_at))}
                </time>
              </li>
            )
          })}
        </ul>
      )}
    </DashboardCard>
  )
}
