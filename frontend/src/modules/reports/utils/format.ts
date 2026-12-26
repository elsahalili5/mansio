const LOCALE = 'en-GB'

const money = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'EUR',
})
const wholeMoney = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})
const shortMonth = new Intl.DateTimeFormat(LOCALE, {
  month: 'short',
  timeZone: 'UTC',
})
const longMonth = new Intl.DateTimeFormat(LOCALE, {
  month: 'long',
  timeZone: 'UTC',
})

const toMonthDate = (month: number) => new Date(Date.UTC(2000, month - 1, 1))

export const formatMoney = (amount: number) => money.format(amount)
export const formatWholeMoney = (amount: number) => wholeMoney.format(amount)
export const formatPercent = (value: number) => `${value}%`
export const formatShortMonth = (month: number) =>
  shortMonth.format(toMonthDate(month))
export const formatLongMonth = (month: number) =>
  longMonth.format(toMonthDate(month))
