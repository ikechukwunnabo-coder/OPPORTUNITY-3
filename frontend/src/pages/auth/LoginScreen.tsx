import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useLogin } from '../../api/auth'
import { FormErrorSummary, RhfInput } from '../../components/common'
import { AuthShell } from '../../components/layout/AuthShell'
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
    <AuthShell
      title="Sign in to SMARTBIZ"
      description="Record sales, track stock, and see how your business is doing."
    >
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
            <Link to="/forgot-password" className="text-link text-sm">
              Forgot password?
            </Link>
            <Link to="/register" className="text-link text-sm">
              Create an account
            </Link>
          </div>
          <Button type="submit" loading={isSubmitting || login.isPending} className="w-full">
            Sign in
          </Button>
          <p className="text-center text-xs leading-5 text-ink">
            Read our{' '}
            <Link to="/terms" className="text-link">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-link">
              Privacy Policy
            </Link>
            .
          </p>
        </form>
      </Card>
    </AuthShell>
  )
}
