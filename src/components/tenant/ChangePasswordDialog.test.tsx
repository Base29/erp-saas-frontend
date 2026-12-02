import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ChangePasswordDialog } from './ChangePasswordDialog'
import * as tenantApi from '@/api/tenant'

vi.mock('@/api/tenant', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/tenant')>()
  return {
    ...actual,
    changePassword: vi.fn(),
  }
})

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

describe('ChangePasswordDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('validates matching passwords before calling API', async () => {
    const onOpenChange = vi.fn()
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ChangePasswordDialog open={true} onOpenChange={onOpenChange} />
      </QueryClientProvider>
    )

    fireEvent.change(screen.getByLabelText('Current Password'), { target: { value: 'oldpass123' } })
    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'newpass123' } })
    fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: 'mismatch123' } })

    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('New password and confirmation do not match.')
    expect(tenantApi.changePassword).not.toHaveBeenCalled()
  })

  it('submits changePassword API and closes dialog on success', async () => {
    vi.mocked(tenantApi.changePassword).mockResolvedValueOnce({ data: { message: 'Password updated.' } } as any)
    const onOpenChange = vi.fn()

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ChangePasswordDialog open={true} onOpenChange={onOpenChange} />
      </QueryClientProvider>
    )

    fireEvent.change(screen.getByLabelText('Current Password'), { target: { value: 'oldpass123' } })
    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'NewStrongPass123!' } })
    fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: 'NewStrongPass123!' } })

    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }))

    await waitFor(() => {
      expect(tenantApi.changePassword).toHaveBeenCalled()
      expect(vi.mocked(tenantApi.changePassword).mock.calls[0][0]).toEqual({
        current_password: 'oldpass123',
        password: 'NewStrongPass123!',
        password_confirmation: 'NewStrongPass123!',
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('displays backend validation error when current password is incorrect', async () => {
    vi.mocked(tenantApi.changePassword).mockRejectedValueOnce({
      response: {
        data: {
          errors: {
            current_password: ['The current password is incorrect.'],
          },
        },
      },
    })
    const onOpenChange = vi.fn()

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ChangePasswordDialog open={true} onOpenChange={onOpenChange} />
      </QueryClientProvider>
    )

    fireEvent.change(screen.getByLabelText('Current Password'), { target: { value: 'wrongpass' } })
    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'NewStrongPass123!' } })
    fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: 'NewStrongPass123!' } })

    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The current password is incorrect.')
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })
})
