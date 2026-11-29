import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

export const inputClasses =
  'h-11 w-full rounded-lg border border-navy/20 bg-white px-3 text-base text-deep-navy transition-colors placeholder:text-slate-400 hover:border-navy/40 focus:border-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:bg-ivory'

type FormFieldProps = {
  id: string
  label: string
  error?: string
  helper?: string
  required?: boolean
  children: ReactNode
}

export function FormField({ id, label, error, helper, required, children }: FormFieldProps) {
  const errorId = error ? `${id}-error` : undefined
  const helperId = helper && !error ? `${id}-helper` : undefined

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-deep-navy">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {children}
      {helper ? (
        <p id={helperId} className="text-xs text-ink">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-semibold text-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement>

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className = '', ...props }, ref) {
  return <input ref={ref} className={`${inputClasses} ${className}`} {...props} />
})

type SelectProps = SelectHTMLAttributes<HTMLSelectElement>

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ className = '', children, ...props }, ref) {
  return (
    <select ref={ref} className={`${inputClasses} ${className}`} {...props}>
      {children}
    </select>
  )
})

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ className = '', rows = 3, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={`${inputClasses} h-auto py-2 ${className}`} {...props} />
})