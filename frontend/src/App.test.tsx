import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

describe('App', () => {
  it('renders the dashboard', async () => {
    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('Good morning')).toBeInTheDocument())
    expect(screen.getByText('SMARTBIZ')).toBeInTheDocument()
  })
})