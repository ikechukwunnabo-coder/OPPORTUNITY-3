import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useVerifyEmail } from '../../api/auth'
import { FormErrorSummary, RhfInput } from '../../components/common'
import { Button, Card, StateBlock, useToast } from '../../components/ui'

const schema = z.object({
  token: z.string().min(1, 'Verification token is required.'),
})

type Values = z.infer<typeof schema>

export function EmailVerificationScreen() {
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const verifyEmail = useVerifyEmail()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { token: searchParams.get('token') ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await verifyEmail.mutateAsync(values)
      toast.notify('Email verified.')
    } catch {
      toast.notify('We could not verify that token. Check it and try again.')
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-5 text-center">
          <h1 className="text-2xl font-bold text-deep-navy">Verify your email</h1>
          <p className="mt-2 text-sm text-ink">Enter the verification token from your email.</p>
        </div>
        <Card>
          {verifyEmail.isSuccess ? (
            <StateBlock
              variant="success"
              title="Email verified"
              description="Your account is ready."
              action={
                <Link to="/login" className="text-sm font-semibold text-navy underline">
                  Continue to sign in
                </Link>
              }
            />
          ) : (
            <form noValidate onSubmit={onSubmit} className="space-y-4">
              <FormErrorSummary error={verifyEmail.error} />
              <RhfInput name="token" label="Verification token" register={register} errors={errors} required />
              <Button type="submit" loading={isSubmitting || verifyEmail.isPending} className="w-full">
                Verify email
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  )
}
