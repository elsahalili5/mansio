import type { MonthMetrics, RoomTypeOccupancy } from '@mansio/shared'

interface YearData {
  months: MonthMetrics[]
  roomTypes: RoomTypeOccupancy[]
}

export const getYearTotals = ({ months, roomTypes }: YearData) => {
  const revenue = months.reduce((sum, month) => sum + month.revenue, 0)
  const hotelArrivals = months.reduce((sum, m) => sum + m.hotel_arrivals, 0)
  const partnerArrivals = months.reduce((sum, m) => sum + m.partner_arrivals, 0)
  const bookedNights = roomTypes.reduce((sum, t) => sum + t.booked_nights, 0)
  const availableNights = roomTypes.reduce(
    (sum, t) => sum + t.available_nights,
    0,
  )

  return {
    revenue,
    hotelArrivals,
    partnerArrivals,
    occupancy:
      availableNights === 0
        ? 0
        : Math.round((bookedNights / availableNights) * 1000) / 10,
  }
}
