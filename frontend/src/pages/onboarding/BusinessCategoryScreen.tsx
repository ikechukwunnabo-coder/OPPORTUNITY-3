import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { RhfSelect, RhfTextarea } from '../../components/common'
import { Button } from '../../components/ui'
import { OnboardingShell } from '../../components/layout/OnboardingShell'
import { readSetup, writeSetup } from '../../lib/onboarding'

const schema = z.object({
  businessType: z.string().min(1, 'Choose a business category.'),
  description: z.string().optional(),
})

type Values = z.infer<typeof schema>

export function BusinessCategoryScreen() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: readSetup() })

  const onSubmit = handleSubmit((values) => {
    writeSetup(values)
    navigate('/onboarding/currency')
  })

  return (
    <OnboardingShell
      title="What does your business sell?"
      description="We will tailor your workspace around your main type of trade."
      step={{ current: 3, total: 5, label: 'Business category' }}
    >
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <RhfSelect
          name="businessType"
          label="Business category"
          register={register}
          errors={errors}
          required
          options={[
            { value: 'Fashion and textiles', label: 'Fashion and textiles' },
            { value: 'Food and provisions', label: 'Food and provisions' },
            { value: 'Beauty and cosmetics', label: 'Beauty and cosmetics' },
            { value: 'Electronics', label: 'Electronics' },
            { value: 'General retail', label: 'General retail' },
            { value: 'Other', label: 'Other' },
          ]}
        />
        <RhfTextarea
          name="description"
          label="What do you sell?"
          placeholder="Fabric, handbags, drinks, and more"
          register={register}
          errors={errors}
        />
        <div className="flex justify-between border-t border-line pt-4">
          <Button variant="secondary" onClick={() => navigate('/onboarding/business')}>
            Back
          </Button>
          <Button type="submit">Continue</Button>
        </div>
      </form>
    </OnboardingShell>
  )
}
