import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { userLoginSchema, type LoginUserInput } from '@mansio/shared/auth'

export function useLoginForm() {
  const loginForm = useForm<LoginUserInput>({
    defaultValues: {
      email: '',
      password: '',
    },
    resolver: zodResolver(userLoginSchema),
  })

  return loginForm
}
