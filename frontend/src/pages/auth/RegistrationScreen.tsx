import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useRegister } from '../../api/auth'
import { FormErrorSummary, RhfInput } from '../../components/common'
import { Button, Card, useToast } from '../../components/ui'

const schema = z
  .object({
    email: z.string().min(1, 'Email is required.').email('Enter a valid email address.'),
    username: z.string().min(2, 'Username must be at least 2 characters.'),
    phone: z.string().optional(),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

type Values = z.infer<typeof schema>

export function RegistrationScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const registerUser = useRegister()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', username: '', phone: '', password: '', confirmPassword: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerUser.mutateAsync({
        email: values.email,
        username: values.username,
        phone: values.phone,
        password: values.password,
      })
      toast.notify('Account created. Sign in to continue.')
      navigate('/login')
    } catch {
      toast.notify('We could not create your account. Check the details and try again.')
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-5 text-center">
          <h1 className="text-2xl font-bold text-deep-navy">Create your SMARTBIZ account</h1>
          <p className="mt-2 text-sm text-ink">Start with your details, then set up your business.</p>
        </div>
        <Card>
          <form noValidate onSubmit={onSubmit} className="space-y-4">
            <FormErrorSummary error={registerUser.error} />
            <RhfInput name="email" label="Email address" type="email" register={register} errors={errors} required />
            <RhfInput name="username" label="Username" register={register} errors={errors} required />
            <RhfInput name="phone" label="Phone number" register={register} errors={errors} />
            <RhfInput name="password" label="Password" type="password" register={register} errors={errors} required />
            <RhfInput
              name="confirmPassword"
              label="Confirm password"
              type="password"
              register={register}
              errors={errors}
              required
            />
            <Button type="submit" loading={isSubmitting || registerUser.isPending} className="w-full">
              Create account
            </Button>
            <p className="text-center text-sm text-ink">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-navy underline">
                Sign in
              </Link>
            </p>
          </form>
        </Card>
      </div>
    </div>
  )
}
