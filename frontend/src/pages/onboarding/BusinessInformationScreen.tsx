import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { RhfInput, RhfTextarea } from '../../components/common'
import { Button } from '../../components/ui'
import { OnboardingShell } from '../../components/layout/OnboardingShell'
import { writeSetup } from '../../lib/onboarding'

const schema = z.object({
  businessName: z.string().min(2, 'Business name is required.'),
  ownerName: z.string().min(2, 'Owner name is required.'),
  phone: z.string().min(7, 'Enter a valid phone number.'),
  email: z.union([z.literal(''), z.email('Enter a valid email address.')]),
  address: z.string().optional(),
})

type Values = z.infer<typeof schema>

export function BusinessInformationScreen() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit((values) => {
    writeSetup(values)
    navigate('/onboarding/category')
  })

  return (
    <OnboardingShell
      title="Tell us about your business"
      description="These details will appear on reports and receipts."
      step={{ current: 2, total: 5, label: 'Business information' }}
    >
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <RhfInput name="businessName" label="Business name" placeholder="Your business name" register={register} errors={errors} required />
          <RhfInput name="ownerName" label="Owner name" placeholder="Your full name" register={register} errors={errors} required />
          <RhfInput name="phone" label="Phone number" placeholder="0803 111 2244" register={register} errors={errors} required />
          <RhfInput name="email" label="Email address" type="email" placeholder="you@business.com" register={register} errors={errors} />
          <div className="sm:col-span-2">
            <RhfTextarea name="address" label="Business address" placeholder="Shop address or market stall" register={register} errors={errors} />
          </div>
        </div>
        <div className="flex justify-between border-t border-line pt-4">
          <Button variant="secondary" onClick={() => navigate('/onboarding/welcome')}>
            Back
          </Button>
          <Button type="submit">Continue</Button>
        </div>
      </form>
    </OnboardingShell>
  )
}
