import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useUpdateProfile } from '../../api/auth'
import { useBusiness, useBusinessSettings, useUpdateBusiness, useUpdateBusinessSettings } from '../../api/businesses'
import { useAuth } from '../../auth/authContext'
import { FormErrorSummary, QueryState, RhfInput, RhfSelect } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Button, Card, useToast } from '../../components/ui'

const businessSchema = z.object({
  name: z.string().min(2, 'Business name is required.'),
  email: z.union([z.literal(''), z.email('Enter a valid email address.')]),
  phone: z.string().optional(),
  address: z.string().optional(),
  currency: z.string().length(3, 'Choose a currency.'),
  timezone: z.string().min(1, 'Choose a time zone.'),
})

const settingsSchema = z.object({
  low_stock_threshold: z.string().regex(/^\d+$/, 'Enter a whole number.'),
  tax_rate: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid rate.'),
  tax_enabled: z.enum(['true', 'false']),
  receipt_footer: z.string().optional(),
  invoice_prefix: z.string().min(1, 'Invoice prefix is required.'),
})

const profileSchema = z.object({
  username: z.string().min(2, 'Username is required.'),
  email: z.string().email('Enter a valid email address.'),
  phone: z.string().optional(),
})

type BusinessValues = z.infer<typeof businessSchema>
type SettingsValues = z.infer<typeof settingsSchema>
type ProfileValues = z.infer<typeof profileSchema>

const currencyOptions = [
  { value: 'NGN', label: 'NGN - Nigerian Naira' },
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'GBP', label: 'GBP - British Pound' },
]
const timezoneOptions = [
  { value: 'Africa/Lagos', label: 'Africa/Lagos' },
  { value: 'Africa/Abidjan', label: 'Africa/Abidjan' },
  { value: 'UTC', label: 'UTC' },
]

export function SettingsScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user, refreshMe, logout } = useAuth()
  const business = useBusiness()
  const settings = useBusinessSettings()
  const updateBusiness = useUpdateBusiness()
  const updateSettings = useUpdateBusinessSettings()
  const updateProfile = useUpdateProfile()

  const businessForm = useForm<BusinessValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: { name: '', email: '', phone: '', address: '', currency: 'NGN', timezone: 'Africa/Lagos' },
  })
  const settingsForm = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      low_stock_threshold: '10',
      tax_rate: '0',
      tax_enabled: 'false',
      receipt_footer: '',
      invoice_prefix: 'INV',
    },
  })
  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { username: '', email: '', phone: '' },
  })

  useEffect(() => {
    if (!business.data) return
    businessForm.reset({
      name: business.data.name ?? '',
      email: business.data.email ?? '',
      phone: business.data.phone ?? '',
      address: business.data.address ?? '',
      currency: business.data.currency ?? 'NGN',
      timezone: business.data.timezone ?? 'Africa/Lagos',
    })
  }, [business.data, businessForm])

  useEffect(() => {
    if (!settings.data) return
    settingsForm.reset({
      low_stock_threshold: String(settings.data.low_stock_threshold ?? 10),
      tax_rate: settings.data.tax_rate ?? '0',
      tax_enabled: settings.data.tax_enabled ? 'true' : 'false',
      receipt_footer: settings.data.receipt_footer ?? '',
      invoice_prefix: settings.data.invoice_prefix ?? 'INV',
    })
  }, [settings.data, settingsForm])

  useEffect(() => {
    if (!user) return
    profileForm.reset({ username: user.username, email: user.email, phone: user.phone ?? '' })
  }, [user, profileForm])

  const onBusinessSubmit = businessForm.handleSubmit(async (values) => {
    try {
      await updateBusiness.mutateAsync(values)
      toast.notify('Business details saved.')
    } catch {
      toast.notify('We could not save your business details.')
    }
  })

  const onSettingsSubmit = settingsForm.handleSubmit(async (values) => {
    try {
      await updateSettings.mutateAsync({
        low_stock_threshold: Number(values.low_stock_threshold),
        tax_rate: values.tax_rate,
        tax_enabled: values.tax_enabled === 'true',
        receipt_footer: values.receipt_footer,
        invoice_prefix: values.invoice_prefix,
      })
      toast.notify('Settings saved.')
    } catch {
      toast.notify('We could not save your settings.')
    }
  })

  const onProfileSubmit = profileForm.handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync(values)
      await refreshMe()
      toast.notify('Profile saved.')
    } catch {
      toast.notify('We could not save your profile.')
    }
  })

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Business details, receipt settings, and your account profile."
        actions={
          <Button
            variant="secondary"
            onClick={() => void logout().then(() => navigate('/login'))}
          >
            Sign out
          </Button>
        }
      />
      <QueryState query={business} loadingLabel="Loading business details">
        <Card title="Business details">
          <form noValidate onSubmit={onBusinessSubmit} className="space-y-4">
            <FormErrorSummary error={updateBusiness.error} />
            <div className="grid gap-4 sm:grid-cols-2">
              <RhfInput name="name" label="Business name" register={businessForm.register} errors={businessForm.formState.errors} required />
              <RhfInput name="email" label="Email address" type="email" register={businessForm.register} errors={businessForm.formState.errors} />
              <RhfInput name="phone" label="Phone number" register={businessForm.register} errors={businessForm.formState.errors} />
              <RhfSelect name="currency" label="Currency" register={businessForm.register} errors={businessForm.formState.errors} options={currencyOptions} />
              <RhfSelect name="timezone" label="Time zone" register={businessForm.register} errors={businessForm.formState.errors} options={timezoneOptions} />
              <RhfInput name="address" label="Address" register={businessForm.register} errors={businessForm.formState.errors} />
            </div>
            <Button type="submit" loading={updateBusiness.isPending}>Save business details</Button>
          </form>
        </Card>
      </QueryState>
      <QueryState query={settings} loadingLabel="Loading settings">
        <Card title="Receipt and stock settings">
          <form noValidate onSubmit={onSettingsSubmit} className="space-y-4">
            <FormErrorSummary error={updateSettings.error} />
            <div className="grid gap-4 sm:grid-cols-2">
              <RhfInput name="low_stock_threshold" label="Default low stock threshold" register={settingsForm.register} errors={settingsForm.formState.errors} />
              <RhfInput name="tax_rate" label="Tax rate (%)" register={settingsForm.register} errors={settingsForm.formState.errors} />
              <RhfSelect name="tax_enabled" label="Tax enabled" register={settingsForm.register} errors={settingsForm.formState.errors} options={[{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} />
              <RhfInput name="invoice_prefix" label="Invoice prefix" register={settingsForm.register} errors={settingsForm.formState.errors} />
              <div className="sm:col-span-2">
                <RhfInput name="receipt_footer" label="Receipt footer" register={settingsForm.register} errors={settingsForm.formState.errors} />
              </div>
            </div>
            <Button type="submit" loading={updateSettings.isPending}>Save settings</Button>
          </form>
        </Card>
      </QueryState>
      <Card title="Your profile">
        <form noValidate onSubmit={onProfileSubmit} className="space-y-4">
          <FormErrorSummary error={updateProfile.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <RhfInput name="username" label="Username" register={profileForm.register} errors={profileForm.formState.errors} required />
            <RhfInput name="email" label="Email address" type="email" register={profileForm.register} errors={profileForm.formState.errors} required />
            <RhfInput name="phone" label="Phone number" register={profileForm.register} errors={profileForm.formState.errors} />
          </div>
          <Button type="submit" loading={updateProfile.isPending}>Save profile</Button>
        </form>
      </Card>
    </div>
  )
}
