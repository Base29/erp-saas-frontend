import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import TaxSettingsTab from './TaxSettingsTab'
import { useAuthStore } from '@/store/authStore'
import * as tenantApi from '@/api/tenant'

vi.mock('@/api/tenant', () => ({
  fetchTaxSettings: vi.fn(),
  createTaxSetting: vi.fn(),
  updateTaxSetting: vi.fn(),
  deleteTaxSetting: vi.fn(),
}))

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

const mockTaxes: tenantApi.TaxSetting[] = [
  {
    id: 'tax-1',
    name: 'Standard VAT',
    code: 'VAT15',
    tax_type: 'both',
    rate_percentage: 15,
    description: 'Standard rate',
    is_active: true,
  },
  {
    id: 'tax-2',
    name: 'Contractor WHT',
    code: 'WHT5',
    tax_type: 'withholding',
    rate_percentage: 5,
    description: null,
    is_active: false,
  },
]

describe('TaxSettingsTab', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.clearAllMocks()
    queryClient = createTestQueryClient()
    useAuthStore.setState({
      user: { id: 1, name: 'Admin', email: 'admin@genie.cloud' },
      role: 'tenant_admin',
      token: 'fake-token',
      activeModules: ['accounts'],
    })
    vi.mocked(tenantApi.fetchTaxSettings).mockResolvedValue({
      data: {
        data: mockTaxes,
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: 2,
      },
    } as Awaited<ReturnType<typeof tenantApi.fetchTaxSettings>>)
    vi.mocked(tenantApi.createTaxSetting).mockResolvedValue({
      data: {
        data: {
          id: 'tax-3',
          name: 'Sales Tax',
          code: 'ST10',
          tax_type: 'sales',
          rate_percentage: 10,
          description: null,
          is_active: true,
        },
      },
    } as Awaited<ReturnType<typeof tenantApi.createTaxSetting>>)
    vi.mocked(tenantApi.updateTaxSetting).mockResolvedValue({
      data: { data: mockTaxes[0] },
    } as Awaited<ReturnType<typeof tenantApi.updateTaxSetting>>)
    vi.mocked(tenantApi.deleteTaxSetting).mockResolvedValue({} as Awaited<
      ReturnType<typeof tenantApi.deleteTaxSetting>
    >)
  })

  const renderTab = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <div id="settings-header-actions" />
        <TaxSettingsTab />
      </QueryClientProvider>
    )

  it('renders the list of defined taxes with codes, types, rates, and statuses', async () => {
    renderTab()

    expect(await screen.findByText('Standard VAT')).toBeInTheDocument()
    expect(screen.getByText('VAT15')).toBeInTheDocument()
    expect(screen.getByText('15.00%')).toBeInTheDocument()
    expect(screen.getByText('Contractor WHT')).toBeInTheDocument()
    expect(screen.getByText('WHT5')).toBeInTheDocument()
    expect(screen.getByText('5.00%')).toBeInTheDocument()
  })

  it('allows tenant admin to open Add Tax dialog and create a new tax with auto-generated code', async () => {
    renderTab()
    await screen.findByText('Standard VAT')

    fireEvent.click(screen.getByRole('button', { name: /add tax/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    const codeInput = screen.getByLabelText(/^code$/i)
    expect(codeInput).toBeDisabled()
    expect(codeInput).toHaveValue('Auto-generated')

    fireEvent.change(screen.getByLabelText(/tax name/i), { target: { value: 'Sales Tax' } })
    fireEvent.change(screen.getByLabelText(/rate/i), { target: { value: '10' } })

    fireEvent.click(screen.getByRole('button', { name: /create tax/i }))

    await waitFor(() => {
      expect(tenantApi.createTaxSetting).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Sales Tax',
          tax_type: 'both',
          rate_percentage: 10,
          is_active: true,
        })
      )
      const payload = vi.mocked(tenantApi.createTaxSetting).mock.calls[0][0]
      expect(payload).not.toHaveProperty('code')
    })
  })

  it('allows tenant admin to edit an existing tax without editing its code', async () => {
    renderTab()
    await screen.findByText('Standard VAT')

    fireEvent.click(screen.getByRole('button', { name: /edit standard vat/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    const codeInput = screen.getByLabelText(/^code$/i)
    expect(codeInput).toBeDisabled()
    expect(codeInput).toHaveValue('VAT15')

    fireEvent.change(screen.getByLabelText(/rate/i), { target: { value: '18' } })
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }))

    await waitFor(() => {
      expect(tenantApi.updateTaxSetting).toHaveBeenCalledWith(
        'tax-1',
        expect.objectContaining({
          name: 'Standard VAT',
          rate_percentage: 18,
        })
      )
      const payload = vi.mocked(tenantApi.updateTaxSetting).mock.calls[0][1]
      expect(payload).not.toHaveProperty('code')
    })
  })

  it('filters by tax type when clicking type filter buttons', async () => {
    renderTab()
    await screen.findByText('Standard VAT')

    fireEvent.click(screen.getByRole('button', { name: /^sales tax$/i }))

    await waitFor(() => {
      expect(tenantApi.fetchTaxSettings).toHaveBeenCalledWith(
        expect.objectContaining({ tax_type: 'sales', page: 1 })
      )
    })
  })
})
