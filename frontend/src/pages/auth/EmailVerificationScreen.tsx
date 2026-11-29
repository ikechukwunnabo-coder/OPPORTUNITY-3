import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useVerifyEmail } from '../../api/auth'
import { FormErrorSummary } from '../../components/common'
import { Button, Card, StateBlock, useToast } from '../../components/ui'
import { readFragmentToken } from '../../lib/queryParams'

const schema = z.object({
  token: z.string().min(1, 'Verification token is required.'),
})

type Values = z.infer<typeof schema>

export function EmailVerificationScreen() {
  const [token] = useState(() => readFragmentToken())
  const toast = useToast()
  const verifyEmail = useVerifyEmail()
  const {
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { token },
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
          <p className="mt-2 text-sm text-ink">Use the verification link from your email.</p>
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
