import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { usePasswordResetRequest } from '../../api/auth'
import { FormErrorSummary, RhfInput } from '../../components/common'
import { Button, Card, StateBlock, useToast } from '../../components/ui'

const schema = z.object({
  email: z.string().min(1, 'Email is required.').email('Enter a valid email address.'),
})

type Values = z.infer<typeof schema>

export function ForgotPasswordScreen() {
  const toast = useToast()
  const requestReset = usePasswordResetRequest()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await requestReset.mutateAsync(values)
      toast.notify('If that email exists, a reset link has been sent.')
    } catch {
      toast.notify('We could not send a reset link. Please try again.')
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-5 text-center">
          <h1 className="text-2xl font-bold text-deep-navy">Reset your password</h1>
          <p className="mt-2 text-sm text-ink">We will send a secure reset link to your email.</p>
        </div>
        <Card>
          {requestReset.isSuccess ? (
            <StateBlock
              variant="success"
              title="Check your email"
              description="If an account uses that email, a reset link is on its way."
              action={
                <Link to="/login" className="text-sm font-semibold text-navy underline">
                  Back to sign in
                </Link>
              }
            />
          ) : (
            <form noValidate onSubmit={onSubmit} className="space-y-4">
              <FormErrorSummary error={requestReset.error} />
              <RhfInput name="email" label="Email address" type="email" register={register} errors={errors} required />
              <Button type="submit" loading={isSubmitting || requestReset.isPending} className="w-full">
                Send reset link
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  )
}
