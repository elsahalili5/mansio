import { DataTable } from '#/modules/admin/components/DataTable'
import type { Column } from '#/modules/admin/components/DataTable'
import { formatMoney } from '#/modules/reports/utils/format'
import { formatNumber } from '../utils/format'
import type { GuestGroup } from '@mansio/shared'

const numberColumn = (
  key: string,
  header: string,
  getValue: (group: GuestGroup) => string,
): Column<GuestGroup> => ({
  key,
  header,
  render: (group) => (
    <span className="text-sm text-mansio-mocha tabular-nums">
      {getValue(group)}
    </span>
  ),
})

const columns: Column<GuestGroup>[] = [
  {
    key: 'traits',
    header: 'Group',
    render: (group) => (
      <span className="text-sm font-medium text-mansio-ink">
        {group.traits}
      </span>
    ),
  },
  numberColumn('guests', 'Guests', (g) => formatNumber(g.guests)),
  numberColumn('stays', 'Stays', (g) => g.stays.toFixed(1)),
  numberColumn('spend', 'Per Night', (g) => formatMoney(g.spend_per_night)),
  numberColumn('nights', 'Nights', (g) => g.nights.toFixed(1)),
  numberColumn(
    'lead',
    'Booked Ahead',
    (g) => `${Math.round(g.lead_days)} days`,
  ),
  numberColumn('party', 'Party Size', (g) => g.party_size.toFixed(1)),
  numberColumn('services', 'Services', (g) => g.services_per_stay.toFixed(1)),
]

interface GuestGroupsTableProps {
  groups: GuestGroup[]
}

export function GuestGroupsTable({ groups }: GuestGroupsTableProps) {
  return (
    <DataTable
      title="Guest Groups"
      columns={columns}
      rows={groups}
      getRowKey={(group) => String(group.rank)}
    />
  )
}
