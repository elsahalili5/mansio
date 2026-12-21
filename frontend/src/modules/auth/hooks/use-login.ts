import { authApi } from '../api/auth-api'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from './use-auth'
import { showErrorToast } from '#/lib/error-toast'

export function useLogin() {
  const auth = useAuth()

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      auth.setSession(data)
    },
    onError: (error) => {
      showErrorToast(error)
    },
  })
  return loginMutation
}
