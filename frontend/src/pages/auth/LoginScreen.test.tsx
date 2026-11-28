import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import App from '../../App'
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../lib/apiClient'

describe('login flow', () => {
  it('stores the token and opens the dashboard', async () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(USER_STORAGE_KEY)
    vi.mocked(fetch).mockImplementationOnce(
      async () =>
        ({
          status: 200,
          ok: true,
          headers: new Headers({ 'Content-Type': 'application/json' }),
          text: async () =>
            JSON.stringify({
              token: 'new-token',
              user: { id: 'user-1', email: 'buyer@example.com', username: 'Buyer', email_verified: true },
            }),
        }) as Response,
    )

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'buyer@example.com' } })
    fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }))

    await waitFor(() => expect(screen.getByText('Good morning')).toBeInTheDocument())
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('new-token')
    expect(vi.mocked(fetch).mock.calls[0]?.[0]).toContain('/auth/login/')
  })
})
