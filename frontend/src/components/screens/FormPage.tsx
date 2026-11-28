import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, FormField, Icon, Input, Select, Textarea } from '../ui'
import { OnboardingShell } from '../layout/OnboardingShell'
import { PageHeader } from './PageHeader'

export type FieldType = 'text' | 'email' | 'password' | 'number' | 'date' | 'select' | 'textarea'

export type FormFieldConfig = {
  name: string
  label: string
  type?: FieldType
  placeholder?: string
  helper?: string
  options?: string[]
  required?: boolean
  defaultValue?: string
}

type Step = {
  current: number
  total: number
  label: string
}

type FormPageProps = {
  title: string
  description: string
  fields: FormFieldConfig[]
  submitLabel?: string
  onValidSubmit?: (values: Record<string, string>) => void
  chrome?: 'app' | 'auth' | 'onboarding'
  step?: Step
  backTo?: string
  backLabel?: string
  footer?: ReactNode
  showSampleBadge?: boolean
}

export function FormPage({
  title,
  description,
  fields,
  submitLabel = 'Save changes',
  onValidSubmit,
  chrome = 'app',
  step,
  backTo,
  backLabel = 'Back',
  footer,
  showSampleBadge = false,
}: FormPageProps) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const errorRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const nextErrors: Record<string, string> = {}

    fields.forEach((field) => {
      if (!field.required) return
      const value = String(formData.get(field.name) ?? '').trim()
      if (!value) nextErrors[field.name] = `${field.label} is required.`
    })

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => errorRef.current?.focus())
      return
    }

    const values: Record<string, string> = {}
    fields.forEach((field) => {
      values[field.name] = String(formData.get(field.name) ?? '')
    })

    onValidSubmit?.(values)
  }

  const hasErrors = Object.keys(errors).length > 0

  const form = (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {hasErrors ? (
        <div ref={errorRef} role="alert" tabIndex={-1} className="rounded-lg border border-error/30 bg-error/5 p-3">
          <p className="text-sm font-semibold text-error">Check these fields</p>
          <ul className="mt-2 space-y-1 text-sm text-deep-navy">
            {fields
              .filter((field) => errors[field.name])
              .map((field) => (
                <li key={field.name}>
                  <a href={`#field-${field.name}`} className="underline">
                    {errors[field.name]}
                  </a>
                </li>
              ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const id = `field-${field.name}`
          const error = errors[field.name]
          const describedBy = error ? `${id}-error` : field.helper ? `${id}-helper` : undefined
          const common = {
            id,
            name: field.name,
            defaultValue: field.defaultValue ?? '',
            'aria-invalid': Boolean(error),
            'aria-describedby': describedBy,
          }

          let control = <Input type={field.type ?? 'text'} placeholder={field.placeholder} {...common} />
          if (field.type === 'select') {
            control = (
              <Select {...common}>
                <option value="">Choose an option</option>
                {(field.options ?? []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            )
          }
          if (field.type === 'textarea') {
            control = <Textarea placeholder={field.placeholder} {...common} />
          }

          return (
            <div key={field.name} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
              <FormField id={id} label={field.label} error={error} helper={field.helper}>
                {control}
              </FormField>
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        {backTo ? (
          <Button
            variant="secondary"
            onClick={() => navigate(backTo)}
            aria-label={backLabel}
          >
            <Icon name="chevronLeft" size={16} />
            {backLabel}
          </Button>
        ) : null}
        <Button type="submit">
          {submitLabel}
          <Icon name="arrowRight" size={16} />
        </Button>
        {footer}
      </div>
    </form>
  )

  if (chrome === 'onboarding') {
    return (
      <OnboardingShell title={title} description={description} step={step}>
        {form}
      </OnboardingShell>
    )
  }

  if (chrome === 'auth') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
        <div className="w-full max-w-xl">
          <div className="mb-5 text-center">
            <h1 className="text-2xl font-bold text-deep-navy">{title}</h1>
            <p className="mt-2 text-sm text-ink">{description}</p>
          </div>
          <Card>{form}</Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader title={title} description={description} showSampleBadge={showSampleBadge} />
      <Card>{form}</Card>
    </div>
  )
}