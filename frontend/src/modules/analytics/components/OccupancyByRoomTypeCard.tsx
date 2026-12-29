import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { formatPercent } from '#/modules/reports/utils/format'
import { formatNumber } from '../utils/format'
import type { RoomTypeOccupancy } from '@mansio/shared'

interface OccupancyByRoomTypeCardProps {
  roomTypes: RoomTypeOccupancy[]
}

export function OccupancyByRoomTypeCard({
  roomTypes,
}: OccupancyByRoomTypeCardProps) {
  return (
    <DashboardCard className="p-5">
      <h2 className="font-serif text-base text-mansio-ink">
        Occupancy by Room Type
      </h2>
      <p className="text-xs text-mansio-mocha mb-5">
        Booked nights out of all nights in the year
      </p>

      {roomTypes.length === 0 ? (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          No booked nights this year.
        </p>
      ) : (
        <ul className="space-y-5">
          {roomTypes.map((type) => (
            <li key={type.room_type}>
              <div className="flex justify-between gap-3 text-sm mb-1.5">
                <span className="text-mansio-ink truncate">
                  {type.room_type}
                </span>
                <span className="font-medium text-mansio-ink tabular-nums">
                  {formatPercent(type.occupancy)}
                </span>
              </div>
              <div className="h-2 rounded-r bg-mansio-ink/10">
                <div
                  className="h-2 rounded-r bg-mansio-mocha"
                  style={{ width: `${type.occupancy}%` }}
                />
              </div>
              <p className="text-xs text-mansio-mocha mt-1">
                {type.rooms} rooms, {formatNumber(type.booked_nights)} of{' '}
                {formatNumber(type.available_nights)} nights
              </p>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}
