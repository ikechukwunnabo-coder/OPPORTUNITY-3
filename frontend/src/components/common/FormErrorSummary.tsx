import { errorMessage } from '../../lib/apiClient'

export function FormErrorSummary({ messages, error }: { messages?: string[]; error?: unknown }) {
  const items = [...(messages ?? [])]
  const requestError = error ? errorMessage(error) : null
  if (requestError) items.push(requestError)
  if (items.length === 0) return null

  return (
    <div role="alert" tabIndex={-1} className="rounded-lg border border-error/30 bg-error/5 p-3">
      <p className="text-sm font-semibold text-error">Check the form</p>
      <ul className="mt-2 space-y-1 text-sm text-deep-navy">
        {items.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  )
}
