const TICK_STEPS = 4
const NICE_STEPS = [1, 2, 5, 10]

export const getAxisTicks = (maxValue: number) => {
  const rawStep = Math.max(maxValue / TICK_STEPS, 1)
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const step =
    (NICE_STEPS.find((nice) => nice * magnitude >= rawStep) ?? 10) * magnitude

  return Array.from({ length: TICK_STEPS + 1 }, (_, index) => index * step)
}
