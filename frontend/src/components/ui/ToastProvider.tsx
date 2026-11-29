import { useCallback, useMemo, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'
import { ToastContext } from './toastContext'

type Toast = {
  id: number
  message: string
}

export function ToastProvider({ children }: PropsWithChildren) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback(
    (message: string) => {
      const id = Date.now() + Math.random()
      setToasts((current) => [...current, { id, message }])
      window.setTimeout(() => dismiss(id), 4000)
    },
    [dismiss],
  )

  const value = useMemo(() => ({ notify }), [notify])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-20 right-3 z-50 flex w-[min(24rem,calc(100vw-1.5rem))] flex-col gap-2 md:bottom-6 md:right-6">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-card border border-navy/10 bg-white p-3 shadow-lift"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success/10 text-[#0F6E3E]">
              <Icon name="check" size={16} />
            </span>
            <p className="flex-1 text-sm text-deep-navy">{toast.message}</p>
            <Button variant="ghost" size="sm" onClick={() => dismiss(toast.id)} aria-label="Dismiss message" className="h-11 w-11 p-0">
              <Icon name="close" size={16} />
            </Button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}