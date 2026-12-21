import { useForm } from 'react-hook-form'
import { Link, useNavigate } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { userRegisterSchema, type RegisterUserInput } from '@mansio/shared/auth'
import { useRegister } from '../hooks/use-register'
import { Input } from '#/components/Input'
import { useRegisterForm } from '../hooks/use-register-from'

import { getFieldError } from '#/lib/error-message'

const inputClass =
  'w-full bg-white border border-mansio-linen/60 rounded-sm px-4 py-3 text-sm text-mansio-espresso placeholder-mansio-linen focus:outline-none focus:border-mansio-gold transition-colors'

export function SignupForm() {
  const navigate = useNavigate()
  const registerMutation = useRegister()
  const signupForm = useRegisterForm()

  const handleSubmit = signupForm.handleSubmit(async (values) => {
    try {
      await registerMutation.mutateAsync(values)
      // Pas regjistrimit mund ta dërgosh te dashboad ose login
      navigate({ to: '/login', replace: true })
    } catch (error) {
      console.error('Registration failed', error)
    }
  })

  return (
    <section className="bg-mansio-cream min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white border border-mansio-linen/50 rounded-xl shadow-sm shadow-mansio-linen/40 px-8 py-10">
        <div className="text-center mb-8">
          <h2 className="font-serif font-normal text-mansio-espresso leading-tight mb-4 text-3xl md:text-4xl">
            Create Account
          </h2>
          <div className="h-px w-12 bg-mansio-gold mx-auto mb-4" />
          <p className="text-mansio-mocha text-sm leading-relaxed">
            Join Mansio and manage your reservations with ease.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* First Name */}
            <div>
              <Input
                id="first_name"
                label="First Name"
                type="text"
                placeholder="Jane"
                className={inputClass}
                error={getFieldError<RegisterUserInput>({
                  fieldName: 'first_name',
                  formErrors: signupForm.formState.errors,
                  backendError: registerMutation.error,
                })}
                {...signupForm.register('first_name', { required: true })}
              />
            </div>

            {/* Last Name */}
            <div>
              <Input
                type="text"
                label="Last Name"
                placeholder="Doe"
                className={inputClass}
                error={getFieldError<RegisterUserInput>({
                  fieldName: 'last_name',
                  formErrors: signupForm.formState.errors,
                  backendError: registerMutation.error,
                })}
                {...signupForm.register('last_name', { required: true })}
              />
            </div>

            {/* Email Address - Full Width */}
            <div className="sm:col-span-2">
              <Input
                id="email"
                label="Email"
                type="email"
                placeholder="jane@example.com"
                error={getFieldError<RegisterUserInput>({
                  fieldName: 'email',
                  formErrors: signupForm.formState.errors,
                  backendError: registerMutation.error,
                })}
                className={inputClass}
                {...signupForm.register('email', { required: true })}
              />
            </div>

            {/* Password - Full Width */}
            <div className="sm:col-span-2">
              <Input
                id="password"
                type="password"
                label="Password"
                placeholder="••••••••"
                className={inputClass}
                error={getFieldError<RegisterUserInput>({
                  fieldName: 'password',
                  formErrors: signupForm.formState.errors,
                  backendError: registerMutation.error,
                })}
                {...signupForm.register('password', { required: true })}
              />
            </div>
          </div>

          <div className="pt-4 mt-2 border-t border-mansio-linen/40 flex justify-center">
            <button
              type="submit"
              disabled={registerMutation.isPending}
              className="bg-mansio-espresso text-white px-8 py-3 rounded-sm text-xs font-medium tracking-widest uppercase hover:bg-mansio-mocha transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {registerMutation.isPending ? (
                <>
                  <SpinnerIcon />
                  Creating...
                </>
              ) : (
                <>
                  Sign Up
                  <UserPlus size={14} strokeWidth={1.5} />
                </>
              )}
            </button>
          </div>
        </form>

        <p className="text-center text-xs text-mansio-taupe mt-6">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-mansio-mocha underline underline-offset-4 hover:text-mansio-espresso transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </section>
  )
}

function SpinnerIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="animate-spin"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}
