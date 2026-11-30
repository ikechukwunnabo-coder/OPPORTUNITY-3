import type { FieldErrors, FieldValues, Path, UseFormRegister } from 'react-hook-form'
import { DEFAULT_BRAND_COLORS } from '../../lib/brandTheme'
import { FormField, Input, Select, Textarea } from '../ui'

type BaseProps<T extends FieldValues> = {
  name: Path<T>
  label: string
  register: UseFormRegister<T>
  errors: FieldErrors<T>
  helper?: string
  required?: boolean
}

type TextProps<T extends FieldValues> = BaseProps<T> & {
  type?: 'text' | 'email' | 'password' | 'number' | 'date'
  placeholder?: string
  defaultValue?: string
}

export function RhfInput<T extends FieldValues>({
  name,
  label,
  register,
  errors,
  type = 'text',
  placeholder,
  helper,
  required,
  defaultValue,
}: TextProps<T>) {
  const error = errors[name]?.message
  const id = String(name)
  return (
    <FormField id={id} label={label} error={error ? String(error) : undefined} helper={helper} required={required}>
      <Input
        id={id}
        type={type}
        placeholder={placeholder}
        defaultValue={defaultValue}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : helper ? `${id}-helper` : undefined}
        {...register(name)}
      />
    </FormField>
  )
}

type ColorProps<T extends FieldValues> = BaseProps<T> & {
  currentValue: string
  onChange: (value: string) => void
}

export function RhfColorField<T extends FieldValues>({
  name,
  label,
  register,
  errors,
  currentValue,
  onChange,
  helper,
  required,
}: ColorProps<T>) {
  const error = errors[name]?.message
  const id = String(name)
  const textId = `${id}-hex`
  const describedBy = error
    ? `${id}-error`
    : helper
      ? `${id}-helper`
      : undefined
  const pickerValue = /^#[0-9a-fA-F]{6}$/.test(currentValue)
    ? currentValue
    : DEFAULT_BRAND_COLORS.brand_primary_color

  return (
    <FormField
      id={id}
      label={label}
      error={error ? String(error) : undefined}
      helper={helper}
      required={required}
    >
      <div className="flex gap-2">
        <input
          id={id}
          type="color"
          value={pickerValue}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          aria-label={`${label} picker`}
          aria-describedby={describedBy}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-line bg-white p-1"
        />
        <Input
          id={textId}
          type="text"
          placeholder="#142B4A"
          aria-label={`${label} hex value`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...register(name)}
          className="numeric uppercase"
        />
      </div>
    </FormField>
  )
}

type SelectProps<T extends FieldValues> = BaseProps<T> & {
  options: Array<{ value: string; label: string }>
  defaultValue?: string
}

export function RhfSelect<T extends FieldValues>({
  name,
  label,
  register,
  errors,
  options,
  helper,
  required,
  defaultValue,
}: SelectProps<T>) {
  const error = errors[name]?.message
  const id = String(name)
  return (
    <FormField id={id} label={label} error={error ? String(error) : undefined} helper={helper} required={required}>
      <Select
        id={id}
        defaultValue={defaultValue}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : helper ? `${id}-helper` : undefined}
        {...register(name)}
      >
        <option value="">Choose an option</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </FormField>
  )
}

type TextareaProps<T extends FieldValues> = BaseProps<T> & {
  placeholder?: string
}

export function RhfTextarea<T extends FieldValues>({
  name,
  label,
  register,
  errors,
  placeholder,
  helper,
  required,
}: TextareaProps<T>) {
  const error = errors[name]?.message
  const id = String(name)
  return (
    <FormField id={id} label={label} error={error ? String(error) : undefined} helper={helper} required={required}>
      <Textarea
        id={id}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : helper ? `${id}-helper` : undefined}
        {...register(name)}
      />
    </FormField>
  )
}
