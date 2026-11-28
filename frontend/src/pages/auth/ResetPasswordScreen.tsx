import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { usePasswordResetConfirm } from '../../api/auth'
import { FormErrorSummary, RhfInput } from '../../components/common'
import { Button, Card, useToast } from '../../components/ui'

const schema = z
  .object({
    token: z.string().min(1, 'Reset token is required.'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

type Values = z.infer<typeof schema>

export function ResetPasswordScreen() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const resetPassword = usePasswordResetConfirm()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { token: searchParams.get('token') ?? '', newPassword: '', confirmPassword: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await resetPassword.mutateAsync({ token: values.token, new_password: values.newPassword })
      toast.notify('Password updated. You can sign in now.')
      navigate('/login')
    } catch {
      toast.notify('We could not reset your password. The link may be invalid or expired.')
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-5 text-center">
          <h1 className="text-2xl font-bold text-deep-navy">Set a new password</h1>
          <p className="mt-2 text-sm text-ink">Choose a password you have not used before.</p>
        </div>
        <Card>
          <form noValidate onSubmit={onSubmit} className="space-y-4">
            <FormErrorSummary error={resetPassword.error} />
            <RhfInput name="token" label="Reset token" register={register} errors={errors} required />
            <RhfInput
              name="newPassword"
              label="New password"
              type="password"
              register={register}
              errors={errors}
              required
            />
            <RhfInput
              name="confirmPassword"
              label="Confirm password"
              type="password"
              register={register}
              errors={errors}
              required
            />
            <Button type="submit" loading={isSubmitting || resetPassword.isPending} className="w-full">
              Update password
            </Button>
            <Link to="/login" className="block text-center text-sm font-semibold text-navy underline">
              Back to sign in
            </Link>
          </form>
        </Card>
      </div>
    </div>
  )
}
