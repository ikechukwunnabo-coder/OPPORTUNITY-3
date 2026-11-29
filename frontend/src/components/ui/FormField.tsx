import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

export const inputClasses =
  'h-11 w-full rounded-md border border-line bg-white px-3.5 text-base text-deep-navy shadow-sm transition-colors placeholder:text-slate-500 hover:border-navy/40 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/50 focus:ring-offset-0 aria-[invalid=true]:border-error aria-[invalid=true]:bg-error/5 aria-[invalid=true]:focus:ring-error/30 disabled:cursor-not-allowed disabled:bg-ivory'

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
      <label htmlFor={id} className="block text-[11px] font-bold uppercase tracking-[0.1em] text-navy">
        {label}
        {required ? <span aria-hidden="true" className="text-error"> *</span> : null}
      </label>
      {children}
      {helper ? (
        <p id={helperId} className="text-xs leading-5 text-ink">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="rounded-md border border-error/20 bg-error/5 px-2.5 py-2 text-xs font-semibold text-[#9F2F2F]">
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