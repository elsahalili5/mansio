const LOCALE = 'en-GB'
const DAYS_TO_SUNDAY = 6

const week = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const dateTime = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'medium',
  timeStyle: 'short',
})
const day = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'medium',
  timeZone: 'UTC',
})
const wholeNumber = new Intl.NumberFormat(LOCALE)

export const formatWeek = (weekStart: string) => {
  const monday = new Date(weekStart)
  const sunday = new Date(monday)
  sunday.setUTCDate(monday.getUTCDate() + DAYS_TO_SUNDAY)
  return week.formatRange(monday, sunday)
}
export const formatDay = (isoDate: string) => day.format(new Date(isoDate))
export const formatDateTime = (isoDate: string) =>
  dateTime.format(new Date(isoDate))
export const formatNumber = (value: number) => wholeNumber.format(value)
