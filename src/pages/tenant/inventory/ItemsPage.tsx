import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, FolderTree, Ruler, Boxes, Eye, Ban, PowerOff, ImageIcon, X } from 'lucide-react'
import {
  fetchItems,
  fetchItem,
  fetchNextItemCode,
  fetchItemCategories,
  fetchUoms,
  fetchItemTypes,
  fetchAccounts,
  fetchWarehouses,
  createItem,
  updateItem,
  bulkItemAction,
  uploadItemImage,
  deleteItemImage,
  type Item,
  type ItemCategory,
  type UnitOfMeasure,
  type ItemType,
  type Account,
  type Warehouse,
} from '@/api/tenant'
import DataTable from '@/components/DataTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import SearchableSelect from '@/components/ui/SearchableSelect'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuthStore } from '@/store/authStore'
import {
  canWrite,
  canManageUoms,
  canManageItemTypes,
  canManageItemCategories,
} from '@/utils/permissions'
import QuickAddUomModal from '@/components/inventory/QuickAddUomModal'
import QuickAddCategoryModal from '@/components/inventory/QuickAddCategoryModal'
import QuickAddTypeModal from '@/components/inventory/QuickAddTypeModal'
import ManageUomsModal from '@/components/inventory/ManageUomsModal'
import ManageCategoriesModal from '@/components/inventory/ManageCategoriesModal'
import ManageItemTypesModal, { DEFAULT_SYSTEM_ITEM_TYPES } from '@/components/inventory/ManageItemTypesModal'
import AccountCombobox from '@/components/accounts/AccountCombobox'
import { formatCurrency } from '@/utils/format'
import type { ColumnDef } from '@tanstack/react-table'

const variantSchema = z.object({
  variant_name: z.string().min(1, 'Required'),
  item_code_suffix: z.string().nullable().default(null),
  is_active: z.boolean().default(true),
})

const bundleSchema = z.object({
  component_item_id: z.string().min(1, 'Required'),
  component_quantity: z.coerce.number().int('Must be a whole number').positive('Must be > 0'),
})

const uomTierSchema = z.object({
  uom_tier: z.enum(['second', 'third', 'fourth']),
  unit_of_measure_id: z.string().nullable().default(null),
  conversion_ratio: z.coerce.number().positive('Must be > 0').default(1),
})

const schema = z.object({
  item_code: z.string().max(50, 'Max 50 characters').optional().default(''),
  item_name: z.string().min(1, 'Required'),
  item_type: z.string().min(1, 'Required'),
  is_stock_tracked: z.boolean().default(true),
  category_id: z.string().nullable().default(null),
  base_unit_of_measure_id: z.string().min(1, 'Required'),
  reorder_level: z.coerce.number().int('Must be a whole number').min(0).default(0),
  max_purchase_price: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().default(null),
  min_sales_price: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().default(null),
  costing_method: z.enum(['weighted_average', 'fifo', 'lifo']).default('weighted_average'),
  inventory_account_id: z.string().nullable().default(null),
  expense_account_id: z.string().nullable().default(null),
  sales_account_id: z.string().nullable().default(null),
  sales_return_account_id: z.string().nullable().default(null),
  cogs_account_id: z.string().nullable().default(null),
  is_batch_tracked: z.boolean().default(false),
  is_serial_tracked: z.boolean().default(false),
  is_expiry_tracked: z.boolean().default(false),
  is_active: z.boolean().default(true),
  is_blocked: z.boolean().default(false),
  hs_code: z.string().nullable().optional().default(null),
  registration_number: z.string().nullable().optional().default(null),
  uoms: z.array(uomTierSchema).default([]),
  opening_warehouse_id: z.string().nullable().optional().default(null),
  opening_quantity: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().default(null),
  opening_unit_cost: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().default(null),
  variants: z.array(variantSchema).default([]),
  bundle_components: z.array(bundleSchema).default([]),
})

type FormValues = z.infer<typeof schema>

const DEFAULT_TIERS: Array<{ tier: 'second' | 'third' | 'fourth'; label: string }> = [
  { tier: 'second', label: '2nd UOM' },
  { tier: 'third', label: '3rd UOM' },
  { tier: 'fourth', label: '4th UOM' },
]

export default function ItemsPage() {
  const qc = useQueryClient()
  const role = useAuthStore((s) => s.role)
  const canEdit = canWrite(role, 'inventory')
  const canEditUoms = canManageUoms(role)
  const canEditCategories = canManageItemCategories(role)
  const canEditTypes = canManageItemTypes(role)

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Item | null>(null)
  const [viewItemId, setViewItemId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(50)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  // Quick Add Dialog States
  const [quickAddUomOpen, setQuickAddUomOpen] = useState(false)
  const [quickAddCategoryOpen, setQuickAddCategoryOpen] = useState(false)
  const [quickAddTypeOpen, setQuickAddTypeOpen] = useState(false)

  // Full Master Data Manager Modal States
  const [manageUomsOpen, setManageUomsOpen] = useState(false)
  const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false)
  const [manageTypesOpen, setManageTypesOpen] = useState(false)

  const queryParams: Record<string, string | number | boolean> = { page, per_page: perPage }
  if (search.trim()) queryParams.search = search.trim()
  if (filterType && filterType !== '__all__') queryParams.item_type = filterType
  if (categoryId && categoryId !== '__all__') queryParams.category_id = categoryId
  if (status && status !== '__all__') {
    if (status === 'blocked') {
      queryParams.is_blocked = true
    } else {
      queryParams.is_active = status === 'active'
    }
  }

  const { data, isLoading } = useQuery({
    queryKey: ['items', queryParams],
    queryFn: () => fetchItems(queryParams).then((r) => r.data),
  })

  const { data: viewItemDetail, isLoading: viewLoading } = useQuery({
    queryKey: ['item-detail', viewItemId],
    queryFn: () => fetchItem(viewItemId!).then((r) => r.data.data),
    enabled: Boolean(viewItemId),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['item-categories'],
    queryFn: () => fetchItemCategories({ all: true }).then((r) => r.data.data ?? []),
  })

  const { data: uoms = [] } = useQuery({
    queryKey: ['uoms'],
    queryFn: () => fetchUoms({ all: true }).then((r) => r.data.data ?? []),
  })

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses-all'],
    queryFn: () => fetchWarehouses({ is_active: 1, per_page: 500 }).then((r) => r.data.data ?? []).catch(() => []),
    enabled: open,
  })

  const { data: itemTypes = [] } = useQuery({
    queryKey: ['item-types'],
    queryFn: () => fetchItemTypes({ all: true }).then((r) => r.data.data ?? []),
  })

  const effectiveItemTypes = useMemo(() => {
    const list = [...(itemTypes as ItemType[])]
    for (const def of DEFAULT_SYSTEM_ITEM_TYPES) {
      if (!list.some((t) => t.code === def.code)) {
        list.push(def)
      }
    }
    return list
  }, [itemTypes])

  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts-all'],
    queryFn: () => fetchAccounts({ per_page: -1 }).then((r) => r.data.data ?? []),
  })

  const { data: allItems = [] } = useQuery({
    queryKey: ['items-all'],
    queryFn: () => fetchItems({ per_page: 200 }).then((r) => r.data.data),
  })

  const save = useMutation({
    mutationFn: async (v: FormValues) => {
      const cleanNumber = (val: number | '' | null | undefined) =>
        val === '' || val === null || val === undefined ? null : Number(val)

      const payload: Record<string, unknown> = {
        item_code: v.item_code || undefined,
        item_name: v.item_name,
        item_type: v.item_type,
        is_stock_tracked: v.is_stock_tracked,
        category_id: v.category_id || null,
        base_unit_of_measure_id: v.base_unit_of_measure_id,
        reorder_level: v.reorder_level,
        max_purchase_price: cleanNumber(v.max_purchase_price),
        min_sales_price: cleanNumber(v.min_sales_price),
        costing_method: v.costing_method,
        inventory_account_id: v.inventory_account_id || null,
        expense_account_id: v.expense_account_id || null,
        sales_account_id: v.sales_account_id || null,
        sales_return_account_id: v.sales_return_account_id || null,
        cogs_account_id: v.cogs_account_id || null,
        is_batch_tracked: v.is_batch_tracked,
        is_serial_tracked: v.is_serial_tracked,
        is_expiry_tracked: v.is_expiry_tracked,
        is_active: v.is_active,
        is_blocked: v.is_blocked,
        hs_code: v.hs_code || null,
        registration_number: v.registration_number || null,
        uoms: (v.uoms || []).filter((u) => Boolean(u.unit_of_measure_id)),
        variants: v.variants.map((variant) => ({
          ...variant,
          variant_attributes: null,
        })),
        bundle_components: v.bundle_components.map((b) => ({
          ...b,
          component_item_id: b.component_item_id,
        })),
      }

      if (!editing && v.opening_warehouse_id && Number(v.opening_quantity) > 0) {
        payload.opening_stock = {
          warehouse_id: v.opening_warehouse_id,
          quantity: Number(v.opening_quantity),
          unit_cost: Number(v.opening_unit_cost || 0),
        }
      }

      const res = editing ? await updateItem(editing.id, payload) : await createItem(payload)
      const savedItem = res.data.data
      if (imageFile && savedItem?.id) {
        await uploadItemImage(savedItem.id, imageFile)
      }
      return res
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['items'] })
      setImageFile(null)
      setImagePreview(null)
      setOpen(false)
    },
  })

  const bulkMut = useMutation({
    mutationFn: ({ action, ids }: { action: 'deactivate' | 'activate' | 'block' | 'delete'; ids: string[] }) =>
      bulkItemAction(action, ids),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['items'] })
      setSelectedIds([])
    },
  })

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const { fields: variantFields, append: appendVariant, remove: removeVariant } = useFieldArray({ control, name: 'variants' })
  const { fields: bundleFields, append: appendBundle, remove: removeBundle } = useFieldArray({ control, name: 'bundle_components' })

  const itemType = watch('item_type')
  const currentTypeObj = effectiveItemTypes.find((t) => t.code === itemType)
  const currentNature = currentTypeObj?.nature ?? (itemType === 'service' ? 'service' : itemType === 'bundle' ? 'bundle' : itemType === 'non_stock' ? 'non_stock' : 'stock')

  const uomOptions = useMemo(
    () =>
      (uoms as UnitOfMeasure[]).map((u) => ({
        value: String(u.id),
        label: `${u.name} (${u.abbreviation})`,
      })),
    [uoms]
  )

  const openCreate = () => {
    setEditing(null)
    setImageFile(null)
    setImagePreview(null)
    reset({
      item_code: '',
      item_name: '',
      item_type: 'stock',
      is_stock_tracked: true,
      category_id: null,
      base_unit_of_measure_id: '',
      reorder_level: 0,
      max_purchase_price: null,
      min_sales_price: null,
      costing_method: 'weighted_average',
      inventory_account_id: null,
      expense_account_id: null,
      sales_account_id: null,
      sales_return_account_id: null,
      cogs_account_id: null,
      is_batch_tracked: false,
      is_serial_tracked: false,
      is_expiry_tracked: false,
      is_active: true,
      is_blocked: false,
      hs_code: null,
      registration_number: null,
      uoms: DEFAULT_TIERS.map((t) => ({ uom_tier: t.tier, unit_of_measure_id: null, conversion_ratio: 1 })),
      opening_warehouse_id: null,
      opening_quantity: null,
      opening_unit_cost: null,
      variants: [],
      bundle_components: [],
    })
    setOpen(true)
    fetchNextItemCode('stock')
      .then((r) => {
        if (r.data?.code) {
          setValue('item_code', r.data.code, { shouldValidate: true })
        }
      })
      .catch(() => {})
  }

  const openEdit = (item: Item) => {
    setEditing(item)
    setImageFile(null)
    setImagePreview(item.image_url || null)
    const mappedUoms = DEFAULT_TIERS.map((t) => {
      const existing = item.uoms?.find((u) => u.uom_tier === t.tier)
      return {
        uom_tier: t.tier,
        unit_of_measure_id: existing ? String(existing.unit_of_measure_id) : null,
        conversion_ratio: existing ? Number(existing.conversion_ratio) : 1,
      }
    })
    reset({
      item_code: item.item_code,
      item_name: item.item_name,
      item_type: item.item_type,
      is_stock_tracked: item.is_stock_tracked ?? (item.item_type === 'stock'),
      category_id: item.category_id ? String(item.category_id) : null,
      base_unit_of_measure_id: String(item.base_unit_of_measure_id),
      reorder_level: item.reorder_level,
      max_purchase_price: item.max_purchase_price ?? null,
      min_sales_price: item.min_sales_price ?? null,
      costing_method: (item.costing_method as 'weighted_average' | 'fifo' | 'lifo') || 'weighted_average',
      inventory_account_id: item.inventory_account_id ? String(item.inventory_account_id) : null,
      expense_account_id: item.expense_account_id ? String(item.expense_account_id) : null,
      sales_account_id: item.sales_account_id ? String(item.sales_account_id) : null,
      sales_return_account_id: item.sales_return_account_id ? String(item.sales_return_account_id) : null,
      cogs_account_id: item.cogs_account_id ? String(item.cogs_account_id) : null,
      is_batch_tracked: item.is_batch_tracked,
      is_serial_tracked: item.is_serial_tracked,
      is_expiry_tracked: item.is_expiry_tracked,
      is_active: item.is_active,
      is_blocked: Boolean(item.is_blocked),
      hs_code: item.hs_code ?? null,
      registration_number: item.registration_number ?? null,
      uoms: mappedUoms,
      opening_warehouse_id: null,
      opening_quantity: null,
      opening_unit_cost: null,
      variants: item.variants ?? [],
      bundle_components:
        item.bundle_components?.map((b) => ({
          component_item_id: String(b.component_item_id),
          component_quantity: b.component_quantity,
        })) ?? [],
    })
    setOpen(true)
  }

  const columns: ColumnDef<Item>[] = [
    {
      accessorKey: 'item_code',
      header: 'Code',
      enableSorting: true,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setViewItemId(row.original.id)}
          className="font-mono font-semibold text-primary hover:underline text-left whitespace-nowrap"
        >
          {row.original.item_code}
        </button>
      ),
    },
    {
      accessorKey: 'item_name',
      header: 'Name',
      enableSorting: true,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setViewItemId(row.original.id)}
          className="font-medium text-foreground hover:text-primary hover:underline text-left"
        >
          {row.original.item_name}
        </button>
      ),
    },
    {
      accessorKey: 'item_type',
      header: 'Type',
      cell: ({ row }) => {
        const typeCode = row.original.item_type
        const matched = effectiveItemTypes.find((t) => t.code === typeCode)
        const isNonStock = row.original.is_stock_tracked === false || matched?.is_stock_tracked === false || matched?.nature === 'non_stock' || matched?.nature === 'service'
        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="outline" className="whitespace-nowrap">{matched?.name ?? typeCode}</Badge>
            {isNonStock && (
              <Badge variant="secondary" className="text-[10px] whitespace-nowrap bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                Non-Stock
              </Badge>
            )}
          </div>
        )
      },
    },
    { id: 'category', header: 'Category', cell: ({ row }) => row.original.category?.name ?? '—' },
    { id: 'uom', header: 'UOM', cell: ({ row }) => row.original.base_uom?.abbreviation ?? '—' },
    {
      id: 'stock_quantity',
      header: 'Stock Qty',
      cell: ({ row }) => {
        const item = row.original
        const typeCode = item.item_type
        const matched = effectiveItemTypes.find((t) => t.code === typeCode)
        const isStock = item.is_stock_tracked !== false && matched?.is_stock_tracked !== false && matched?.nature !== 'non_stock' && matched?.nature !== 'service'

        if (!isStock) {
          return <span className="text-muted-foreground text-xs italic whitespace-nowrap">N/A (Non-stock)</span>
        }

        const qty = Number(item.stock_quantity ?? 0)
        const reorder = item.reorder_level ?? 0
        const isLow = reorder > 0 && qty <= reorder

        return (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className={`font-semibold tabular-nums ${qty <= 0 ? 'text-destructive' : isLow ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}>
              {qty.toLocaleString()}
            </span>
            <span className="text-xs text-muted-foreground">{item.base_uom?.abbreviation}</span>
            {qty <= 0 ? (
              <Badge variant="destructive" className="text-[10px] py-0.5 px-2 whitespace-nowrap shrink-0">Out of stock</Badge>
            ) : isLow ? (
              <Badge variant="outline" className="text-[10px] py-0.5 px-2 whitespace-nowrap shrink-0 border-amber-400 text-amber-600 dark:text-amber-400">Low</Badge>
            ) : null}
          </div>
        )
      },
    },
    {
      id: 'account_mapping',
      header: 'COA Account',
      cell: ({ row }) => {
        const item = row.original
        const primary = item.inventory_account || item.expense_account || item.sales_account || item.cogs_account
        if (primary) {
          return (
            <div className="text-xs leading-tight">
              <span className="text-muted-foreground font-mono">{primary.account_code}</span>
              <div className="truncate max-w-[150px]">{primary.account_name}</div>
            </div>
          )
        }
        return (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {item.is_stock_tracked !== false ? 'System Default (Inventory)' : 'System Default (Expense)'}
          </span>
        )
      },
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => {
        if (row.original.is_blocked) {
          return <Badge variant="destructive" className="whitespace-nowrap">Blocked</Badge>
        }
        return (
          <Badge variant={row.original.is_active ? 'success' : 'secondary'} className="whitespace-nowrap">
            {row.original.is_active ? 'Active' : 'Inactive'}
          </Badge>
        )
      },
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setViewItemId(row.original.id)} title="View Product Details">
            <Eye className="h-3.5 w-3.5" />
          </Button>
          {canEdit && (
            <Button size="sm" variant="ghost" onClick={() => openEdit(row.original)} title="Edit Item">
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="p-6 space-y-4">
      {/* Page Header with Master Data Management Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Items</h1>
          <p className="text-sm text-muted-foreground">Manage catalog items, UOMs, types, and categories</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {canEditCategories && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 h-9"
              onClick={() => setManageCategoriesOpen(true)}
            >
              <FolderTree className="h-4 w-4 text-primary" />
              Categories
            </Button>
          )}
          {canEditUoms && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 h-9"
              onClick={() => setManageUomsOpen(true)}
            >
              <Ruler className="h-4 w-4 text-primary" />
              Units of Measure
            </Button>
          )}
          {canEditTypes && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 h-9"
              onClick={() => setManageTypesOpen(true)}
            >
              <Boxes className="h-4 w-4 text-primary" />
              Item Types
            </Button>
          )}
          {canEdit && (
            <Button size="sm" onClick={openCreate} className="h-9 gap-1.5">
              <Plus className="h-4 w-4" /> New Item
            </Button>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {canEdit && selectedIds.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-primary/30 bg-primary/5 text-sm">
          <span className="font-medium">
            {selectedIds.length} {selectedIds.length === 1 ? 'item' : 'items'} selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={bulkMut.isPending}
              onClick={() => bulkMut.mutate({ action: 'deactivate', ids: selectedIds })}
            >
              <PowerOff className="h-3.5 w-3.5 mr-1" /> Deactivate
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={bulkMut.isPending}
              onClick={() => bulkMut.mutate({ action: 'block', ids: selectedIds })}
            >
              <Ban className="h-3.5 w-3.5 mr-1" /> Block
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={bulkMut.isPending}
              onClick={() => {
                if (confirm(`Delete ${selectedIds.length} selected item(s)? Items with stock movements will be skipped.`)) {
                  bulkMut.mutate({ action: 'delete', ids: selectedIds })
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        showSerialNumbers={true}
        enableRowSelection={canEdit}
        selectedRowIds={selectedIds}
        onSelectionChange={setSelectedIds}
        pagination={data ? { page, per_page: data.per_page, total: data.total } : undefined}
        onPageChange={setPage}
        pageSizeOptions={[10, 50, 100, 200]}
        onPageSizeChange={(newSize) => {
          setPerPage(newSize)
          setPage(1)
        }}
        filterKey="search"
        filterPlaceholder="Search items by code, name, HS code…"
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        hasActiveFilters={Boolean(
          search ||
            (filterType && filterType !== '__all__') ||
            (categoryId && categoryId !== '__all__') ||
            (status && status !== '__all__')
        )}
        onClearFilters={() => {
          setSearch('')
          setFilterType('')
          setCategoryId('')
          setStatus('')
          setPage(1)
        }}
        toolbarExtra={
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={filterType || '__all__'}
              onValueChange={(val) => {
                setFilterType(val === '__all__' ? '' : val)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-9 w-36 text-sm">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Types</SelectItem>
                {effectiveItemTypes.map((t) => (
                  <SelectItem key={t.id} value={t.code}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={categoryId || '__all__'}
              onValueChange={(val) => {
                setCategoryId(val === '__all__' ? '' : val)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-9 w-36 text-sm">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Categories</SelectItem>
                {(categories as ItemCategory[]).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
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
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      {/* View Product Details Modal */}
      <Dialog open={Boolean(viewItemId)} onOpenChange={(o) => { if (!o) setViewItemId(null) }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="font-mono text-primary">{viewItemDetail?.item_code}</span>
              <span>— {viewItemDetail?.item_name}</span>
              {viewItemDetail?.is_blocked ? (
                <Badge variant="destructive">Blocked</Badge>
              ) : (
                <Badge variant={viewItemDetail?.is_active ? 'success' : 'secondary'}>
                  {viewItemDetail?.is_active ? 'Active' : 'Inactive'}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          {viewLoading || !viewItemDetail ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Loading product details…</div>
          ) : (
            <div className="space-y-4 py-2 text-sm">
              <div className="flex flex-col sm:flex-row gap-4">
                {viewItemDetail.image_url && (
                  <img
                    src={viewItemDetail.image_url}
                    alt={viewItemDetail.item_name}
                    className="h-28 w-28 rounded-xl object-cover border shrink-0"
                  />
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 flex-1 rounded-lg border p-3 bg-muted/20">
                  <div><span className="text-xs text-muted-foreground block">Type</span>{viewItemDetail.item_type}</div>
                  <div><span className="text-xs text-muted-foreground block">Category</span>{viewItemDetail.category?.name ?? '—'}</div>
                  <div><span className="text-xs text-muted-foreground block">Base UOM</span>{viewItemDetail.base_uom ? `${viewItemDetail.base_uom.name} (${viewItemDetail.base_uom.abbreviation})` : '—'}</div>
                  <div><span className="text-xs text-muted-foreground block">Costing Method</span>{(viewItemDetail.costing_method || 'weighted_average').toUpperCase().replace('_', ' ')}</div>
                  <div><span className="text-xs text-muted-foreground block">Max Purchase Price</span>{viewItemDetail.max_purchase_price != null ? formatCurrency(viewItemDetail.max_purchase_price) : '—'}</div>
                  <div><span className="text-xs text-muted-foreground block">Min Selling Price</span>{viewItemDetail.min_sales_price != null ? formatCurrency(viewItemDetail.min_sales_price) : '—'}</div>
                  <div><span className="text-xs text-muted-foreground block">Reorder Level</span>{viewItemDetail.reorder_level}</div>
                  <div><span className="text-xs text-muted-foreground block">HS Code</span>{viewItemDetail.hs_code || '—'}</div>
                  <div><span className="text-xs text-muted-foreground block">Registration #</span>{viewItemDetail.registration_number || '—'}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border p-3 bg-muted/10 text-xs">
                <div><span className="text-muted-foreground block">Inventory Asset Account</span>{viewItemDetail.inventory_account ? `${viewItemDetail.inventory_account.account_code} — ${viewItemDetail.inventory_account.account_name}` : 'System Default'}</div>
                <div><span className="text-muted-foreground block">Expense Account</span>{viewItemDetail.expense_account ? `${viewItemDetail.expense_account.account_code} — ${viewItemDetail.expense_account.account_name}` : 'System Default'}</div>
                <div><span className="text-muted-foreground block">Sales Account</span>{viewItemDetail.sales_account ? `${viewItemDetail.sales_account.account_code} — ${viewItemDetail.sales_account.account_name}` : 'System Default'}</div>
                <div><span className="text-muted-foreground block">Sales Return Account</span>{viewItemDetail.sales_return_account ? `${viewItemDetail.sales_return_account.account_code} — ${viewItemDetail.sales_return_account.account_name}` : 'System Default'}</div>
                <div><span className="text-muted-foreground block">Cost of Sales (COGS)</span>{viewItemDetail.cogs_account ? `${viewItemDetail.cogs_account.account_code} — ${viewItemDetail.cogs_account.account_name}` : 'System Default'}</div>
              </div>

              {viewItemDetail.uoms && viewItemDetail.uoms.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">Multiple UOM Conversions</h4>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left p-2">Tier</th>
                          <th className="text-left p-2">Unit of Measure</th>
                          <th className="text-right p-2">Conversion Ratio (to Base)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewItemDetail.uoms.map((u, idx) => (
                          <tr key={idx} className="border-t">
                            <td className="p-2 capitalize">{u.uom_tier} UOM</td>
                            <td className="p-2">{u.unit_of_measure ? `${u.unit_of_measure.name} (${u.unit_of_measure.abbreviation})` : u.unit_of_measure_id}</td>
                            <td className="p-2 text-right font-mono">{u.conversion_ratio}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {viewItemDetail.warehouse_stock && viewItemDetail.warehouse_stock.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">Stock by Warehouse</h4>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left p-2">Warehouse</th>
                          <th className="text-right p-2">On Hand</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewItemDetail.warehouse_stock.map((ws) => (
                          <tr key={ws.warehouse_id} className="border-t">
                            <td className="p-2">{ws.warehouse_code} — {ws.warehouse_name}</td>
                            <td className="p-2 text-right font-mono">{Number(ws.balance).toLocaleString()} {viewItemDetail.base_uom?.abbreviation}</td>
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
            <Button variant="outline" onClick={() => setViewItemId(null)}>Close</Button>
            {canEdit && viewItemDetail && (
              <Button onClick={() => { const it = viewItemDetail; setViewItemId(null); openEdit(it) }}>
                <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit Item
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New / Edit Item Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">{editing ? 'Edit Item' : 'New Item'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-6 py-2">
            {/* Basic Information & Product Picture */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Item Code</Label>
                  {!editing && <span className="text-[10px] text-muted-foreground">Auto-sequenced</span>}
                </div>
                <Input
                  {...register('item_code')}
                  readOnly
                  disabled
                  placeholder={editing ? 'Item code' : 'Auto-generated (e.g. ITM-00001)'}
                  className="bg-muted font-mono cursor-not-allowed"
                />
                {errors.item_code && <p className="text-xs text-destructive">{errors.item_code.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label>Item Name *</Label>
                <Input {...register('item_name')} placeholder="Item name" />
                {errors.item_name && <p className="text-xs text-destructive">{errors.item_name.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label>Product Picture</Label>
                <div className="flex items-center gap-2">
                  {imagePreview ? (
                    <div className="relative h-10 w-10 rounded-lg overflow-hidden border shrink-0">
                      <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={async () => {
                          setImageFile(null)
                          setImagePreview(null)
                          if (editing?.image_url) {
                            await deleteItemImage(editing.id).catch(() => {})
                            qc.invalidateQueries({ queryKey: ['items'] })
                          }
                        }}
                        className="absolute top-0 right-0 bg-background/80 p-0.5 rounded-bl"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded-lg border border-dashed flex items-center justify-center text-muted-foreground shrink-0">
                      <ImageIcon className="h-4 w-4" />
                    </div>
                  )}
                  <Input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="text-xs h-10"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        setImageFile(file)
                        setImagePreview(URL.createObjectURL(file))
                      }
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Classification & Searchable Base UOM */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border bg-muted/20">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Type</Label>
                  {canEditTypes && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1.5 text-xs text-primary font-medium hover:text-primary hover:bg-primary/10"
                      onClick={() => setQuickAddTypeOpen(true)}
                    >
                      <Plus className="h-3 w-3 mr-1" /> New Type
                    </Button>
                  )}
                </div>
                <Select
                  value={watch('item_type')}
                  disabled={Boolean(editing)}
                  onValueChange={(v) => {
                    setValue('item_type', v, { shouldValidate: true })
                    const matched = effectiveItemTypes.find((t) => t.code === v)
                    const isStockNature = matched ? matched.nature === 'stock' && matched.is_stock_tracked !== false : v === 'stock'
                    setValue('is_stock_tracked', isStockNature)
                    if (!editing) {
                      fetchNextItemCode(v)
                        .then((r) => {
                          if (r.data?.code) {
                            setValue('item_code', r.data.code, { shouldValidate: true })
                          }
                        })
                        .catch(() => {})
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {effectiveItemTypes.map((t) => (
                      <SelectItem key={t.id} value={t.code}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.item_type && <p className="text-xs text-destructive">{errors.item_type.message}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Category</Label>
                  {canEditCategories && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1.5 text-xs text-primary font-medium hover:text-primary hover:bg-primary/10"
                      onClick={() => setQuickAddCategoryOpen(true)}
                    >
                      <Plus className="h-3 w-3 mr-1" /> New Category
                    </Button>
                  )}
                </div>
                <Select
                  value={watch('category_id') ?? 'none'}
                  onValueChange={(v) => setValue('category_id', v === 'none' ? null : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {(categories as ItemCategory[]).map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Base UOM *</Label>
                  {canEditUoms && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1.5 text-xs text-primary font-medium hover:text-primary hover:bg-primary/10"
                      onClick={() => setQuickAddUomOpen(true)}
                    >
                      <Plus className="h-3 w-3 mr-1" /> New UOM
                    </Button>
                  )}
                </div>
                <SearchableSelect
                  value={watch('base_unit_of_measure_id') || ''}
                  onValueChange={(v) => setValue('base_unit_of_measure_id', v, { shouldValidate: true })}
                  options={uomOptions}
                  placeholder="Search & select UOM…"
                />
                {errors.base_unit_of_measure_id && (
                  <p className="text-xs text-destructive">{errors.base_unit_of_measure_id.message}</p>
                )}
              </div>
            </div>

            {/* Multiple UOMs (2nd, 3rd, 4th with Conversion Ratios) */}
            <div className="p-4 rounded-xl border bg-muted/10 space-y-3">
              <div>
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Multiple Units of Measure (Conversion Ratios)
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure optional 2nd, 3rd, and 4th UOMs and how many Base UOM units equal 1 unit of that tier.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {DEFAULT_TIERS.map((tier, idx) => (
                  <div key={tier.tier} className="space-y-1.5 rounded-lg border p-2.5 bg-background/60">
                    <Label className="text-xs font-medium">{tier.label}</Label>
                    <SearchableSelect
                      value={watch(`uoms.${idx}.unit_of_measure_id`) || ''}
                      onValueChange={(v) => setValue(`uoms.${idx}.unit_of_measure_id`, v || null)}
                      options={[{ value: '', label: 'None' }, ...uomOptions]}
                      placeholder={`Select ${tier.label}…`}
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] text-muted-foreground whitespace-nowrap">Ratio:</span>
                      <Input
                        type="number"
                        step="0.0001"
                        min="0.0001"
                        className="h-8 text-xs"
                        placeholder="1"
                        {...register(`uoms.${idx}.conversion_ratio`)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stock Behavior & Inventory Tracking Notice */}
            <div className={`p-4 rounded-xl border ${!watch('is_stock_tracked') ? 'bg-amber-500/10 border-amber-500/30' : 'bg-muted/20'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Label className="text-sm font-semibold">Inventory Stock Behavior</Label>
                    <Badge variant={watch('is_stock_tracked') ? 'outline' : 'secondary'}>
                      {watch('is_stock_tracked') ? 'Stock Item (Maintains Warehouse Count)' : 'Non-Stock / Expense Item (No Stock Ledger)'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {watch('is_stock_tracked')
                      ? 'This item is tracked in physical inventory. Receipts increment available stock, dispatches decrement stock, and purchases hit the Inventory Asset account.'
                      : 'This item is a consumable, office supply, or expense. It does NOT affect the stock ledger or inventory on-hand balances.'}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border"
                    checked={Boolean(watch('is_stock_tracked'))}
                    onChange={(e) => setValue('is_stock_tracked', e.target.checked)}
                  />
                  Track Stock
                </label>
              </div>
            </div>

            {/* Chart of Accounts (COA) Mapping — 5 Accounts */}
            <div className="p-4 rounded-xl border bg-muted/20 space-y-3">
              <div>
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Chart of Accounts (COA) Mapping
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Map this item to accounts in your Chart of Accounts for automated financial posting.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs">Inventory Asset Account</Label>
                  <AccountCombobox
                    value={watch('inventory_account_id') ?? ''}
                    onChange={(val) => setValue('inventory_account_id', val || null)}
                    accounts={accounts as Account[]}
                    filterType="asset"
                    allowAll={true}
                    allLabel="System Default (Inventory Asset)"
                    placeholder="Select Inventory Asset…"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Expense Account</Label>
                  <AccountCombobox
                    value={watch('expense_account_id') ?? ''}
                    onChange={(val) => setValue('expense_account_id', val || null)}
                    accounts={accounts as Account[]}
                    filterType="expense"
                    allowAll={true}
                    allLabel="System Default (Expense)"
                    placeholder="Select Expense account…"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Sales Revenue Account</Label>
                  <AccountCombobox
                    value={watch('sales_account_id') ?? ''}
                    onChange={(val) => setValue('sales_account_id', val || null)}
                    accounts={accounts as Account[]}
                    filterType="revenue"
                    allowAll={true}
                    allLabel="System Default (Sales Revenue)"
                    placeholder="Select Sales account…"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Sales Return Account</Label>
                  <AccountCombobox
                    value={watch('sales_return_account_id') ?? ''}
                    onChange={(val) => setValue('sales_return_account_id', val || null)}
                    accounts={accounts as Account[]}
                    filterType="revenue"
                    allowAll={true}
                    allLabel="System Default (Sales Return)"
                    placeholder="Select Sales Return…"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Cost of Sales (COGS) Account</Label>
                  <AccountCombobox
                    value={watch('cogs_account_id') ?? ''}
                    onChange={(val) => setValue('cogs_account_id', val || null)}
                    accounts={accounts as Account[]}
                    filterType="cogs"
                    allowAll={true}
                    allLabel="System Default (COGS)"
                    placeholder="Select COGS account…"
                  />
                </div>
              </div>
            </div>

            {/* Pricing Policies, Costing Method & Additional Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border bg-muted/10">
              <div className="space-y-1.5">
                <Label className="text-xs">Max Purchase Price (Policy)</Label>
                <Input type="number" step="0.01" min="0" placeholder="No limit" {...register('max_purchase_price')} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Min Selling Price (Policy)</Label>
                <Input type="number" step="0.01" min="0" placeholder="No limit" {...register('min_sales_price')} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Costing Method</Label>
                <Select
                  value={watch('costing_method')}
                  onValueChange={(v) => setValue('costing_method', v as 'weighted_average' | 'fifo' | 'lifo')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weighted_average">Weighted Average</SelectItem>
                    <SelectItem value="fifo">FIFO (First-In, First-Out)</SelectItem>
                    <SelectItem value="lifo">LIFO (Last-In, First-Out)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">HS Code</Label>
                <Input placeholder="e.g. 8544.42" {...register('hs_code')} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Registration Number</Label>
                <Input placeholder="Optional regulatory/reg #" {...register('registration_number')} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Reorder Level (Alert Threshold)</Label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  disabled={!watch('is_stock_tracked')}
                  {...register('reorder_level')}
                  className={!watch('is_stock_tracked') ? 'bg-muted cursor-not-allowed opacity-60' : ''}
                />
              </div>
            </div>

            {/* Opening Stock (only on New Item for stock-tracked items) */}
            {!editing && watch('is_stock_tracked') && (
              <div className="p-4 rounded-xl border bg-muted/10 space-y-3">
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Opening Stock (Optional)
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Record initial on-hand stock for this product in a warehouse (posts to the current open fiscal period).
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Warehouse</Label>
                    <Select
                      value={watch('opening_warehouse_id') ?? '__none__'}
                      onValueChange={(v) => setValue('opening_warehouse_id', v === '__none__' ? null : v)}
                    >
                      <SelectTrigger><SelectValue placeholder="Select warehouse…" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">None (Skip Opening Stock)</SelectItem>
                        {(warehouses as Warehouse[]).map((w) => (
                          <SelectItem key={w.id} value={String(w.id)}>{w.warehouse_code} — {w.warehouse_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Opening Quantity</Label>
                    <Input type="number" step="0.01" min="0" placeholder="0" {...register('opening_quantity')} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Opening Unit Cost</Label>
                    <Input type="number" step="0.01" min="0" placeholder="0.00" {...register('opening_unit_cost')} />
                  </div>
                </div>
              </div>
            )}

            {/* Status & Tracking flags */}
            <div className="p-4 rounded-xl border bg-muted/10 space-y-3">
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input type="checkbox" className="h-4 w-4 rounded border" {...register('is_active')} />
                  Active Item
                </label>
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer text-destructive">
                  <input type="checkbox" className="h-4 w-4 rounded border" {...register('is_blocked')} />
                  Block Product (Prevent new transactions)
                </label>
              </div>
              {watch('is_stock_tracked') && (
                <div className="flex flex-wrap gap-6 pt-2 border-t">
                  {(['is_batch_tracked', 'is_serial_tracked', 'is_expiry_tracked'] as const).map((flag) => (
                    <label key={flag} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" className="h-4 w-4 rounded border" {...register(flag)} />
                      {flag === 'is_batch_tracked'
                        ? 'Batch Tracked'
                        : flag === 'is_serial_tracked'
                        ? 'Serial Tracked'
                        : 'Expiry Tracked'}
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Variants sub-form */}
            {currentNature !== 'bundle' && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <Label className="text-sm font-semibold">Item Variants</Label>
                    <p className="text-xs text-muted-foreground">Add SKU variants (e.g. Size, Color, Specifications)</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => appendVariant({ variant_name: '', item_code_suffix: null, is_active: true })}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Variant
                  </Button>
                </div>
                {variantFields.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-1">No variants configured (standard single item).</p>
                ) : (
                  <div className="space-y-2">
                    {variantFields.map((field, i) => (
                      <div key={field.id} className="flex gap-2 items-start">
                        <Input placeholder="Variant name (e.g. Red / XL)" {...register(`variants.${i}.variant_name`)} />
                        <Input placeholder="Code suffix (e.g. -RED)" {...register(`variants.${i}.item_code_suffix`)} className="w-36" />
                        <Button type="button" size="sm" variant="ghost" onClick={() => removeVariant(i)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bundle components sub-form */}
            {currentNature === 'bundle' && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <Label className="text-sm font-semibold">Bundle Components</Label>
                    <p className="text-xs text-muted-foreground">Specify the items and quantities that make up this kit</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => appendBundle({ component_item_id: '', component_quantity: 1 })}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Component
                  </Button>
                </div>
                {bundleFields.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-1">No bundle components added yet.</p>
                ) : (
                  <div className="space-y-2">
                    {bundleFields.map((field, i) => (
                      <div key={field.id} className="flex gap-2 items-start">
                        <Select
                          value={watch(`bundle_components.${i}.component_item_id`)}
                          onValueChange={(v) => setValue(`bundle_components.${i}.component_item_id`, v)}
                        >
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select component item…" />
                          </SelectTrigger>
                          <SelectContent>
                            {(allItems as Item[])
                              .filter((it) => it.item_type !== 'bundle')
                              .map((it) => (
                                <SelectItem key={it.id} value={String(it.id)}>
                                  {it.item_code} — {it.item_name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          step="1"
                          min="1"
                          placeholder="Qty"
                          {...register(`bundle_components.${i}.component_quantity`)}
                          className="w-24"
                        />
                        <Button type="button" size="sm" variant="ghost" onClick={() => removeBundle(i)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {save.isError && <p className="text-xs text-destructive">Failed to save item</p>}

            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || save.isPending}>
                {save.isPending ? 'Saving…' : editing ? 'Save Changes' : 'Create Item'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick Add Modals */}
      <QuickAddUomModal
        open={quickAddUomOpen}
        onOpenChange={setQuickAddUomOpen}
        onSuccess={(newUom) => {
          setValue('base_unit_of_measure_id', String(newUom.id), { shouldValidate: true })
        }}
      />

      <QuickAddCategoryModal
        open={quickAddCategoryOpen}
        onOpenChange={setQuickAddCategoryOpen}
        categories={categories as ItemCategory[]}
        onSuccess={(newCat) => {
          setValue('category_id', String(newCat.id), { shouldValidate: true })
        }}
      />

      <QuickAddTypeModal
        open={quickAddTypeOpen}
        onOpenChange={setQuickAddTypeOpen}
        onSuccess={(newType) => {
          setValue('item_type', newType.code, { shouldValidate: true })
          if (!editing) {
            fetchNextItemCode(newType.code)
              .then((r) => {
                if (r.data?.code) {
                  setValue('item_code', r.data.code, { shouldValidate: true })
                }
              })
              .catch(() => {})
          }
        }}
      />

      {/* Full Management Modals */}
      <ManageCategoriesModal open={manageCategoriesOpen} onOpenChange={setManageCategoriesOpen} />
      <ManageUomsModal open={manageUomsOpen} onOpenChange={setManageUomsOpen} />
      <ManageItemTypesModal open={manageTypesOpen} onOpenChange={setManageTypesOpen} />
    </div>
  )
}
