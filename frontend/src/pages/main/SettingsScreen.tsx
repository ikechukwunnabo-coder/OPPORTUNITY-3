import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import {
  useAnonymiseAccount,
  usePrivacyExport,
  useUpdateProfile,
} from '../../api/auth'
import {
  useBusiness,
  useBusinessSettings,
  useSubscriptionStatus,
  useUpdateBusiness,
  useUpdateBusinessSettings,
} from '../../api/businesses'
import { useAuth } from '../../auth/authContext'
import { FormErrorSummary, QueryState, RhfColorField, RhfInput, RhfSelect } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Button, Card, useToast } from '../../components/ui'
import { clearSession } from '../../lib/apiClient'
import {
  cssVariablesFor,
  DEFAULT_BRAND_COLORS,
  deriveBrandTokens,
  validateBrandColors,
  type BrandColors,
} from '../../lib/brandTheme'
import { useOfflineSync } from '../../offline/offlineContext'
import { getCachedBusiness } from '../../offline/store'
import type { CachedBusiness } from '../../offline/types'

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

const brandSchema = z
  .object({
    brand_primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Enter a six-digit hex color.'),
    brand_accent_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Enter a six-digit hex color.'),
  })
  .superRefine((values, context) => {
    const result = validateBrandColors(values)
    if (result.valid) return
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['brand_primary_color'],
      message: result.message ?? 'Choose readable brand colors.',
    })
  })

type BusinessValues = z.infer<typeof businessSchema>
type SettingsValues = z.infer<typeof settingsSchema>
type ProfileValues = z.infer<typeof profileSchema>
type BrandValues = z.infer<typeof brandSchema>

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

function BrandPreview({ colors }: { colors: BrandColors }) {
  const tokens = deriveBrandTokens(colors)
  if (!tokens) {
    return (
      <p className="rounded-md border border-line bg-ivory px-3 py-2 text-sm text-ink">
        Enter readable colors to see a preview.
      </p>
    )
  }

  return (
    <div style={cssVariablesFor(tokens) as CSSProperties} className="rounded-panel border border-line bg-white p-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink">Workspace preview</p>
      <div className="mt-3 overflow-hidden rounded-md bg-brand-deep p-4 text-white">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-accent-on-dark">Workspace</p>
            <p className="mt-1 text-sm font-semibold">Dashboard</p>
          </div>
          <span className="rounded-md bg-accent px-3 py-1.5 text-xs font-bold text-on-accent">Accent</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-md bg-brand px-3 py-2 text-xs font-semibold text-on-brand">Primary action</span>
          <span className="rounded-md border border-white/20 px-3 py-2 text-xs font-semibold text-white/80">Secondary</span>
        </div>
      </div>
    </div>
  )
}

export function SettingsScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user, refreshMe, logout } = useAuth()
  const { isOnline } = useOfflineSync()
  const [cachedBusiness, setCachedBusiness] = useState<CachedBusiness | undefined>()
  const [confirmAnonymise, setConfirmAnonymise] = useState(false)
  const business = useBusiness()
  const settings = useBusinessSettings()
  const updateBusiness = useUpdateBusiness()
  const updateSettings = useUpdateBusinessSettings()
  const updateProfile = useUpdateProfile()
  const subscription = useSubscriptionStatus()
  const privacyExport = usePrivacyExport()
  const anonymise = useAnonymiseAccount()

  useEffect(() => {
    if (!isOnline) void getCachedBusiness().then(setCachedBusiness)
  }, [isOnline])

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
  const brandForm = useForm<BrandValues>({
    resolver: zodResolver(brandSchema),
    defaultValues: DEFAULT_BRAND_COLORS,
  })
  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { username: '', email: '', phone: '' },
  })

  useEffect(() => {
    const source = isOnline ? business.data : cachedBusiness
    if (!source) return
    businessForm.reset({
      name: source.name ?? '',
      email: source.email ?? '',
      phone: source.phone ?? '',
      address: source.address ?? '',
      currency: source.currency ?? 'NGN',
      timezone: source.timezone ?? 'Africa/Lagos',
    })
  }, [business.data, businessForm, cachedBusiness, isOnline])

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
    if (!settings.data) return
    brandForm.reset({
      brand_primary_color: settings.data.brand_primary_color ?? DEFAULT_BRAND_COLORS.brand_primary_color,
      brand_accent_color: settings.data.brand_accent_color ?? DEFAULT_BRAND_COLORS.brand_accent_color,
    })
  }, [settings.data, brandForm])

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

  const saveBrandColors = async (values: BrandValues) => {
    const colors = {
      brand_primary_color: values.brand_primary_color.toUpperCase(),
      brand_accent_color: values.brand_accent_color.toUpperCase(),
    }
    try {
      await updateSettings.mutateAsync(colors)
      toast.notify('Brand colors saved.')
    } catch {
      toast.notify('We could not save your brand colors.')
    }
  }

  const onBrandSubmit = brandForm.handleSubmit(saveBrandColors)

  const onProfileSubmit = profileForm.handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync(values)
      await refreshMe()
      toast.notify('Profile saved.')
    } catch {
      toast.notify('We could not save your profile.')
    }
  })

  const onExportData = async () => {
    try {
      const data = await privacyExport.mutateAsync()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'smartbiz-data-export.json'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      toast.notify('Your data export has been downloaded.')
    } catch {
      toast.notify('We could not export your data. Try again when online.')
    }
  }

  const onAnonymise = async () => {
    try {
      await anonymise.mutateAsync()
      await clearSession()
      navigate('/login')
    } catch {
      toast.notify('We could not anonymise your account. Try again when online.')
    }
  }

  const settingsCard = (
    <Card
      title="Receipt and stock settings"
      description={isOnline ? undefined : 'Offline changes are unavailable.'}
    >
      <form noValidate onSubmit={onSettingsSubmit} className="space-y-4">
        <FormErrorSummary error={isOnline ? updateSettings.error : null} />
        <div className="grid gap-4 sm:grid-cols-2">
          <RhfInput name="low_stock_threshold" label="Default low stock threshold" register={settingsForm.register} errors={settingsForm.formState.errors} />
          <RhfInput name="tax_rate" label="Tax rate (%)" register={settingsForm.register} errors={settingsForm.formState.errors} />
          <RhfSelect name="tax_enabled" label="Tax enabled" register={settingsForm.register} errors={settingsForm.formState.errors} options={[{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} />
          <RhfInput name="invoice_prefix" label="Invoice prefix" register={settingsForm.register} errors={settingsForm.formState.errors} />
          <div className="sm:col-span-2">
            <RhfInput name="receipt_footer" label="Receipt footer" register={settingsForm.register} errors={settingsForm.formState.errors} />
          </div>
        </div>
        <Button type="submit" loading={updateSettings.isPending} disabled={!isOnline}>Save settings</Button>
      </form>
    </Card>
  )

  const businessCard = (
    <Card
      title={isOnline ? 'Business details' : 'Cached business details'}
      description={isOnline ? undefined : 'Offline copy. Saving requires a connection.'}
    >
      <form noValidate onSubmit={onBusinessSubmit} className="space-y-4">
        <FormErrorSummary error={isOnline ? updateBusiness.error : null} />
        <div className="grid gap-4 sm:grid-cols-2">
          <RhfInput name="name" label="Business name" register={businessForm.register} errors={businessForm.formState.errors} required />
          <RhfInput name="email" label="Email address" type="email" register={businessForm.register} errors={businessForm.formState.errors} />
          <RhfInput name="phone" label="Phone number" register={businessForm.register} errors={businessForm.formState.errors} />
          <RhfSelect name="currency" label="Currency" register={businessForm.register} errors={businessForm.formState.errors} options={currencyOptions} />
          <RhfSelect name="timezone" label="Time zone" register={businessForm.register} errors={businessForm.formState.errors} options={timezoneOptions} />
          <RhfInput name="address" label="Address" register={businessForm.register} errors={businessForm.formState.errors} />
        </div>
        <Button type="submit" loading={updateBusiness.isPending} disabled={!isOnline}>Save business details</Button>
      </form>
    </Card>
  )

  const watchedBrandColors: BrandColors = {
    brand_primary_color: brandForm.watch('brand_primary_color'),
    brand_accent_color: brandForm.watch('brand_accent_color'),
  }
  const brandCard = (
    <Card
      title="Brand appearance"
      description="Choose colors that match your brand. Changes apply across this business."
    >
      <form noValidate onSubmit={onBrandSubmit} className="space-y-4">
        <FormErrorSummary error={isOnline ? updateSettings.error : null} />
        <div className="grid gap-4 sm:grid-cols-2">
          <RhfColorField
            name="brand_primary_color"
            label="Primary color"
            register={brandForm.register}
            errors={brandForm.formState.errors}
            currentValue={watchedBrandColors.brand_primary_color}
            onChange={(value) =>
              brandForm.setValue('brand_primary_color', value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            helper="Used for workspace headers and primary actions."
          />
          <RhfColorField
            name="brand_accent_color"
            label="Accent color"
            register={brandForm.register}
            errors={brandForm.formState.errors}
            currentValue={watchedBrandColors.brand_accent_color}
            onChange={(value) =>
              brandForm.setValue('brand_accent_color', value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            helper="Used for highlights and secondary actions."
          />
        </div>
        <BrandPreview colors={watchedBrandColors} />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={updateSettings.isPending} disabled={!isOnline}>
            Save brand colors
          </Button>
          <Button
            variant="secondary"
            disabled={!isOnline}
            onClick={() => {
              brandForm.reset(DEFAULT_BRAND_COLORS)
              void saveBrandColors(DEFAULT_BRAND_COLORS)
            }}
          >
            Reset to default
          </Button>
        </div>
      </form>
    </Card>
  )

  const plan = subscription.data
  const subscriptionCard = (
    <Card
      title="Plan and status"
      description="Trial and plan information comes from your account. SMARTBIZ does not store payment details."
    >
      {subscription.isPending ? <p className="text-sm text-ink">Loading plan status…</p> : null}
      {subscription.isError ? (
        <p className="text-sm text-error">Plan status is unavailable right now.</p>
      ) : null}
      {plan ? (
        <div className="space-y-3 text-sm text-ink">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-deep-navy">Plan</dt>
              <dd>{plan.plan?.name ?? 'No plan assigned'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-deep-navy">Status</dt>
              <dd>{plan.status}</dd>
            </div>
            <div>
              <dt className="font-semibold text-deep-navy">Expires</dt>
              <dd>
                {plan.expires_at
                  ? new Date(plan.expires_at).toLocaleDateString()
                  : 'No expiry date'}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-deep-navy">Business access</dt>
              <dd>{plan.is_active ? 'Active' : 'Paused'}</dd>
            </div>
          </dl>
          {!plan.is_active ? (
            <p role="status" className="rounded-lg bg-warning/20 px-3 py-2 text-deep-navy">
              Business features are paused because your trial has ended or your plan is inactive.
              Contact your administrator to restore access.
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Business details, brand colors, receipt settings, and your account profile."
        actions={
          <Button
            variant="secondary"
            onClick={() => void logout().then(() => navigate('/login'))}
          >
            Sign out
          </Button>
        }
      />
      {subscriptionCard}
      {isOnline ? <QueryState query={business} loadingLabel="Loading business details">{businessCard}</QueryState> : businessCard}
      {isOnline ? <QueryState query={settings} loadingLabel="Loading settings">{settingsCard}</QueryState> : settingsCard}
      {isOnline ? <QueryState query={settings} loadingLabel="Loading brand colors">{brandCard}</QueryState> : brandCard}
      <Card title="Your profile">
        <form noValidate onSubmit={onProfileSubmit} className="space-y-4">
          <FormErrorSummary error={updateProfile.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <RhfInput name="username" label="Username" register={profileForm.register} errors={profileForm.formState.errors} required />
            <RhfInput name="email" label="Email address" type="email" register={profileForm.register} errors={profileForm.formState.errors} required />
            <RhfInput name="phone" label="Phone number" register={profileForm.register} errors={profileForm.formState.errors} />
          </div>
          <Button type="submit" loading={updateProfile.isPending} disabled={!isOnline}>Save profile</Button>
        </form>
      </Card>
      <Card
        title="Privacy and your data"
        description="Download a copy of your data or anonymise your account. Audit and financial records are retained by law."
      >
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            loading={privacyExport.isPending}
            disabled={!isOnline}
            onClick={() => void onExportData()}
          >
            Download my data
          </Button>
          {confirmAnonymise ? (
            <>
              <Button
                variant="ghost"
                loading={anonymise.isPending}
                disabled={!isOnline}
                onClick={() => void onAnonymise()}
              >
                Confirm anonymisation
              </Button>
              <Button variant="secondary" onClick={() => setConfirmAnonymise(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button variant="ghost" disabled={!isOnline} onClick={() => setConfirmAnonymise(true)}>
              Anonymise my account
            </Button>
          )}
        </div>
        {confirmAnonymise ? (
          <p role="status" className="mt-3 rounded-lg bg-error/10 px-3 py-2 text-sm text-error">
            This signs you out permanently and cannot be undone.
          </p>
        ) : null}
        <p className="mt-4 text-sm text-ink">
          Read our{' '}
          <Link to="/terms" className="font-semibold text-navy underline">Terms of Service</Link>{' '}
          and{' '}
          <Link to="/privacy" className="font-semibold text-navy underline">Privacy Policy</Link>.
        </p>
      </Card>
    </div>
  )
}
