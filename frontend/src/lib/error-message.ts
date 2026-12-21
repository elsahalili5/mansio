import { AxiosError } from 'axios'
import type { FieldErrors } from 'react-hook-form'

export const getErrorMessage = (error: unknown): string => {
  if (typeof error === 'string') {
    return error
  }
  // per me mar erora te pergjithsem
  if (error instanceof AxiosError) {
    return (
      error.response?.data?.error ??
      error.response?.data?.message ??
      error.message ??
      'Something went wrong.'
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  if (
    error &&
    typeof error === 'object' &&
    'error' in error &&
    typeof error.error === 'string'
  ) {
    return error.error
  }

  return 'Something went wrong.'
}

export const getFieldErrorsFromBackendError = (
  error: unknown,
): Record<string, string> => {
  if (!(error instanceof AxiosError)) {
    return {}
  }

  const fieldErrors = error.response?.data?.details?.fieldErrors ?? {}

  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [
      field,
      (messages as any)[0],
    ]),
  )
}

export const getFieldError = <TFormValues extends Record<string, any>>(params: {
  fieldName: keyof TFormValues
  formErrors: FieldErrors<TFormValues>
  backendError: unknown
}): string | undefined => {
  const { fieldName, formErrors, backendError } = params

  const backendErrors = getFieldErrorsFromBackendError(backendError)

  return (
    formErrors[fieldName]?.message?.toString() ??
    backendErrors[fieldName as string]
  )
}
