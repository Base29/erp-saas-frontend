import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Upload, Eye, Trash2 } from 'lucide-react'
import BulkImportModal from '@/components/import/BulkImportModal'
import {
  fetchCustomersFull, fetchCustomerCategories, fetchCustomerGroups, fetchUsers,
  fetchAccounts, fetchPriceLists, fetchWarehouses, fetchItems, fetchProductCategories,
  createCustomer, updateCustomer, previewSequence,
  type CustomerFull, type CustomerCategory, type CustomerGroup, type TenantUser, type Account,
} from '@/api/tenant'
import DataTable from '@/components/DataTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import AccountCombobox from '@/components/accounts/AccountCombobox'
import { useAuthStore } from '@/store/authStore'
import { canWrite } from '@/utils/permissions'
import { formatCurrency, getActiveCurrency } from '@/utils/format'
import type { ColumnDef } from '@tanstack/react-table'

const discountPolicySchema = z.object({
  item_id: z.string().nullable().default(null),
  item_category_id: z.string().nullable().default(null),
  discount_percent: z.coerce.number().min(0).max(100).default(0),
  is_active: z.boolean().default(true),
})

const schema = z.object({
  customer_code: z.string().max(50, 'Max 50 characters').optional().default(''),
  name: z.string().min(1, 'Required'),
  contact_person: z.string().nullable().optional().default(null),
  contact_number: z.string().nullable().optional().default(null),
  region: z.string().nullable().optional().default(null),
  country: z.string().nullable().optional().default(null),
  customer_category_id: z.string().nullable().default(null),
  customer_group_id: z.string().nullable().default(null),
  tax_number: z.string().nullable().default(null),
  credit_limit: z.coerce.number().min(0).default(0),
  payment_terms_days: z.coerce.number().int().min(0).default(30),
  assigned_salesperson_id: z.string().nullable().default(null),
  ledger_account_id: z.string().nullable().optional().default(null),
  contra_account_id: z.string().nullable().optional().default(null),
  auto_create_ledger: z.boolean().optional().default(false),
  is_vendor: z.boolean().optional().default(false),
  price_list_id: z.string().nullable().optional().default(null),
  default_warehouse_id: z.string().nullable().optional().default(null),
  is_active: z.boolean().default(true),
  discount_policies: z.array(discountPolicySchema).optional().default([]),
})

type FormValues = z.infer<typeof schema>

export default function CustomersPage() {
  const qc = useQueryClient()
  const role = useAuthStore((s) => s.role)
  const canEdit = canWrite(role, 'sales')

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [viewCustomer, setViewCustomer] = useState<CustomerFull | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [editing, setEditing] = useState<CustomerFull | null>(null)

  const queryParams: Record<string, string | number | boolean> = { page }
  if (search.trim()) queryParams.search = search.trim()
  if (categoryId && categoryId !== '__all__') queryParams.customer_category_id = categoryId
  if (status && status !== '__all__') queryParams.is_active = status === 'active'

  const { data, isLoading } = useQuery({
    queryKey: ['customers', queryParams],
    queryFn: () => fetchCustomersFull(queryParams).then((r) => r.data),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['customer-categories'],
    queryFn: () => fetchCustomerCategories({ per_page: 500 }).then((r) => r.data.data ?? r.data),
  })

  const { data: groups = [] } = useQuery({
    queryKey: ['customer-groups'],
    queryFn: () => fetchCustomerGroups().then((r) => r.data.data ?? r.data),
  })

  const { data: users = [] } = useQuery({
    queryKey: ['tenant-users', 'sales_person'],
    queryFn: () => fetchUsers({ role: 'sales_person', is_active: 1, per_page: 500 }).then((r) => r.data.data ?? r.data).catch(() => []),
  })

  const { data: accountsData } = useQuery({
    queryKey: ['accounts-all'],
    queryFn: () => fetchAccounts({ per_page: -1 }).then((r) => r.data),
    enabled: open,
  })
  const accounts: Account[] = Array.isArray(accountsData)
    ? accountsData
    : ((accountsData as { data?: Account[] } | undefined)?.data ?? [])

  const { data: priceLists = [] } = useQuery({
    queryKey: ['price-lists-all'],
    queryFn: () => fetchPriceLists({ per_page: 500 }).then((r) => r.data.data ?? r.data).catch(() => []),
    enabled: open,
  })

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses-all'],
    queryFn: () => fetchWarehouses({ is_active: 1, per_page: 500 }).then((r) => r.data.data ?? r.data).catch(() => []),
    enabled: open,
  })

  const { data: items = [] } = useQuery({
    queryKey: ['items-all-dropdown'],
    queryFn: () => fetchItems({ per_page: 500 }).then((r) => r.data.data ?? r.data).catch(() => []),
    enabled: open,
  })

  const { data: itemCategories = [] } = useQuery({
    queryKey: ['product-categories-all'],
    queryFn: () => fetchProductCategories({ per_page: 500 }).then((r) => r.data.data ?? r.data).catch(() => []),
    enabled: open,
  })

  const { data: nextCodePreview } = useQuery({
    queryKey: ['sequence-preview', 'customer'],
    queryFn: () => previewSequence('customer').then((r) => r.data.data.next_number),
    enabled: open && !editing,
  })

  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const payload = {
        ...v,
        contact_person: v.contact_person || null,
        contact_number: v.contact_number || null,
        region: v.region || null,
        country: v.country || null,
        customer_category_id: v.customer_category_id || null,
        customer_group_id: v.customer_group_id || null,
        assigned_salesperson_id: v.assigned_salesperson_id || null,
        ledger_account_id: v.ledger_account_id || null,
        contra_account_id: v.contra_account_id || null,
        price_list_id: v.price_list_id || null,
        default_warehouse_id: v.default_warehouse_id || null,
        discount_policies: (v.discount_policies || []).filter((p) => p.item_id || p.item_category_id),
      }
      return editing ? updateCustomer(editing.id, payload) : createCustomer(payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] })
      qc.invalidateQueries({ queryKey: ['suppliers'] })
      qc.invalidateQueries({ queryKey: ['sequence-preview', 'customer'] })
      setOpen(false)
    },
  })

  const { register, control, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) })

  const { fields: policyFields, append: appendPolicy, remove: removePolicy } = useFieldArray({
    control,
    name: 'discount_policies',
  })

  const openCreate = () => {
    setEditing(null)
    reset({
      customer_code: '',
      name: '',
      contact_person: null,
      contact_number: null,
      region: null,
      country: null,
      customer_category_id: null,
      customer_group_id: null,
      tax_number: null,
      credit_limit: 0,
      payment_terms_days: 30,
      assigned_salesperson_id: null,
      ledger_account_id: null,
      contra_account_id: null,
      auto_create_ledger: false,
      is_vendor: false,
      price_list_id: null,
      default_warehouse_id: null,
      is_active: true,
      discount_policies: [],
    })
    setOpen(true)
  }

  const openEdit = (c: CustomerFull) => {
    setEditing(c)
    reset({
      customer_code: c.customer_code,
      name: c.name,
      contact_person: c.contact_person ?? null,
      contact_number: c.contact_number ?? null,
      region: c.region ?? null,
      country: c.country ?? null,
      customer_category_id: c.customer_category_id ? String(c.customer_category_id) : null,
      customer_group_id: c.customer_group_id ? String(c.customer_group_id) : null,
      tax_number: c.tax_number,
      credit_limit: c.credit_limit,
      payment_terms_days: c.payment_terms_days,
      assigned_salesperson_id: c.assigned_salesperson_id ? String(c.assigned_salesperson_id) : null,
      ledger_account_id: c.ledger_account_id ? String(c.ledger_account_id) : null,
      contra_account_id: c.contra_account_id ? String(c.contra_account_id) : null,
      auto_create_ledger: false,
      is_vendor: Boolean(c.is_vendor),
      price_list_id: c.price_list_id ? String(c.price_list_id) : null,
      default_warehouse_id: c.default_warehouse_id ? String(c.default_warehouse_id) : null,
      is_active: c.is_active,
      discount_policies: (c.discount_policies || []).map((p) => ({
        item_id: p.item_id,
        item_category_id: p.item_category_id,
        discount_percent: Number(p.discount_percent),
        is_active: p.is_active ?? true,
      })),
    })
    setOpen(true)
  }

  const columns: ColumnDef<CustomerFull>[] = [
    {
      accessorKey: 'customer_code',
      header: 'Code',
      enableSorting: true,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setViewCustomer(row.original)}
          className="font-mono font-semibold text-primary hover:underline text-left"
        >
          {row.original.customer_code}
        </button>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Name',
      enableSorting: true,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setViewCustomer(row.original)}
          className="font-medium text-foreground hover:text-primary hover:underline text-left flex items-center gap-1.5"
        >
          <span>{row.original.name}</span>
          {row.original.is_vendor && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">Vendor</Badge>
          )}
        </button>
      ),
    },
    { id: 'category', header: 'Category', cell: ({ row }) => row.original.category?.name ?? '—' },
    { id: 'group', header: 'Group', cell: ({ row }) => row.original.group?.name ?? '—' },
    { accessorKey: 'credit_limit', header: 'Credit Limit', cell: ({ row }) => formatCurrency(row.original.credit_limit) },
    { accessorKey: 'payment_terms_days', header: 'Terms (days)' },
    { id: 'status', header: 'Status', cell: ({ row }) => <Badge variant={row.original.is_active ? 'success' : 'secondary'}>{row.original.is_active ? 'Active' : 'Inactive'}</Badge> },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setViewCustomer(row.original)} title="View Customer Details">
            <Eye className="h-3.5 w-3.5" />
          </Button>
          {canEdit && (
            <Button size="sm" variant="ghost" onClick={() => openEdit(row.original)} title="Edit Customer">
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Customers</h1>
          <p className="text-sm text-muted-foreground">Manage customer master data</p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4 mr-1" /> Bulk Upload Customers
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4 mr-1" /> New Customer
            </Button>
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        pagination={data ? { page, per_page: data.per_page, total: data.total } : undefined}
        onPageChange={setPage}
        filterKey="search"
        filterPlaceholder="Search customers by name, code or tax #…"
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        hasActiveFilters={Boolean(search || (categoryId && categoryId !== '__all__') || (status && status !== '__all__'))}
        onClearFilters={() => {
          setSearch('')
          setCategoryId('')
          setStatus('')
          setPage(1)
        }}
        toolbarExtra={
          <div className="flex items-center gap-2">
            <Select
              value={categoryId || '__all__'}
              onValueChange={(val) => {
                setCategoryId(val === '__all__' ? '' : val)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-9 w-40 text-sm">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Categories</SelectItem>
                {(categories as CustomerCategory[]).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={status || '__all__'}
              onValueChange={(val) => {
                setStatus(val === '__all__' ? '' : val)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-9 w-32 text-sm">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      {/* View Customer Details Modal */}
      <Dialog open={Boolean(viewCustomer)} onOpenChange={(o) => { if (!o) setViewCustomer(null) }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="font-mono text-primary">{viewCustomer?.customer_code}</span>
              <span>— {viewCustomer?.name}</span>
              {viewCustomer?.is_vendor && <Badge variant="outline">Customer &amp; Vendor</Badge>}
              <Badge variant={viewCustomer?.is_active ? 'success' : 'secondary'}>
                {viewCustomer?.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          {viewCustomer && (
            <div className="space-y-4 py-2 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border p-3 bg-muted/20">
                <div><span className="text-xs text-muted-foreground block">Category</span>{viewCustomer.category?.name ?? '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Group</span>{viewCustomer.group?.name ?? '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Tax Number</span>{viewCustomer.tax_number || '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Contact Person</span>{viewCustomer.contact_person || '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Contact Number</span>{viewCustomer.contact_number || '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Region / Country</span>{[viewCustomer.region, viewCustomer.country].filter(Boolean).join(', ') || '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Credit Limit</span>{formatCurrency(viewCustomer.credit_limit)}</div>
                <div><span className="text-xs text-muted-foreground block">Payment Terms</span>{viewCustomer.payment_terms_days} days</div>
                <div><span className="text-xs text-muted-foreground block">Assigned Salesperson</span>{viewCustomer.salesperson?.name ?? '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Ledger Account</span>{viewCustomer.ledger_account ? `${viewCustomer.ledger_account.account_code} — ${viewCustomer.ledger_account.account_name}` : '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Contra Account</span>{viewCustomer.contra_account ? `${viewCustomer.contra_account.account_code} — ${viewCustomer.contra_account.account_name}` : '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Price List</span>{viewCustomer.price_list?.name ?? '—'}</div>
                <div><span className="text-xs text-muted-foreground block">Default Warehouse</span>{viewCustomer.default_warehouse ? `${viewCustomer.default_warehouse.warehouse_code} — ${viewCustomer.default_warehouse.warehouse_name}` : '—'}</div>
              </div>

              {viewCustomer.discount_policies && viewCustomer.discount_policies.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">Discount Policies</h4>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left p-2">Scope</th>
                          <th className="text-left p-2">Target</th>
                          <th className="text-right p-2">Discount %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewCustomer.discount_policies.map((p, idx) => (
                          <tr key={idx} className="border-t">
                            <td className="p-2">{p.item_id ? 'Product' : 'Category'}</td>
                            <td className="p-2">{p.item ? `${p.item.item_code} — ${p.item.name}` : (p.item_category?.name ?? '—')}</td>
                            <td className="p-2 text-right font-mono">{Number(p.discount_percent).toFixed(2)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewCustomer(null)}>Close</Button>
            {canEdit && viewCustomer && (
              <Button onClick={() => { const c = viewCustomer; setViewCustomer(null); openEdit(c) }}>
                <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit Customer
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Customer Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Customer' : 'New Customer'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Customer Code</Label>
                <Input
                  value={editing ? editing.customer_code : (nextCodePreview || 'Auto-generated (e.g. CUST-00001)')}
                  readOnly
                  disabled
                  className="bg-muted font-mono cursor-not-allowed"
                />
                {errors.customer_code && <p className="text-xs text-destructive">{errors.customer_code.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Name *</Label>
                <Input {...register('name')} placeholder="Customer name" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Category</Label>
                <Select value={watch('customer_category_id') ?? 'none'} onValueChange={(v) => setValue('customer_category_id', v === 'none' ? null : v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {(categories as CustomerCategory[]).map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Group</Label>
                <Select value={watch('customer_group_id') ?? 'none'} onValueChange={(v) => setValue('customer_group_id', v === 'none' ? null : v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {(groups as CustomerGroup[]).map((g) => <SelectItem key={g.id} value={String(g.id)}>{g.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Contact Person</Label>
                <Input {...register('contact_person')} placeholder="Primary contact name" />
              </div>
              <div className="space-y-1">
                <Label>Contact Number</Label>
                <Input {...register('contact_number')} placeholder="+92 300 0000000" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Region</Label>
                <Input {...register('region')} placeholder="e.g. Sindh / North" />
              </div>
              <div className="space-y-1">
                <Label>Country</Label>
                <Input {...register('country')} placeholder="e.g. Pakistan" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Tax Number</Label>
                <Input {...register('tax_number')} placeholder="NTN / STRN" />
              </div>
              <div className="space-y-1">
                <Label>Credit Limit ({getActiveCurrency()})</Label>
                <Input type="number" step="0.01" {...register('credit_limit')} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Payment Terms (days)</Label>
                <Input type="number" {...register('payment_terms_days')} />
              </div>
              <div className="space-y-1">
                <Label>Assigned Salesperson</Label>
                <Select value={watch('assigned_salesperson_id') ?? 'none'} onValueChange={(v) => setValue('assigned_salesperson_id', v === 'none' ? null : v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {(users as TenantUser[]).map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Price List</Label>
                <Select value={watch('price_list_id') ?? 'none'} onValueChange={(v) => setValue('price_list_id', v === 'none' ? null : v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {(priceLists as Array<{ id: string; name: string }>).map((pl) => (
                      <SelectItem key={pl.id} value={String(pl.id)}>{pl.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Warehouse</Label>
                <Select value={watch('default_warehouse_id') ?? 'none'} onValueChange={(v) => setValue('default_warehouse_id', v === 'none' ? null : v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {(warehouses as Array<{ id: string; warehouse_code: string; warehouse_name: string }>).map((w) => (
                      <SelectItem key={w.id} value={String(w.id)}>{w.warehouse_code} — {w.warehouse_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Customer Ledger Account (COA)</Label>
                <AccountCombobox
                  value={watch('ledger_account_id') || ''}
                  onChange={(val) => setValue('ledger_account_id', val || null)}
                  accounts={accounts}
                  placeholder="Select COA ledger…"
                />
                {!watch('ledger_account_id') && (
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground pt-1 cursor-pointer">
                    <input type="checkbox" className="rounded border" {...register('auto_create_ledger')} />
                    Auto-create AR sub-ledger account in COA
                  </label>
                )}
              </div>
              <div className="space-y-1">
                <Label>Contra Account (Vendor/Offset)</Label>
                <AccountCombobox
                  value={watch('contra_account_id') || ''}
                  onChange={(val) => setValue('contra_account_id', val || null)}
                  accounts={accounts}
                  placeholder="Select contra account…"
                />
              </div>
            </div>

            <div className="space-y-2 border-t pt-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer Discount Policies</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => appendPolicy({ item_id: null, item_category_id: null, discount_percent: 0, is_active: true })}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Policy
                </Button>
              </div>
              {policyFields.map((field, idx) => (
                <div key={field.id} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-5">
                    <Select
                      value={watch(`discount_policies.${idx}.item_id`) ?? 'none'}
                      onValueChange={(v) => {
                        setValue(`discount_policies.${idx}.item_id`, v === 'none' ? null : v)
                        if (v !== 'none') setValue(`discount_policies.${idx}.item_category_id`, null)
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select Product…" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Any / By Category</SelectItem>
                        {(items as Array<{ id: string; item_code: string; item_name: string }>).map((it) => (
                          <SelectItem key={it.id} value={String(it.id)}>{it.item_code} — {it.item_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-4">
                    <Select
                      value={watch(`discount_policies.${idx}.item_category_id`) ?? 'none'}
                      onValueChange={(v) => {
                        setValue(`discount_policies.${idx}.item_category_id`, v === 'none' ? null : v)
                        if (v !== 'none') setValue(`discount_policies.${idx}.item_id`, null)
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Or Category…" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {(itemCategories as Array<{ id: string; name: string }>).map((cat) => (
                          <SelectItem key={cat.id} value={String(cat.id)}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      className="h-8 text-xs"
                      placeholder="%"
                      {...register(`discount_policies.${idx}.discount_percent`)}
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <Button type="button" size="sm" variant="ghost" onClick={() => removePolicy(idx)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-6 pt-1">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="h-4 w-4 rounded border" {...register('is_active')} />
                Active
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="h-4 w-4 rounded border" {...register('is_vendor')} />
                Customer &amp; Vendor (also appear in Purchase transactions)
              </label>
            </div>

            {save.isError && <p className="text-xs text-destructive">Failed to save customer</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting || save.isPending}>{editing ? 'Save' : 'Create'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <BulkImportModal
        open={importOpen}
        onOpenChange={setImportOpen}
        type="customers"
        title="Import Customers"
        description="Upload CSV containing customer master data, contact details, payment terms, and credit limits."
        getExtraOptions={() => ({ default_type: 'customer' })}
        onSuccess={() => qc.invalidateQueries({ queryKey: ['customers'] })}
      />
    </div>
  )
}
