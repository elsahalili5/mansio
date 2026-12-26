import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  createMaintenanceRequestSchema,
  MaintenancePriority
  
} from '@mansio/shared'
import type {CreateMaintenanceRequestInput} from '@mansio/shared';

export function useMaintenanceForm() {
  return useForm<CreateMaintenanceRequestInput>({
    defaultValues: { priority: MaintenancePriority.MEDIUM },
    resolver: zodResolver(createMaintenanceRequestSchema),
  })
}
