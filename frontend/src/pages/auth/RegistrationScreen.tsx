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
    password: z.string().min(12, 'Password must be at least 12 characters.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
    acceptTerms: z.boolean().refine((value) => value, 'You must accept the Terms of Service.'),
    acceptPrivacy: z.boolean().refine((value) => value, 'You must accept the Privacy Policy.'),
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
    defaultValues: {
      email: '',
      username: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
      acceptPrivacy: false,
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerUser.mutateAsync({
        email: values.email,
        username: values.username,
        phone: values.phone,
        password: values.password,
        accept_terms: values.acceptTerms,
        accept_privacy: values.acceptPrivacy,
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
            <div className="space-y-3 border-t border-line pt-4">
              <div className="flex items-start gap-3">
                <input
                  id="acceptTerms"
                  type="checkbox"
                  {...register('acceptTerms')}
                  className="mt-1 h-5 w-5"
                  aria-invalid={Boolean(errors.acceptTerms)}
                />
                <div className="text-sm text-ink">
                  <label htmlFor="acceptTerms">I accept the Terms of Service.</label>{' '}
                  <Link to="/terms" className="font-semibold text-navy underline">
                    Read the terms
                  </Link>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <input
                  id="acceptPrivacy"
                  type="checkbox"
                  {...register('acceptPrivacy')}
                  className="mt-1 h-5 w-5"
                  aria-invalid={Boolean(errors.acceptPrivacy)}
                />
                <div className="text-sm text-ink">
                  <label htmlFor="acceptPrivacy">I accept the Privacy Policy.</label>{' '}
                  <Link to="/privacy" className="font-semibold text-navy underline">
                    Read the privacy policy
                  </Link>
                </div>
              </div>
            </div>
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
