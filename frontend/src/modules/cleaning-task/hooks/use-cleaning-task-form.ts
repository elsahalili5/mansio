import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createCleaningTaskSchema, type CreateCleaningTaskInput } from '@mansio/shared'

export function useCleaningTaskForm() {
  return useForm<CreateCleaningTaskInput>({
    resolver: zodResolver(createCleaningTaskSchema),
  })
}