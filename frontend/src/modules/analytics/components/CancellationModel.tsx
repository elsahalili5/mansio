import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { formatPercent } from '#/modules/reports/utils/format'
import { useCancellationModel } from '../hooks/use-cancellation-model'
import { formatDay, formatNumber } from '../utils/format'
import { RiskBadge } from './RiskBadge'

export function CancellationModel() {
  const { data: model, isLoading, isError } = useCancellationModel()

  if (isLoading) {
    return (
      <p className="text-sm text-center py-10 text-mansio-mocha">Loading...</p>
    )
  }
  if (isError || !model) {
    return (
      <p className="text-sm text-center py-10 text-red-500">
        Failed to load the cancellation prediction.
      </p>
    )
  }

  return (
    <section className="flex flex-col gap-5 mt-10">
      <div>
        <h2 className="font-serif text-xl text-mansio-ink">
          Cancellation Prediction
        </h2>
        <p className="text-sm text-mansio-mocha">
          How likely upcoming bookings are to be cancelled, learned from past
          ones
        </p>
      </div>

      {model.status === 'not_ready' ? (
        <DashboardCard className="p-8 text-center text-sm text-mansio-mocha">
          No prediction yet. Run the ETL and Spark jobs. The model also needs
          enough past cancellations to learn from.
        </DashboardCard>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <DashboardCard className="p-5">
            <h3 className="font-serif text-base text-mansio-ink">
              Does It Work?
            </h3>
            <p className="text-xs text-mansio-mocha mb-5">
              Trained on {formatNumber(model.train_bookings)} bookings, then
              tested on {formatNumber(model.test_bookings)} newer ones, arriving
              from {formatDay(model.test_from)}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-mansio-mocha border-b border-mansio-ink/10">
                    <th className="py-2 pr-3 font-medium">Risk</th>
                    <th className="py-2 pr-3 font-medium">Really cancelled</th>
                    <th className="py-2 font-medium text-right">
                      Upcoming now
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {model.levels.map((level) => (
                    <tr
                      key={level.risk}
                      className="border-b border-mansio-ink/10 text-mansio-ink tabular-nums"
                    >
                      <td className="py-3 pr-3">
                        <RiskBadge risk={level.risk} />
                      </td>
                      <td className="py-3 pr-3">
                        {formatPercent(level.cancel_rate)}{' '}
                        <span className="text-xs text-mansio-mocha">
                          {formatNumber(level.cancelled)} of{' '}
                          {formatNumber(level.tested)}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {formatNumber(level.upcoming)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-mansio-mocha mt-4">
              {formatPercent(model.cancel_rate)} of all tested bookings were
              cancelled. AUC {model.auc.toFixed(2)}: 0.5 is guessing, 1 is
              perfect. Use it as a hint, not as a fact.
            </p>
          </DashboardCard>

          <DashboardCard className="p-5">
            <h3 className="font-serif text-base text-mansio-ink">
              What Changes the Risk
            </h3>
            <p className="text-xs text-mansio-mocha mb-5">
              Effect on the odds of a cancellation when everything else stays
              the same. 1.0× means no effect.
            </p>
            <ul className="divide-y divide-mansio-ink/10">
              {model.factors.map(({ factor, odds_ratio }) => (
                <li
                  key={factor}
                  className="flex justify-between gap-3 py-2.5 text-sm text-mansio-ink"
                >
                  {factor}
                  <span className="font-medium tabular-nums">
                    {odds_ratio.toFixed(2)}×
                  </span>
                </li>
              ))}
            </ul>
          </DashboardCard>
        </div>
      )}
    </section>
  )
}
