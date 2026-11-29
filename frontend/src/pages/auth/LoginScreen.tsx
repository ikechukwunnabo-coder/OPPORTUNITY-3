import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useLogin } from '../../api/auth'
import { FormErrorSummary, RhfInput } from '../../components/common'
import { Button, Card, useToast } from '../../components/ui'

const schema = z.object({
  email: z.string().min(1, 'Email is required.').email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

type Values = z.infer<typeof schema>

export function LoginScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const login = useLogin()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values)
      toast.notify('Welcome back.')
      navigate('/app/dashboard')
    } catch {
      toast.notify('Sign in failed. Check your details and try again.')
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-5 text-center">
          <h1 className="text-2xl font-bold text-deep-navy">Sign in to SMARTBIZ</h1>
          <p className="mt-2 text-sm text-ink">Record sales, track stock, and see how your business is doing.</p>
        </div>
        <Card>
          <form noValidate onSubmit={onSubmit} className="space-y-4">
            <FormErrorSummary error={login.error} />
            <RhfInput
              name="email"
              label="Email address"
              type="email"
              placeholder="you@business.com"
              register={register}
              errors={errors}
              required
            />
            <RhfInput
              name="password"
              label="Password"
              type="password"
              placeholder="Your password"
              register={register}
              errors={errors}
              required
            />
            <div className="flex items-center justify-between gap-3">
              <Link to="/forgot-password" className="text-sm font-semibold text-navy underline">
                Forgot password?
              </Link>
              <Link to="/register" className="text-sm font-semibold text-navy underline">
                Create an account
              </Link>
            </div>
            <Button type="submit" loading={isSubmitting || login.isPending} className="w-full">
              Sign in
            </Button>
            <p className="text-center text-xs text-ink">
              Read our{' '}
              <Link to="/terms" className="font-semibold text-navy underline">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="font-semibold text-navy underline">
                Privacy Policy
              </Link>
              .
            </p>
          </form>
        </Card>
      </div>
    </div>
  )
}
