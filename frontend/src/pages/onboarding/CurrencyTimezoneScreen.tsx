import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { RhfSelect } from '../../components/common'
import { Button } from '../../components/ui'
import { OnboardingShell } from '../../components/layout/OnboardingShell'
import { readSetup, writeSetup } from '../../lib/onboarding'

const schema = z.object({
  currency: z.string().length(3, 'Choose a currency.'),
  timezone: z.string().min(1, 'Choose a time zone.'),
})

type Values = z.infer<typeof schema>

export function CurrencyTimezoneScreen() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: readSetup() })

  const onSubmit = handleSubmit((values) => {
    writeSetup(values)
    navigate('/onboarding/products')
  })

  return (
    <OnboardingShell
      title="Currency and time"
      description="Set the currency and time zone used across your records."
      step={{ current: 4, total: 5, label: 'Currency and timezone' }}
    >
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <RhfSelect
          name="currency"
          label="Currency"
          register={register}
          errors={errors}
          required
          options={[
            { value: 'NGN', label: 'NGN - Nigerian Naira' },
            { value: 'USD', label: 'USD - US Dollar' },
            { value: 'GBP', label: 'GBP - British Pound' },
          ]}
        />
        <RhfSelect
          name="timezone"
          label="Time zone"
          register={register}
          errors={errors}
          required
          options={[
            { value: 'Africa/Lagos', label: 'Africa/Lagos (WAT)' },
            { value: 'Africa/Abidjan', label: 'Africa/Abidjan (GMT)' },
            { value: 'UTC', label: 'UTC' },
          ]}
        />
        <div className="flex justify-between border-t border-line pt-4">
          <Button variant="secondary" onClick={() => navigate('/onboarding/category')}>
            Back
          </Button>
          <Button type="submit">Continue</Button>
        </div>
      </form>
    </OnboardingShell>
  )
}
