import type { HotelEvent } from '@mansio/shared'

const LOCALE = 'en-GB'

const money = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'EUR',
})
const day = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export const describeEvent = (event: HotelEvent) => {
  switch (event.type) {
    case 'reservation.created':
      return {
        title: 'New reservation',
        detail: `Room ${event.data.room_number}, ${day.formatRange(
          new Date(event.data.check_in_date),
          new Date(event.data.check_out_date),
        )}`,
      }
    case 'reservation.cancelled':
      return {
        title: 'Reservation cancelled',
        detail: `Room ${event.data.room_number}, reservation #${event.data.reservation_id}`,
      }
    case 'reservation.checked_in':
      return {
        title: 'Guest checked in',
        detail: `Room ${event.data.room_number}, reservation #${event.data.reservation_id}`,
      }
    case 'reservation.checked_out':
      return {
        title: 'Guest checked out',
        detail: `Room ${event.data.room_number}, reservation #${event.data.reservation_id}`,
      }
    case 'reservation.no_show':
      return {
        title: 'Guest did not arrive',
        detail: `Room ${event.data.room_number}, reservation #${event.data.reservation_id}`,
      }
    case 'payment.completed':
      return {
        title: 'Payment received',
        detail: `${money.format(event.data.amount)} by ${event.data.method.toLowerCase()}, reservation #${event.data.reservation_id}`,
      }
    case 'payment.refunded':
      return {
        title: 'Payment refunded',
        detail: `${money.format(event.data.amount)}, reservation #${event.data.reservation_id}`,
      }
    case 'room.status_changed':
      return {
        title: `Room ${event.data.room_number} is ${event.data.status.toLowerCase()}`,
        detail: 'Room status changed',
      }
    default: {
      const unknownEvent: never = event
      return unknownEvent
    }
  }
}
