import type { FieldErrors, FieldValues, Path, UseFormRegister } from 'react-hook-form'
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
