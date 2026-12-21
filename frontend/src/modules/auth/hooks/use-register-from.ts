import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { userRegisterSchema, type RegisterUserInput } from '@mansio/shared/auth'

export function useRegisterForm() {
  const registerForm = useForm<RegisterUserInput>({
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      password: '',
    },
    resolver: zodResolver(userRegisterSchema),
  })

  return registerForm
}
