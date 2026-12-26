import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createMealPlanSchema } from '@mansio/shared/meal-plan'
import type { CreateMealPlanInput, MealPlanResponse } from '@mansio/shared'

export function useMealPlanForm(defaultValues?: Partial<MealPlanResponse>) {
  return useForm<CreateMealPlanInput>({
    defaultValues: defaultValues
      ? {
          name: defaultValues.name,
          description: defaultValues.description ?? undefined,
          price_per_night: Number(defaultValues.price_per_night) ?? 0,
          is_active: defaultValues.is_active ?? true,
        }
      : { is_active: true },
    resolver: zodResolver(createMealPlanSchema),
  })
}
