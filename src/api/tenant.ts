import apiClient from './client'
import type { AuthUser } from '@/store/authStore'

// ── Auth ──────────────────────────────────────────────────────────────────────
export const tenantLogin = (email: string, password: string) =>
  apiClient.post<{ token: string; user: AuthUser; active_modules?: string[]; company_id?: string | null }>('/v1/auth/login', { email, password })



export const tenantLogout = () => apiClient.post('/v1/auth/logout')

export const tenantMe = () => apiClient.get<{ data?: AuthUser; user?: AuthUser }>('/v1/auth/me')

export const changePassword = (payload: {
  current_password: string
  password: string
  password_confirmation: string
}) => apiClient.post<{ message: string }>('/v1/auth/password', payload)

// ── Dashboard ────────────────────────────────────────────────────────────────
export interface DashboardSummary {
  financials: {
    revenue: number
    expenses: number
    net_profit: number
  }
  sales: {
    total_orders: number
    pending_quotations: number
  }
  inventory: {
    total_items: number
    low_stock_items: number
  }
  companies: Array<{
    id: string
    name: string
    email: string | null
    registration_number: string | null
  }>
  recent_activities: Array<Activity>
}

export interface Activity {
  id: string
  type: string
  reference: string
  description: string
  amount: number | null
  date: string
  status: string
  causer_name?: string
}

export const fetchDashboardSummary = () =>
  apiClient.get<DashboardSummary>('/v1/dashboard/summary')

export const fetchActivities = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<Activity>>('/v1/activities', { params })

// ── Notifications ─────────────────────────────────────────────────────────────
export interface Notification {
  id: string
  type: string
  title: string
  body: string | null
  related_model_type: string | null
  related_model_id: string | null
  is_read: boolean
  created_at: string
}

export const fetchUnreadCount = () =>
  apiClient.get<{ data: { count: number } }>('/v1/notifications/unread-count')

export const fetchNotifications = () =>
  apiClient.get<{ data: Notification[] }>('/v1/notifications')

export const markNotificationRead = (id: string) =>
  apiClient.post(`/v1/notifications/${id}/read`)

// ── Fiscal Periods ────────────────────────────────────────────────────────────
export interface FiscalPeriod {
  id: string
  name: string
  start_date: string
  end_date: string
  status: 'open' | 'closed'
  has_related_data?: boolean
}

export const fetchFiscalPeriods = (params?: Record<string, string | number | boolean>) => {
  const queryParams = { ...params }
  if (queryParams.page === undefined && queryParams.per_page === undefined) {
    queryParams.per_page = -1
  }
  return apiClient.get<PaginatedResponse<FiscalPeriod>>('/v1/settings/fiscal-periods', { params: queryParams })
}

export const createFiscalPeriod = (payload: Omit<FiscalPeriod, 'id' | 'status' | 'has_related_data'>) =>
  apiClient.post<{ data: FiscalPeriod }>('/v1/settings/fiscal-periods', payload)

export const updateFiscalPeriod = (
  id: string,
  payload: Partial<Omit<FiscalPeriod, 'id' | 'status' | 'has_related_data'>>
) => apiClient.patch<{ data: FiscalPeriod }>(`/v1/settings/fiscal-periods/${id}`, payload)

export const closeFiscalPeriod = (id: string) =>
  apiClient.post<{ data: FiscalPeriod }>(`/v1/settings/fiscal-periods/${id}/close`)

export const deleteFiscalPeriod = (id: string) =>
  apiClient.delete(`/v1/settings/fiscal-periods/${id}`)

// ── Tax Settings ──────────────────────────────────────────────────────────────
export type TaxType = 'sales' | 'purchase' | 'both' | 'withholding' | 'exempt' | 'other'

export interface TaxSetting {
  id: string
  name: string
  code?: string | null
  tax_type?: TaxType
  rate_percentage: number
  description?: string | null
  is_active: boolean
}

export type TaxSettingPayload = Omit<TaxSetting, 'id' | 'code'>

export const fetchTaxSettings = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<TaxSetting>>('/v1/settings/tax', { params })

export const createTaxSetting = (payload: TaxSettingPayload) =>
  apiClient.post<{ data: TaxSetting }>('/v1/settings/tax', payload)

export const updateTaxSetting = (id: string, payload: Partial<TaxSettingPayload>) =>
  apiClient.patch<{ data: TaxSetting }>(`/v1/settings/tax/${id}`, payload)

export const deleteTaxSetting = (id: string) =>
  apiClient.delete(`/v1/settings/tax/${id}`)

// ── Sequences ─────────────────────────────────────────────────────────────────
export interface Sequence {
  id: string
  document_type: string
  prefix: string
  suffix: string
  next_number: number
  padding_length: number
  reset_rule: 'never' | 'yearly' | 'monthly'
}

export const fetchSequences = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<Sequence>>('/v1/settings/sequences', { params })

export const previewSequence = (documentType: string) =>
  apiClient.get<{ data: { document_type: string; next_number: string } }>(`/v1/sequences/${documentType}/preview`)

export const updateSequence = (documentType: string, payload: Partial<Sequence>) =>
  apiClient.patch<{ data: Sequence }>(`/v1/settings/sequences/${documentType}`, payload)

// ── Users ─────────────────────────────────────────────────────────────────────
export interface TenantUser {
  id: string
  name: string
  email: string
  role: string
  is_active: boolean
  created_at: string
}

export const fetchUsers = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<TenantUser>>('/v1/settings/users', { params })

export const createUser = (payload: { name: string; email: string; password: string; role: string; company_id?: string | null }) =>
  apiClient.post<{ data: TenantUser }>('/v1/settings/users', payload)

export const updateUser = (id: string, payload: Partial<TenantUser>) =>
  apiClient.patch<{ data: TenantUser }>(`/v1/settings/users/${id}`, payload)

export const deactivateUser = (id: string) =>
  apiClient.post<{ data: TenantUser }>(`/v1/settings/users/${id}/deactivate`)

// ── Companies ────────────────────────────────────────────────────────────────
export interface Company {
  id: string
  code?: string | null
  name: string
  address: string | null
  registration_number: string | null
  tax_number: string | null
  base_currency: string
  phone: string | null
  email: string | null
  website: string | null
  logo_url: string | null
  is_active: boolean
}

export const fetchCompanies = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<Company>>('/v1/settings/companies', { params })

export type CreateCompanyPayload = Omit<Company, 'id' | 'logo_url'> & { logo?: File | null }

export const createCompany = (payload: CreateCompanyPayload) => {
  if (payload.logo) {
    const form = new FormData()
    form.append('name', payload.name)
    if (payload.address) form.append('address', payload.address)
    if (payload.registration_number) form.append('registration_number', payload.registration_number)
    if (payload.tax_number) form.append('tax_number', payload.tax_number)
    if (payload.base_currency) form.append('base_currency', payload.base_currency)
    if (payload.phone) form.append('phone', payload.phone)
    if (payload.email) form.append('email', payload.email)
    if (payload.website) form.append('website', payload.website)
    form.append('is_active', payload.is_active ? '1' : '0')
    form.append('logo', payload.logo)
    return apiClient.post<{ data: Company }>('/v1/settings/companies', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  }
  const { logo: _logo, ...jsonPayload } = payload
  return apiClient.post<{ data: Company }>('/v1/settings/companies', jsonPayload)
}

export const updateCompany = (id: string, payload: Partial<Company>) =>
  apiClient.patch<{ data: Company }>(`/v1/settings/companies/${id}`, payload)

export const uploadCompanyLogo = (id: string, file: File) => {
  const form = new FormData()
  form.append('logo', file)
  return apiClient.post<{ data: Company }>(`/v1/settings/companies/${id}/logo`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export const deleteCompanyLogo = (id: string) =>
  apiClient.delete<{ data: Company }>(`/v1/settings/companies/${id}/logo`)

export const deleteCompany = (id: string) =>
  apiClient.delete(`/v1/settings/companies/${id}`)

// ── Attachments ───────────────────────────────────────────────────────────────
export interface Attachment {
  id: string
  original_filename: string
  mime_type: string
  file_size_bytes: number
  created_at: string
}

export const uploadAttachment = (
  attachableType: string,
  attachableId: string,
  file: File
) => {
  const form = new FormData()
  form.append('file', file)
  form.append('attachable_type', attachableType)
  form.append('attachable_id', String(attachableId))
  return apiClient.post<{ data: Attachment }>('/v1/attachments', form)
}

export const deleteAttachment = (id: string) =>
  apiClient.delete(`/v1/attachments/${id}`)

export const downloadAttachment = async (id: string, filename: string) => {
  const response = await apiClient.get(`/v1/attachments/${id}/download`, {
    responseType: 'blob',
  })
  const url = window.URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export const previewAttachment = async (id: string): Promise<{ blob: Blob; contentType: string }> => {
  const response = await apiClient.get(`/v1/attachments/${id}/preview`, {
    responseType: 'blob',
  })
  return {
    blob: response.data,
    contentType: response.headers['content-type'] || 'application/octet-stream',
  }
}

export const fetchAttachments = (attachableType: string, attachableId: string) =>
  apiClient.get<{ data: Attachment[] }>(
    `/v1/attachments?attachable_type=${attachableType}&attachable_id=${attachableId}`
  )

// ── Accounts — Chart of Accounts ─────────────────────────────────────────────
export interface AccountCategory {
  id: string
  parent_id: string | null
  name: string
  code: string | null
  depth: number
  is_active: boolean
  children?: AccountCategory[]
  accounts?: Account[]
  has_data?: boolean
}

export interface AccountGroup {
  id: string
  name: string
  account_types?: AccountType[]
}

export interface AccountType {
  id: string
  account_group_id: string
  name: string
  account_group?: AccountGroup
}

export interface Account {
  id: string
  account_code: string
  account_name: string
  account_type_id: string
  account_category_id: string
  is_active: boolean
  account_type?: AccountType & { account_group?: AccountGroup }
  account_category?: AccountCategory
  has_data?: boolean
}

export const fetchAccountGroups = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<AccountGroup>>('/v1/accounts/groups', { params })

export const createAccountGroup = (payload: { name: string }) =>
  apiClient.post<{ data: AccountGroup }>('/v1/accounts/groups', payload)

export const updateAccountGroup = (id: string, payload: { name: string }) =>
  apiClient.patch<{ data: AccountGroup }>(`/v1/accounts/groups/${id}`, payload)

export const deleteAccountGroup = (id: string) =>
  apiClient.delete(`/v1/accounts/groups/${id}`)

export const fetchAccountTypes = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<AccountType>>('/v1/accounts/types', { params })

export const createAccountType = (payload: { name: string; account_group_id: string }) =>
  apiClient.post<{ data: AccountType }>('/v1/accounts/types', payload)

export const updateAccountType = (id: string, payload: { name: string; account_group_id: string }) =>
  apiClient.patch<{ data: AccountType }>(`/v1/accounts/types/${id}`, payload)

export const deleteAccountType = (id: string) =>
  apiClient.delete(`/v1/accounts/types/${id}`)

export const fetchAccountCategories = () =>
  apiClient.get<{ data: AccountCategory[] }>('/v1/accounts/categories')

export const fetchNextCategoryCode = (parentId?: string | null) =>
  apiClient.get<{ code: string }>('/v1/accounts/categories/next-code', {
    params: parentId ? { parent_id: parentId } : {},
  })

export const createAccountCategory = (payload: { name: string; code?: string; parent_id?: string | null }) =>
  apiClient.post<{ data: AccountCategory }>('/v1/accounts/categories', payload)

export const updateAccountCategory = (id: string, payload: Partial<AccountCategory>) =>
  apiClient.patch<{ data: AccountCategory }>(`/v1/accounts/categories/${id}`, payload)

export const deleteAccountCategory = (id: string) =>
  apiClient.delete(`/v1/accounts/categories/${id}`)

export const fetchAccounts = (params?: Record<string, string | number | boolean>) => {
  const queryParams = { ...params }
  if (queryParams.page === undefined && queryParams.per_page === undefined) {
    queryParams.per_page = -1
  }
  return apiClient.get<PaginatedResponse<Account>>('/v1/accounts', { params: queryParams })
}

export const fetchNextAccountCode = (categoryId: string) =>
  apiClient.get<{ code: string }>('/v1/accounts/next-code', { params: { category_id: categoryId } })

export const createAccount = (payload: { account_code?: string; account_name: string; account_category_id: string; is_active?: boolean }) =>
  apiClient.post<Account>('/v1/accounts', payload)

export const updateAccount = (id: string, payload: Partial<Account>) =>
  apiClient.patch<Account>(`/v1/accounts/${id}`, payload)

export const deleteAccount = (id: string) =>
  apiClient.delete(`/v1/accounts/${id}`)

// ── Accounts — Journal Vouchers ───────────────────────────────────────────────
export interface JournalVoucherLine {
  id?: string
  journal_voucher_id?: string
  account_id: string
  cost_center_id?: string | null
  debit_amount: number
  credit_amount: number
  line_narration?: string
  account?: Account
  cost_center?: CostCenter
  journal_voucher?: JournalVoucher
  journalVoucher?: JournalVoucher
}

export interface JournalVoucher {
  id: string
  voucher_number: string
  voucher_type: string
  voucher_date: string
  fiscal_period_id: string
  reference?: string
  narration?: string
  approval_status: string
  posting_status: string
  is_auto_generated: boolean
  is_reversed?: boolean
  reversal_voucher_id?: string
  reversed_voucher_id?: string
  reversal_reason?: string
  reversed_at?: string
  reversed_by?: string
  created_by: string
  posted_by?: string
  posted_at?: string
  created_at: string
  lines?: JournalVoucherLine[]
  fiscal_period?: { id: string; name: string }
  reversal_voucher?: JournalVoucher
  reversed_voucher?: JournalVoucher
  reversed_by_user?: { id: string; name: string }
}

export const VOUCHER_TYPE_LABELS: Record<string, string> = {
  general: 'General Journal',
  cash_receipt: 'Cash Receipt',
  cash_payment: 'Cash Payment',
  bank_receipt: 'Bank Receipt',
  bank_payment: 'Bank Payment',
}

export interface PaginatedResponse<T> {
  data: T[]
  current_page: number
  per_page: number
  total: number
  last_page: number
}

export const fetchJournalVouchers = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<JournalVoucher>>('/v1/accounts/journal-vouchers', { params })

export const fetchJournalVoucher = (id: string) =>
  apiClient.get<{ data: JournalVoucher }>(`/v1/accounts/journal-vouchers/${id}`)

export const createJournalVoucher = (payload: {
  voucher_type?: string
  voucher_date: string
  fiscal_period_id: string
  reference?: string
  narration?: string
  lines: JournalVoucherLine[]
}) => apiClient.post<{ data: JournalVoucher }>('/v1/accounts/journal-vouchers', payload)

export const updateJournalVoucher = (id: string, payload: Partial<Parameters<typeof createJournalVoucher>[0]>) =>
  apiClient.patch<{ data: JournalVoucher }>(`/v1/accounts/journal-vouchers/${id}`, payload)

export const deleteJournalVoucher = (id: string) =>
  apiClient.delete(`/v1/accounts/journal-vouchers/${id}`)

export const submitJournalVoucherForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/accounts/journal-vouchers/${id}/submit-for-approval`, { comments })

export const approveJournalVoucher = (id: string, comments?: string) =>
  apiClient.post(`/v1/accounts/journal-vouchers/${id}/approve`, { comments })

export const rejectJournalVoucher = (id: string, comments?: string) =>
  apiClient.post(`/v1/accounts/journal-vouchers/${id}/reject`, { comments })

export const postJournalVoucher = (id: string) =>
  apiClient.post(`/v1/accounts/journal-vouchers/${id}/post`)

export const unpostJournalVoucher = (id: string) =>
  apiClient.post<{ data: JournalVoucher; message: string }>(`/v1/accounts/journal-vouchers/${id}/unpost`)

export const reverseJournalVoucher = (
  id: string,
  payload: { reversal_date: string; fiscal_period_id: string; reason: string }
) =>
  apiClient.post<{
    message: string
    data: {
      original_voucher: JournalVoucher
      reversal_voucher: JournalVoucher
    }
  }>(`/v1/accounts/journal-vouchers/${id}/reverse`, payload)

// ── Accounts — Reports ────────────────────────────────────────────────────────
export const fetchGeneralLedger = (params?: { account_id?: string; date_from?: string; date_to?: string; page?: number; per_page?: number }) =>
  apiClient.get('/v1/accounts/reports/general-ledger', { params })

export const fetchTrialBalance = (params?: { fiscal_period_id?: string; date_from?: string; date_to?: string }) =>
  apiClient.get('/v1/accounts/reports/trial-balance', { params })

export const fetchProfitAndLoss = (params?: { date_from?: string; date_to?: string; fiscal_period_id?: string }) =>
  apiClient.get<{
    revenue: { sales: number; other: number; total: number }
    cogs: number
    gross_profit: number
    operating_expenses: number
    operating_profit: number
    financial_expenses: number
    net_profit: number
    details: any[]
  }>('/v1/accounts/reports/profit-and-loss', { params })

export const fetchBalanceSheet = (params?: { as_of_date?: string; fiscal_period_id?: string }) =>
  apiClient.get<{
    assets: { current: any[]; non_current: any[]; total: number }
    liabilities: { current: any[]; non_current: any[]; total: number }
    equity: { items: any[]; net_profit: number; total: number }
    is_balanced: boolean
  }>('/v1/accounts/reports/balance-sheet', { params })

export const fetchCashFlow = (params?: { date_from?: string; date_to?: string }) =>
  apiClient.get<{
    operating_activities: {
      net_profit: number
      depreciation_adj: number
      ar_change: number
      inventory_change: number
      ap_change: number
      net_operating_cash: number
    }
    investing_activities: {
      ppe_movements: number
      net_investing_cash: number
    }
    financing_activities: {
      loan_movements: number
      net_financing_cash: number
    }
    net_cash_increase: number
  }>('/v1/accounts/reports/cash-flow', { params })

export const fetchEquityChanges = (params?: { date_from?: string; date_to?: string }) =>
  apiClient.get<{
    opening_balance: number
    share_capital_issued: number
    net_profit_for_period: number
    dividends_drawings: number
    closing_balance: number
  }>('/v1/accounts/reports/equity-changes', { params })

export const fetchCustomerStatement = (params?: { customer_id?: string; date_from?: string; date_to?: string }) =>
  apiClient.get('/v1/accounts/reports/customer-statement', { params })

// ── Sales — Customers (for customer statement selector) ───────────────────────
export interface Customer {
  id: string
  customer_code: string
  name: string
  is_active: boolean
}

export const fetchCustomers = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<{ data: Customer[] }>('/v1/sales/customers', { params })

// ── Inventory — Master Data ───────────────────────────────────────────────────
export interface UnitOfMeasure {
  id: string
  name: string
  abbreviation: string
  is_active: boolean
}

export interface ItemCategory {
  id: string
  name: string
  parent_category_id: string | null
  description: string | null
  parent?: ItemCategory | null
  items_count?: number
  created_at?: string
}

export interface ItemVariant {
  id?: string
  variant_name: string
  variant_attributes: Record<string, string> | null
  item_code_suffix: string | null
  is_active: boolean
}

export interface ItemBundleComponent {
  id?: string
  component_item_id: string
  component_quantity: number
  component_item?: Item
}

export interface ItemType {
  id: string
  company_id?: string
  name: string
  code: string
  nature: 'stock' | 'non_stock' | 'service' | 'bundle'
  is_stock_tracked?: boolean
  description?: string | null
  is_active: boolean
  is_system?: boolean
  items_count?: number
  created_at?: string
  updated_at?: string
}

export interface ItemUom {
  id?: string
  uom_tier: 'second' | 'third' | 'fourth'
  unit_of_measure_id: string
  conversion_ratio: number
  unit_of_measure?: UnitOfMeasure
}

export interface Item {
  id: string
  item_code: string
  item_name: string
  image_path?: string | null
  image_url?: string | null
  item_type: 'stock' | 'non_stock' | 'service' | 'bundle' | string
  is_stock_tracked?: boolean
  category_id: string | null
  base_unit_of_measure_id: string
  reorder_level: number
  max_purchase_price?: number | null
  min_sales_price?: number | null
  costing_method?: 'weighted_average' | 'fifo' | 'lifo' | string
  inventory_account_id?: string | null
  expense_account_id?: string | null
  sales_account_id?: string | null
  sales_return_account_id?: string | null
  cogs_account_id?: string | null
  inventory_account?: { id: string; account_code: string; account_name: string } | null
  expense_account?: { id: string; account_code: string; account_name: string } | null
  sales_account?: { id: string; account_code: string; account_name: string } | null
  sales_return_account?: { id: string; account_code: string; account_name: string } | null
  cogs_account?: { id: string; account_code: string; account_name: string } | null
  stock_quantity?: number | null
  warehouse_stock?: Array<{
    warehouse_id: string
    warehouse_name: string
    warehouse_code: string
    balance: number
  }>
  is_batch_tracked: boolean
  is_serial_tracked: boolean
  is_expiry_tracked: boolean
  is_active: boolean
  is_blocked?: boolean
  hs_code?: string | null
  registration_number?: string | null
  category?: ItemCategory
  base_uom?: UnitOfMeasure
  uoms?: ItemUom[]
  variants?: ItemVariant[]
  bundle_components?: ItemBundleComponent[]
}

export interface Warehouse {
  id: string
  warehouse_code: string
  warehouse_name: string
  location_description: string | null
  manager_id?: string | null
  manager_name?: string | null
  contact_number?: string | null
  contact_email?: string | null
  manager?: TenantUser | null
  is_active: boolean
}

export const fetchUoms = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<UnitOfMeasure>>('/v1/inventory/uoms', { params })

export const createUom = (payload: { name: string; abbreviation: string; is_active?: boolean }) =>
  apiClient.post<{ data: UnitOfMeasure }>('/v1/inventory/uoms', payload)

export const updateUom = (id: string, payload: Partial<UnitOfMeasure>) =>
  apiClient.patch<{ data: UnitOfMeasure }>(`/v1/inventory/uoms/${id}`, payload)

export const deleteUom = (id: string) =>
  apiClient.delete(`/v1/inventory/uoms/${id}`)

export const fetchItemCategories = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<ItemCategory>>('/v1/inventory/item-categories', { params })

export const createInventoryCategory = (payload: { name: string; parent_category_id?: string | null; description?: string | null }) =>
  apiClient.post<{ data: ItemCategory }>('/v1/inventory/item-categories', payload)

export const updateInventoryCategory = (id: string, payload: Partial<ItemCategory>) =>
  apiClient.patch<{ data: ItemCategory }>(`/v1/inventory/item-categories/${id}`, payload)

export const deleteInventoryCategory = (id: string) =>
  apiClient.delete(`/v1/inventory/item-categories/${id}`)

export const fetchItemTypes = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<ItemType>>('/v1/inventory/item-types', { params })

export const createItemType = (payload: {
  name: string
  code?: string
  nature: 'stock' | 'non_stock' | 'service' | 'bundle'
  is_stock_tracked?: boolean
  description?: string | null
  is_active?: boolean
}) =>
  apiClient.post<{ data: ItemType }>('/v1/inventory/item-types', payload)

export const updateItemType = (id: string, payload: Partial<ItemType>) =>
  apiClient.patch<{ data: ItemType }>(`/v1/inventory/item-types/${id}`, payload)

export const deleteItemType = (id: string) =>
  apiClient.delete(`/v1/inventory/item-types/${id}`)

export const fetchProductCategories = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<ItemCategory>>('/v1/settings/product-categories', { params })

export const createItemCategory = (payload: Omit<ItemCategory, 'id'>) =>
  apiClient.post<{ data: ItemCategory }>('/v1/settings/product-categories', payload)

export const updateItemCategory = (id: string, payload: Partial<ItemCategory>) =>
  apiClient.patch<{ data: ItemCategory }>(`/v1/settings/product-categories/${id}`, payload)

export const deleteItemCategory = (id: string) =>
  apiClient.delete(`/v1/settings/product-categories/${id}`)

export const fetchItems = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<Item>>('/v1/inventory/items', { params })

export const fetchNextItemCode = (itemType: string = 'stock') =>
  apiClient.get<{ code: string }>('/v1/inventory/items/next-code', { params: { item_type: itemType } })

export const fetchItem = (id: string) =>
  apiClient.get<{ data: Item }>(`/v1/inventory/items/${id}`)

export const createItem = (payload: Record<string, unknown>) =>
  apiClient.post<{ data: Item }>('/v1/inventory/items', payload)

export const updateItem = (id: string, payload: Record<string, unknown>) =>
  apiClient.patch<{ data: Item }>(`/v1/inventory/items/${id}`, payload)

export const deleteItem = (id: string) =>
  apiClient.delete(`/v1/inventory/items/${id}`)

export const bulkItemAction = (action: 'deactivate' | 'activate' | 'block' | 'unblock' | 'delete', ids: string[]) =>
  apiClient.post<{ processed: number; skipped: number }>('/v1/inventory/items/bulk-action', { action, ids })

export const uploadItemImage = (id: string, file: File) => {
  const form = new FormData()
  form.append('image', file)
  return apiClient.post<{ data: Item }>(`/v1/inventory/items/${id}/image`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export const deleteItemImage = (id: string) =>
  apiClient.delete<{ data: Item }>(`/v1/inventory/items/${id}/image`)

export const fetchWarehouses = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<Warehouse>>('/v1/inventory/warehouses', { params })

export const createWarehouse = (payload: Omit<Warehouse, 'id'>) =>
  apiClient.post<{ data: Warehouse }>('/v1/inventory/warehouses', payload)

export const updateWarehouse = (id: string, payload: Partial<Omit<Warehouse, 'id'>>) =>
  apiClient.patch<{ data: Warehouse }>(`/v1/inventory/warehouses/${id}`, payload)

// ── Inventory — Stock Transactions ───────────────────────────────────────────
export interface GoodsReceiptLine {
  id?: string
  purchase_order_line_id?: string | null
  item_id: string
  quantity: number
  accepted_quantity?: number | null
  rejected_quantity?: number | null
  qc_status?: string | null
  qc_notes?: string | null
  unit_cost: number
  batch_id?: string | null
  serial_number_id?: string | null
  item?: Item
}

export interface GoodsReceipt {
  id: string
  grn_number: string
  purchase_order_id?: string | null
  warehouse_id: string
  receipt_date: string
  reference: string | null
  approval_status: string
  posting_status: string
  created_by: string
  created_at: string
  warehouse?: Warehouse
  purchase_order?: { id: string; po_number: string } | null
  lines?: GoodsReceiptLine[]
}

export interface GoodsIssueLine {
  id?: string
  item_id: string
  quantity: number
  batch_id?: string | null
  serial_number_id?: string | null
  item?: Item
}

export interface GoodsIssue {
  id: string
  issue_number: string
  warehouse_id: string
  issue_date: string
  purpose: string | null
  approval_status: string
  posting_status: string
  created_by: string
  created_at: string
  warehouse?: Warehouse
  lines?: GoodsIssueLine[]
}

export interface StockTransferLine {
  id?: string
  item_id: string
  quantity: number
  batch_id?: string | null
  serial_number_id?: string | null
  item?: Item
}

export interface StockTransfer {
  id: string
  transfer_number: string
  from_warehouse_id: string
  to_warehouse_id: string
  transfer_date: string
  approval_status: string
  posting_status: string
  created_by: string
  created_at: string
  from_warehouse?: Warehouse
  to_warehouse?: Warehouse
  lines?: StockTransferLine[]
}

// Goods Receipts
export const fetchGoodsReceipts = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<GoodsReceipt>>('/v1/inventory/goods-receipts', { params })

export const fetchGoodsReceipt = (id: string) =>
  apiClient.get<{ data: GoodsReceipt }>(`/v1/inventory/goods-receipts/${id}`)

export const createGoodsReceipt = (payload: { warehouse_id: string; receipt_date: string; reference?: string; purchase_order_id?: string | null; lines: GoodsReceiptLine[] }) =>
  apiClient.post<{ data: GoodsReceipt }>('/v1/inventory/goods-receipts', payload)

export const submitGoodsReceiptForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/goods-receipts/${id}/submit-for-approval`, { comments })

export const approveGoodsReceipt = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/goods-receipts/${id}/approve`, { comments })

export const rejectGoodsReceipt = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/goods-receipts/${id}/reject`, { comments })

export const postGoodsReceipt = (id: string) =>
  apiClient.post(`/v1/inventory/goods-receipts/${id}/post`)

// Goods Issues
export const fetchGoodsIssues = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<GoodsIssue>>('/v1/inventory/goods-issues', { params })

export const fetchGoodsIssue = (id: string) =>
  apiClient.get<{ data: GoodsIssue }>(`/v1/inventory/goods-issues/${id}`)

export const createGoodsIssue = (payload: { warehouse_id: string; issue_date: string; purpose?: string; lines: GoodsIssueLine[] }) =>
  apiClient.post<{ data: GoodsIssue }>('/v1/inventory/goods-issues', payload)

export const submitGoodsIssueForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/goods-issues/${id}/submit-for-approval`, { comments })

export const approveGoodsIssue = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/goods-issues/${id}/approve`, { comments })

export const rejectGoodsIssue = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/goods-issues/${id}/reject`, { comments })

export const postGoodsIssue = (id: string) =>
  apiClient.post(`/v1/inventory/goods-issues/${id}/post`)

// Stock Transfers
export const fetchStockTransfers = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<StockTransfer>>('/v1/inventory/stock-transfers', { params })

export const fetchStockTransfer = (id: string) =>
  apiClient.get<{ data: StockTransfer }>(`/v1/inventory/stock-transfers/${id}`)

export const createStockTransfer = (payload: { from_warehouse_id: string; to_warehouse_id: string; transfer_date: string; lines: StockTransferLine[] }) =>
  apiClient.post<{ data: StockTransfer }>('/v1/inventory/stock-transfers', payload)

export const submitStockTransferForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/stock-transfers/${id}/submit-for-approval`, { comments })

export const approveStockTransfer = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/stock-transfers/${id}/approve`, { comments })

export const rejectStockTransfer = (id: string, comments?: string) =>
  apiClient.post(`/v1/inventory/stock-transfers/${id}/reject`, { comments })

export const postStockTransfer = (id: string) =>
  apiClient.post(`/v1/inventory/stock-transfers/${id}/post`)

// ── Inventory — Reports ───────────────────────────────────────────────────────
export const fetchStockBalance = (params?: { item_id?: string; warehouse_id?: string; page?: number }) =>
  apiClient.get<PaginatedResponse<any>>('/v1/inventory/reports/stock-balance', { params })

export const fetchStockLedger = (params: { item_id: string; date_from: string; date_to: string; page?: number }) =>
  apiClient.get('/v1/inventory/reports/stock-ledger', { params })

// ── Sales — Full Customer type ────────────────────────────────────────────────
export interface CustomerCategory {
  id: string
  code?: string | null
  name: string
}

export interface CustomerGroup {
  id: string
  name: string
}

export interface CustomerDiscountPolicy {
  id?: string
  item_id: string | null
  item_category_id: string | null
  discount_percent: number
  is_active?: boolean
  item?: { id: string; item_code: string; name: string } | null
  item_category?: { id: string; name: string } | null
}

export interface CustomerFull {
  id: string
  customer_code: string
  name: string
  contact_person?: string | null
  contact_number?: string | null
  region?: string | null
  country?: string | null
  customer_category_id: string | null
  customer_group_id: string | null
  tax_number: string | null
  credit_limit: number
  payment_terms_days: number
  assigned_salesperson_id: string | null
  ledger_account_id?: string | null
  contra_account_id?: string | null
  is_vendor?: boolean
  linked_supplier_id?: string | null
  price_list_id?: string | null
  default_warehouse_id?: string | null
  is_active: boolean
  category?: CustomerCategory
  group?: CustomerGroup
  salesperson?: TenantUser
  ledger_account?: Account | null
  contra_account?: Account | null
  price_list?: { id: string; name: string } | null
  default_warehouse?: { id: string; warehouse_code: string; warehouse_name: string } | null
  discount_policies?: CustomerDiscountPolicy[]
}

export const fetchCustomerCategories = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<CustomerCategory>>('/v1/settings/customer-categories', { params })

export const createCustomerCategory = (payload: Omit<CustomerCategory, 'id'>) =>
  apiClient.post<{ data: CustomerCategory }>('/v1/settings/customer-categories', payload)

export const updateCustomerCategory = (id: string, payload: Partial<CustomerCategory>) =>
  apiClient.patch<{ data: CustomerCategory }>(`/v1/settings/customer-categories/${id}`, payload)

export const deleteCustomerCategory = (id: string) =>
  apiClient.delete(`/v1/settings/customer-categories/${id}`)

export const fetchCustomerGroups = () =>
  apiClient.get<{ data: CustomerGroup[] }>('/v1/sales/customer-groups')

export const fetchCustomersFull = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<CustomerFull>>('/v1/sales/customers', { params })

export const fetchCustomerFull = (id: string) =>
  apiClient.get<{ data: CustomerFull }>(`/v1/sales/customers/${id}`)

export const createCustomer = (payload: Omit<CustomerFull, 'id' | 'customer_category' | 'customer_group' | 'assigned_salesperson'>) =>
  apiClient.post<{ data: CustomerFull }>('/v1/sales/customers', payload)

export const updateCustomer = (id: string, payload: Partial<Omit<CustomerFull, 'id' | 'customer_category' | 'customer_group' | 'assigned_salesperson'>>) =>
  apiClient.patch<{ data: CustomerFull }>(`/v1/sales/customers/${id}`, payload)

// ── Sales — Price Lists ───────────────────────────────────────────────────────
export interface PriceListItem {
  id?: string
  price_list_id?: string
  item_id: string
  unit_price: number
  discount_percentage: number
  item?: Item
}

export interface PriceList {
  id: string
  name: string
  currency: string
  valid_from: string | null
  valid_to: string | null
  is_active: boolean
  items?: PriceListItem[]
}

export const fetchPriceLists = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<PriceList>>('/v1/sales/price-lists', { params })

export const fetchPriceList = (id: string) =>
  apiClient.get<{ data: PriceList }>(`/v1/sales/price-lists/${id}`)

export const createPriceList = (payload: Omit<PriceList, 'id' | 'items'> & { items?: Omit<PriceListItem, 'id' | 'price_list_id' | 'item'>[] }) =>
  apiClient.post<{ data: PriceList }>('/v1/sales/price-lists', payload)

export const updatePriceList = (id: string, payload: Partial<Parameters<typeof createPriceList>[0]>) =>
  apiClient.patch<{ data: PriceList }>(`/v1/sales/price-lists/${id}`, payload)

// ── Sales — Quotations ────────────────────────────────────────────────────────
export interface QuotationLine {
  id?: string
  item_id: string
  description: string | null
  quantity: number
  unit_of_measure_id: string
  unit_price: number
  discount_percentage: number
  tax_amount: number
  line_total: number
  item?: Item
}

export interface Quotation {
  id: string
  quotation_number: string
  customer_id: string
  quotation_date: string
  valid_until: string | null
  price_list_id: string | null
  salesperson_id: string | null
  terms: string | null
  approval_status: string
  status: string
  created_by: string
  created_at: string
  customer?: CustomerFull
  lines?: QuotationLine[]
}

export const fetchQuotations = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<Quotation>>('/v1/sales/quotations', { params })

export const fetchQuotation = (id: string) =>
  apiClient.get<{ data: Quotation }>(`/v1/sales/quotations/${id}`)

export const createQuotation = (payload: {
  customer_id: string; quotation_date: string; valid_until?: string | null
  price_list_id?: string | null; salesperson_id?: string | null; terms?: string | null
  lines: Omit<QuotationLine, 'id' | 'item'>[]
}) => apiClient.post<{ data: Quotation }>('/v1/sales/quotations', payload)

export const updateQuotation = (id: string, payload: Partial<Parameters<typeof createQuotation>[0]>) =>
  apiClient.patch<{ data: Quotation }>(`/v1/sales/quotations/${id}`, payload)

export const submitQuotationForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/quotations/${id}/submit-for-approval`, { comments })

export const approveQuotation = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/quotations/${id}/approve`, { comments })

export const rejectQuotation = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/quotations/${id}/reject`, { comments })

export const convertQuotationToOrder = (id: string) =>
  apiClient.post<{ data: SaleOrder }>(`/v1/sales/quotations/${id}/convert-to-order`)

// ── Sales — Sale Orders ───────────────────────────────────────────────────────
export interface SaleOrderLine {
  id?: string
  item_id: string
  description: string | null
  quantity: number
  unit_of_measure_id: string
  unit_price: number
  discount_percentage: number
  tax_amount: number
  line_total: number
  quantity_invoiced: number
  item?: Item
}

export interface SaleOrder {
  id: string
  order_number: string
  source_quotation_id: string | null
  customer_id: string
  order_date: string
  delivery_date: string | null
  price_list_id: string | null
  approval_status: string
  fulfillment_status: string
  posting_status: string
  created_by: string
  created_at: string
  customer?: CustomerFull
  lines?: SaleOrderLine[]
}

export const fetchSaleOrders = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<SaleOrder>>('/v1/sales/orders', { params })

export const fetchSaleOrder = (id: string) =>
  apiClient.get<{ data: SaleOrder }>(`/v1/sales/orders/${id}`)

export const createSaleOrder = (payload: {
  customer_id: string; order_date: string; delivery_date?: string | null
  price_list_id?: string | null; lines: Omit<SaleOrderLine, 'id' | 'item' | 'quantity_invoiced'>[]
}) => apiClient.post<{ data: SaleOrder }>('/v1/sales/orders', payload)

export const updateSaleOrder = (id: string, payload: Partial<Parameters<typeof createSaleOrder>[0]>) =>
  apiClient.patch<{ data: SaleOrder }>(`/v1/sales/orders/${id}`, payload)

export const submitSaleOrderForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/orders/${id}/submit-for-approval`, { comments })

export const approveSaleOrder = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/orders/${id}/approve`, { comments })

export const rejectSaleOrder = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/orders/${id}/reject`, { comments })

// ── Sales — Sale Invoices ─────────────────────────────────────────────────────
export interface SaleInvoiceLine {
  id?: string
  item_id: string
  description: string | null
  quantity: number
  unit_of_measure_id: string
  unit_price: number
  discount_percentage: number
  tax_amount: number
  line_total: number
  item?: Item
}

export interface SaleInvoice {
  id: string
  invoice_number: string
  source_sale_order_id: string | null
  customer_id: string
  invoice_date: string
  due_date: string | null
  fiscal_period_id: string
  tax_rate: number
  discount_amount: number
  subtotal: number
  tax_amount: number
  total_amount: number
  approval_status: string
  posting_status: string
  created_by: string
  posted_by: string | null
  posted_at: string | null
  created_at: string
  customer?: CustomerFull
  fiscal_period?: FiscalPeriod
  lines?: SaleInvoiceLine[]
}

export const fetchSaleInvoices = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<SaleInvoice>>('/v1/sales/invoices', { params })

export const fetchSaleInvoice = (id: string) =>
  apiClient.get<{ data: SaleInvoice }>(`/v1/sales/invoices/${id}`)

export const createSaleInvoice = (payload: {
  source_sale_order_id?: string | null; customer_id: string; invoice_date: string
  due_date?: string | null; fiscal_period_id: string; tax_rate?: number
  discount_amount?: number; lines: Omit<SaleInvoiceLine, 'id' | 'item'>[]
}) => apiClient.post<{ data: SaleInvoice }>('/v1/sales/invoices', payload)

export const updateSaleInvoice = (id: string, payload: Partial<Parameters<typeof createSaleInvoice>[0]>) =>
  apiClient.patch<{ data: SaleInvoice }>(`/v1/sales/invoices/${id}`, payload)

export const submitSaleInvoiceForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/invoices/${id}/submit-for-approval`, { comments })

export const approveSaleInvoice = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/invoices/${id}/approve`, { comments })

export const rejectSaleInvoice = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/invoices/${id}/reject`, { comments })

export const postSaleInvoice = (id: string) =>
  apiClient.post(`/v1/sales/invoices/${id}/post`)

export const unpostSaleInvoice = (id: string) =>
  apiClient.post<{ data: SaleInvoice; message: string }>(`/v1/sales/invoices/${id}/unpost`)

export const downloadInvoicePdf = (id: string) =>
  apiClient.get(`/v1/sales/invoices/${id}/pdf`, { responseType: 'blob' })

// ── Sales — Receipts ──────────────────────────────────────────────────────────
export interface ReceiptAllocation {
  id?: string
  invoice_id: string
  allocated_amount: number
  invoice?: SaleInvoice
}

export interface SaleReceipt {
  id: string
  receipt_number: string
  customer_id: string
  receipt_date: string
  amount_received: number
  payment_method: string
  reference: string | null
  posting_status: string
  created_by: string
  posted_at: string | null
  created_at: string
  customer?: CustomerFull
  allocations?: ReceiptAllocation[]
}

export const fetchSaleReceipts = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<SaleReceipt>>('/v1/sales/receipts', { params })

export const fetchSaleReceipt = (id: string) =>
  apiClient.get<{ data: SaleReceipt }>(`/v1/sales/receipts/${id}`)

export const createSaleReceipt = (payload: {
  customer_id: string; receipt_date: string; amount_received: number
  payment_method: string; reference?: string | null
  allocations?: { invoice_id: string; allocated_amount: number }[]
}) => apiClient.post<{ data: SaleReceipt }>('/v1/sales/receipts', payload)

export const postSaleReceipt = (id: string) =>
  apiClient.post(`/v1/sales/receipts/${id}/post`)

export const fetchOutstandingInvoices = (customerId: string) =>
  apiClient.get<{ data: SaleInvoice[] }>(`/v1/sales/customers/${customerId}/outstanding-invoices`)

// ── Sales — Credit Notes ──────────────────────────────────────────────────────
export interface CreditNote {
  id: string
  credit_note_number: string
  source_invoice_id: string
  customer_id: string
  credit_date: string
  reason: string | null
  total_amount: number
  approval_status: string
  posting_status: string
  created_by: string
  posted_at: string | null
  created_at: string
  customer?: CustomerFull
  source_invoice?: SaleInvoice
}

export const fetchCreditNotes = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<CreditNote>>('/v1/sales/credit-notes', { params })

export const fetchCreditNote = (id: string) =>
  apiClient.get<{ data: CreditNote }>(`/v1/sales/credit-notes/${id}`)

export const createCreditNote = (payload: {
  source_invoice_id: string; customer_id: string; credit_date: string
  reason?: string | null; total_amount: number
}) => apiClient.post<{ data: CreditNote }>('/v1/sales/credit-notes', payload)

export const submitCreditNoteForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/credit-notes/${id}/submit-for-approval`, { comments })

export const approveCreditNote = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/credit-notes/${id}/approve`, { comments })

export const rejectCreditNote = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/credit-notes/${id}/reject`, { comments })

export const postCreditNote = (id: string) =>
  apiClient.post(`/v1/sales/credit-notes/${id}/post`)

// ── Sales — Outward Gate Passes ───────────────────────────────────────────────
export interface GatePassLine {
  id?: string
  invoice_line_id: string
  item_id: string
  quantity_dispatched: number
  batch_id: string | null
  serial_number_id: string | null
  item?: Item
}

export interface OutwardGatePass {
  id: string
  gate_pass_number: string
  source_invoice_id: string
  warehouse_id: string
  dispatch_date: string
  vehicle_number: string | null
  driver_name: string | null
  approval_status: string
  status: string
  created_by: string
  created_at: string
  warehouse?: Warehouse
  source_invoice?: SaleInvoice
  lines?: GatePassLine[]
}

export const fetchGatePasses = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<OutwardGatePass>>('/v1/sales/gate-passes', { params })

export const fetchGatePass = (id: string) =>
  apiClient.get<{ data: OutwardGatePass }>(`/v1/sales/gate-passes/${id}`)

export const createGatePass = (payload: {
  source_invoice_id: string; warehouse_id: string; dispatch_date: string
  vehicle_number?: string | null; driver_name?: string | null
  lines: Omit<GatePassLine, 'id' | 'item'>[]
}) => apiClient.post<{ data: OutwardGatePass }>('/v1/sales/gate-passes', payload)

export const submitGatePassForApproval = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/gate-passes/${id}/submit-for-approval`, { comments })

export const approveGatePass = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/gate-passes/${id}/approve`, { comments })

export const rejectGatePass = (id: string, comments?: string) =>
  apiClient.post(`/v1/sales/gate-passes/${id}/reject`, { comments })

export const dispatchGatePass = (id: string) =>
  apiClient.post(`/v1/sales/gate-passes/${id}/dispatch`)

// ── Sales — Reports ───────────────────────────────────────────────────────────
export const fetchSalesRegister = (params: { date_from: string; date_to: string; customer_id?: string; page?: number }) =>
  apiClient.get('/v1/sales/reports/sales-register', { params })

export const fetchReceivablesAging = (params?: { customer_id?: string }) =>
  apiClient.get('/v1/sales/reports/receivables-aging', { params })

// ── Accounts — Suppliers & Payables ───────────────────────────────────────────
export interface SupplierCategory {
  id: string
  code?: string | null
  name: string
  is_active?: boolean
}

export const fetchSupplierCategories = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<SupplierCategory>>('/v1/settings/supplier-categories', { params })

export const createSupplierCategory = (payload: Omit<SupplierCategory, 'id'>) =>
  apiClient.post<{ data: SupplierCategory }>('/v1/settings/supplier-categories', payload)

export const updateSupplierCategory = (id: string, payload: Partial<SupplierCategory>) =>
  apiClient.patch<{ data: SupplierCategory }>(`/v1/settings/supplier-categories/${id}`, payload)

export const deleteSupplierCategory = (id: string) =>
  apiClient.delete(`/v1/settings/supplier-categories/${id}`)

export interface Supplier {
  id: string
  supplier_code: string
  name: string
  supplier_category_id?: string | null
  category?: SupplierCategory
  tax_number?: string
  email?: string
  phone?: string
  address?: string
  default_payable_account_id?: string
  is_active: boolean
  current_balance?: number
  default_payable_account?: Account
}

export interface PurchaseInvoice {
  id: string
  supplier_id: string
  purchase_order_id?: string | null
  goods_receipt_id?: string | null
  invoice_number: string
  invoice_date: string
  due_date: string | null
  currency_code?: string
  exchange_rate?: number
  total_amount: number
  tax_amount: number
  status: string
  posting_status?: string
  posted_at?: string | null
  amount_paid?: number
  balance_due?: number
  journal_voucher_id: string | null
  created_by: string
  supplier?: Supplier
  journal_voucher?: JournalVoucher
  purchaseOrder?: any
  goodsReceipt?: any
  lines?: any[]
  allocations?: SupplierPaymentAllocation[]
}

export interface SupplierPaymentAllocation {
  id: string
  supplier_payment_id: string
  purchase_invoice_id: string
  allocated_amount: number
  invoice?: PurchaseInvoice
}

export interface SupplierPayment {
  id: string
  supplier_id: string
  payment_date: string
  payment_reference: string | null
  amount: number
  bank_account_id: string
  posting_status?: string
  posted_at?: string | null
  journal_voucher_id: string | null
  supplier?: Supplier
  bank_account?: Account
  allocations?: SupplierPaymentAllocation[]
}

export const fetchSuppliers = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<Supplier>>('/v1/accounts/suppliers', { params })

export const fetchNextSupplierCode = () =>
  apiClient.get<{ supplier_code: string }>('/v1/accounts/suppliers/next-code')

export const fetchSupplier = (id: string) =>
  apiClient.get<{ data: Supplier }>(`/v1/accounts/suppliers/${id}`)

export const createSupplier = (payload: Omit<Supplier, 'id' | 'supplier_code' | 'default_payable_account'> & { supplier_code?: string }) =>
  apiClient.post<{ data: Supplier }>('/v1/accounts/suppliers', payload)

export const updateSupplier = (id: string, payload: Partial<Supplier>) =>
  apiClient.patch<{ data: Supplier }>(`/v1/accounts/suppliers/${id}`, payload)

export const deleteSupplier = (id: string) =>
  apiClient.delete(`/v1/accounts/suppliers/${id}`)

export const fetchPurchaseInvoices = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<PurchaseInvoice>>('/v1/accounts/purchase-invoices', { params })

export const fetchNextPurchaseInvoiceNumber = () =>
  apiClient.get<{ invoice_number: string }>('/v1/accounts/purchase-invoices/next-number')

export const fetchPurchaseInvoice = (id: string) =>
  apiClient.get<{ data: PurchaseInvoice }>(`/v1/accounts/purchase-invoices/${id}`)

export const createPurchaseInvoice = (payload: {
  supplier_id: string; invoice_number?: string; invoice_date: string; due_date?: string | null;
  total_amount: number; tax_amount?: number; expense_account_id: string; tax_account_id?: string | null; cost_center_id?: string | null;
}) => apiClient.post<{ data: PurchaseInvoice }>('/v1/accounts/purchase-invoices', payload)

export const updatePurchaseInvoice = (id: string, payload: Partial<Parameters<typeof createPurchaseInvoice>[0]>) =>
  apiClient.patch<{ data: PurchaseInvoice }>(`/v1/accounts/purchase-invoices/${id}`, payload)

export const deletePurchaseInvoice = (id: string) =>
  apiClient.delete(`/v1/accounts/purchase-invoices/${id}`)

export const postPurchaseInvoice = (id: string) =>
  apiClient.post<{ data: PurchaseInvoice; message: string }>(`/v1/accounts/purchase-invoices/${id}/post`)

export const unpostPurchaseInvoice = (id: string) =>
  apiClient.post<{ data: PurchaseInvoice; message: string }>(`/v1/accounts/purchase-invoices/${id}/unpost`)

export const fetchUnpaidPurchaseInvoices = (supplierId: string) =>
  apiClient.get<{ data: PurchaseInvoice[] }>(`/v1/accounts/suppliers/${supplierId}/unpaid-invoices`)

export const fetchSupplierPayments = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<SupplierPayment>>('/v1/accounts/supplier-payments', { params })

export const fetchSupplierPayment = (id: string) =>
  apiClient.get<{ data: SupplierPayment }>(`/v1/accounts/supplier-payments/${id}`)

export const createSupplierPayment = (payload: {
  supplier_id: string; payment_date: string; payment_reference?: string | null;
  amount: number; bank_account_id: string;
  allocations?: Array<{ purchase_invoice_id: string; allocated_amount: number }>;
}) => apiClient.post<{ data: SupplierPayment }>('/v1/accounts/supplier-payments', payload)

export const postSupplierPayment = (id: string) =>
  apiClient.post<{ data: SupplierPayment; message: string }>(`/v1/accounts/supplier-payments/${id}/post`)

// ── Accounts — Supplier Statement ─────────────────────────────────────────────
export interface SupplierStatementRow {
  type: 'invoice' | 'payment'
  reference: string
  date: string
  debit: number
  credit: number
  balance: number
  supplier_id?: string
  supplier_name?: string
  supplier_code?: string
}

export interface SupplierStatementResponse {
  supplier: {
    id: string
    name: string
    supplier_code: string
    email?: string
    phone?: string
  } | null
  opening_balance: number
  total_debit: number
  total_credit: number
  closing_balance: number
  rows: SupplierStatementRow[]
}

export const fetchSupplierStatement = (params?: { supplier_id?: string; date_from?: string; date_to?: string }) =>
  apiClient.get<SupplierStatementResponse>('/v1/accounts/reports/supplier-statement', { params })

// ── Accounts — Cost Centers ───────────────────────────────────────────────────
export interface CostCenter {
  id: string
  code: string
  name: string
  is_active: boolean
}

export const fetchCostCenters = (params?: Record<string, string | number | boolean>) => {
  const queryParams = { ...params }
  if (queryParams.page === undefined && queryParams.per_page === undefined) {
    queryParams.per_page = -1
  }
  return apiClient.get<PaginatedResponse<CostCenter>>('/v1/accounts/cost-centers', { params: queryParams })
}

export const createCostCenter = (payload: Omit<CostCenter, 'id'>) =>
  apiClient.post<{ data: CostCenter }>('/v1/accounts/cost-centers', payload)

export const updateCostCenter = (id: string, payload: Partial<CostCenter>) =>
  apiClient.patch<{ data: CostCenter }>(`/v1/accounts/cost-centers/${id}`, payload)

export const deleteCostCenter = (id: string) =>
  apiClient.delete(`/v1/accounts/cost-centers/${id}`)

// ── Accounts — Bank Reconciliation ───────────────────────────────────────────
export interface BankStatementLine {
  id: string
  bank_statement_id: string
  transaction_date: string
  description: string
  amount: number
  matched_journal_line_id: string | null
  matched_journal_line?: JournalVoucherLine
}

export interface BankStatement {
  id: string
  bank_account_id: string
  start_date: string
  end_date: string
  opening_balance: number
  closing_balance: number
  status: string
  bank_account?: Account
  lines?: BankStatementLine[]
}

export const fetchBankStatements = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<BankStatement>>('/v1/accounts/bank-statements', { params })

export const fetchBankStatement = (id: string) =>
  apiClient.get<{ data: BankStatement }>(`/v1/accounts/bank-statements/${id}`)

export const createBankStatement = (payload: {
  bank_account_id: string; start_date: string; end_date: string;
  opening_balance: number; closing_balance: number;
  lines: Omit<BankStatementLine, 'id' | 'bank_statement_id' | 'matched_journal_line_id'>[];
}) => apiClient.post<{ data: BankStatement }>('/v1/accounts/bank-statements', payload)

export const fetchUnmatchedJournalLines = (bankAccountId: string) =>
  apiClient.get<{ data: JournalVoucherLine[] }>(`/v1/accounts/bank-reconciliation/unmatched/${bankAccountId}`)

export const matchBankStatementLine = (lineId: string, journalLineId: string) =>
  apiClient.post(`/v1/accounts/bank-reconciliation/match/${lineId}`, { journal_line_id: journalLineId })

export const createJournalVoucherForStatementLine = (
  lineId: string,
  payload: {
    offset_account_id: string
    fiscal_period_id?: string
    cost_center_id?: string
    voucher_type?: string
    narration?: string
  }
) =>
  apiClient.post<{
    data: {
      statement_line: BankStatementLine
      journal_voucher: JournalVoucher
    }
    message: string
  }>(`/v1/accounts/bank-reconciliation/lines/${lineId}/create-journal-voucher`, payload)

export const invertBankStatementSigns = (statementId: string) =>
  apiClient.post<{ data: BankStatement; message: string }>(`/v1/accounts/bank-statements/${statementId}/invert-signs`)

// ── Accounts — Budgets ───────────────────────────────────────────────────────
export interface Budget {
  id: string
  fiscal_period_id: string
  account_id: string
  cost_center_id: string | null
  amount: number
  fiscal_period?: FiscalPeriod
  account?: Account
  cost_center?: CostCenter
}

export const fetchBudgets = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<Budget>>('/v1/accounts/budgets', { params })

export const fetchBudgetPerformance = (id: string) =>
  apiClient.get<{ data: any }>(`/v1/accounts/budgets/${id}/performance`)

export const createBudget = (payload: Omit<Budget, 'id' | 'fiscal_period' | 'account' | 'cost_center'>) =>
  apiClient.post<{ data: Budget }>('/v1/accounts/budgets', payload)

export const updateBudget = (id: string, payload: { amount: number }) =>
  apiClient.patch<{ data: Budget }>(`/v1/accounts/budgets/${id}`, payload)

export const deleteBudget = (id: string) =>
  apiClient.delete(`/v1/accounts/budgets/${id}`)

// ── RBAC & Permissions ──────────────────────────────────────────────────────
export interface TenantPermission {
  id: string
  name: string
  display_name: string
  module: string
  group: string
  action: string
  source: string
  description?: string | null
  depends_on?: string[] | null
  is_system: boolean
}

export interface TenantRole {
  id: string
  name: string
  display_name: string
  description?: string | null
  is_system: boolean
  users_count?: number
  permissions_count?: number
  permissions?: TenantPermission[]
  users?: TenantUser[]
}

export interface UserRoleAssignment {
  id: string
  user_id: string
  role_id: string
  company_id?: string | null
  role?: TenantRole
  company?: { id: string; name: string }
}

export interface UserPermissionOverride {
  id: string
  user_id: string
  permission_id: string
  type: 'grant' | 'deny'
  company_id?: string | null
  permission?: TenantPermission
  company?: { id: string; name: string }
}

export interface UserEffectivePermissionsResponse {
  user: TenantUser
  company_id: string | null
  is_admin: boolean
  roles: UserRoleAssignment[]
  permissions: string[]
  overrides: UserPermissionOverride[]
}

export const fetchRoles = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<{ data: TenantRole[] }>('/v1/settings/roles', { params })

export const createRole = (payload: { name: string; display_name: string; description?: string; permissions?: string[] }) =>
  apiClient.post<{ data: TenantRole; message: string }>('/v1/settings/roles', payload)

export const updateRole = (id: string, payload: { name?: string; display_name?: string; description?: string; permissions?: string[] }) =>
  apiClient.patch<{ data: TenantRole; message: string }>(`/v1/settings/roles/${id}`, payload)

export const cloneRole = (id: string, payload: { name: string; display_name: string; description?: string }) =>
  apiClient.post<{ data: TenantRole; message: string }>(`/v1/settings/roles/${id}/clone`, payload)

export const deleteRole = (id: string) =>
  apiClient.delete(`/v1/settings/roles/${id}`)

export const fetchPermissions = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<{ data: TenantPermission[]; grouped: Record<string, TenantPermission[]> }>('/v1/settings/permissions', { params })

export const initializePermissions = () =>
  apiClient.post<{ message: string; permissions: TenantPermission[]; roles: TenantRole[] }>('/v1/settings/permissions/initialize')

export const createCustomPermission = (payload: {
  name: string
  display_name: string
  module: string
  group: string
  action: string
  description?: string
  depends_on?: string[]
}) =>
  apiClient.post<{ data: TenantPermission; message: string }>('/v1/settings/permissions', payload)

export const deleteCustomPermission = (id: string) =>
  apiClient.delete(`/v1/settings/permissions/${id}`)

export const fetchUserEffectivePermissions = (userId: string, companyId?: string | null) =>
  apiClient.get<{ data: UserEffectivePermissionsResponse }>(`/v1/settings/users/${userId}/permissions`, {
    params: companyId ? { company_id: companyId } : undefined,
  })

export const saveUserOverride = (userId: string, payload: { permission_id: string; type: 'grant' | 'deny'; company_id?: string | null }) =>
  apiClient.post<{ data: UserPermissionOverride; message: string }>(`/v1/settings/users/${userId}/permissions/override`, payload)

export const deleteUserOverride = (userId: string, overrideId: string) =>
  apiClient.delete(`/v1/settings/users/${userId}/permissions/override/${overrideId}`)

export const assignUserRoles = (userId: string, roles: Array<{ role_id: string; company_id?: string | null }>) =>
  apiClient.post<{ data: UserRoleAssignment[]; message: string }>(`/v1/settings/users/${userId}/roles`, { roles })

// ── User Invitations & Password Reset ────────────────────────────────────────
export interface UserInvitation {
  id: string
  email: string
  name: string | null
  role: string
  company_id: string | null
  token: string
  invited_by: string | null
  expires_at: string
  accepted_at: string | null
  invite_url?: string
  is_valid?: boolean
  inviter?: { id: string; name: string; email: string }
  company?: { id: string; name: string }
}

export const fetchInvitations = (params?: Record<string, string | number | boolean>) =>
  apiClient.get<PaginatedResponse<UserInvitation>>('/v1/settings/invitations', { params })

export const createInvitation = (payload: { email: string; name?: string; role: string; company_id?: string | null }) =>
  apiClient.post<{ data: UserInvitation; invite_url: string; message: string }>('/v1/settings/invitations', payload)

export const resendInvitation = (id: string) =>
  apiClient.post<{ data: UserInvitation; invite_url: string; message: string }>(`/v1/settings/invitations/${id}/resend`)

export const deleteInvitation = (id: string) =>
  apiClient.delete(`/v1/settings/invitations/${id}`)

export const resetUserPassword = (userId: string, password: string) =>
  apiClient.post<{ message: string }>(`/v1/settings/users/${userId}/reset-password`, { password })

export const fetchPublicInvitation = (token: string) =>
  apiClient.get<{ data: { email: string; name: string | null; role: string; company?: { id: string; name: string }; expires_at: string } }>(
    `/v1/auth/invitations/${token}`
  )

export const acceptPublicInvitation = (
  token: string,
  payload: { name: string; password: string; password_confirmation: string }
) =>
  apiClient.post<{ token: string; user: TenantUser; message: string }>(
    `/v1/auth/invitations/${token}/accept`,
    payload
  )

// ── Subscription ─────────────────────────────────────────────────────────────
export interface TenantSubscriptionInfo {
  subscription: {
    status: string
    tenure: string
    activated_at: string | null
    current_period_starts_at: string | null
    current_period_ends_at: string | null
    days_remaining: number
    is_active: boolean
    is_expired: boolean
    is_expiring_soon: boolean
    plan: {
      code: string
      name: string
      description: string | null
      max_users: number
      features: string[]
    }
  }
  quota: {
    active_users: number
    max_users: number
    available: number
    percentage: number
  }
  history: Array<{
    id: string
    action: string
    tenure: string
    period_start: string | null
    period_end: string | null
    amount_paid: number
    currency: string
    payment_method: string
    payment_reference: string | null
    notes: string | null
    created_at: string
  }>
}

export const fetchSubscription = () =>
  apiClient.get<{ data: TenantSubscriptionInfo }>('/v1/settings/subscription')


