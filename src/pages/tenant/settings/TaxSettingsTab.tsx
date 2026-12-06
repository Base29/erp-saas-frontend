import { useState } from 'react'
import axios from 'axios'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import {
  fetchTaxSettings,
  createTaxSetting,
  updateTaxSetting,
  deleteTaxSetting,
  type TaxSetting,
  type TaxType,
} from '@/api/tenant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import DataTable from '@/components/DataTable'
import SettingsHeaderActions from './SettingsHeaderActions'
import { useAuthStore } from '@/store/authStore'
import { canWrite } from '@/utils/permissions'

const TAX_TYPE_OPTIONS: { value: TaxType; label: string; badgeVariant: 'default' | 'secondary' | 'outline' }[] = [
  { value: 'both', label: 'Sales & Purchase', badgeVariant: 'default' },
  { value: 'sales', label: 'Sales Tax', badgeVariant: 'secondary' },
  { value: 'purchase', label: 'Purchase Tax', badgeVariant: 'secondary' },
  { value: 'withholding', label: 'Withholding Tax', badgeVariant: 'outline' },
  { value: 'exempt', label: 'Exempt / Zero-Rated', badgeVariant: 'outline' },
  { value: 'other', label: 'Other', badgeVariant: 'outline' },
]

const TAX_TYPE_MAP = Object.fromEntries(TAX_TYPE_OPTIONS.map((o) => [o.value, o])) as Record<
  TaxType,
  (typeof TAX_TYPE_OPTIONS)[number]
>

const schema = z.object({
  name: z.string().trim().min(1, 'Tax name is required').max(100, 'Max 100 characters'),
  tax_type: z.enum(['sales', 'purchase', 'both', 'withholding', 'exempt', 'other']),
  rate_percentage: z.coerce.number().min(0, 'Minimum 0%').max(100, 'Maximum 100%'),
  description: z.string().trim().max(255, 'Max 255 characters').optional().or(z.literal('')),
  is_active: z.boolean(),
})

type FormValues = z.infer<typeof schema>

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined
    const firstFieldError = data?.errors ? Object.values(data.errors).flat()[0] : undefined
    return firstFieldError || data?.message || fallback
  }
  return fallback
}

export default function TaxSettingsTab() {
  const queryClient = useQueryClient()
  const role = useAuthStore((s) => s.role)
  const canEdit = canWrite(role, 'settings')

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<TaxSetting | null>(null)
  const [page, setPage] = useState(1)
  const [typeFilter, setTypeFilter] = useState<string>('all')

  const { data, isLoading } = useQuery({
    queryKey: ['tax-settings', page, typeFilter],
    queryFn: () =>
      fetchTaxSettings({
        page,
        per_page: 15,
        ...(typeFilter !== 'all' ? { tax_type: typeFilter } : {}),
      }).then((r) => r.data),
  })

  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const payload = {
        name: v.name,
        tax_type: v.tax_type,
        rate_percentage: v.rate_percentage,
        description: v.description ? v.description : null,
        is_active: v.is_active,
      }
      return editing ? updateTaxSetting(editing.id, payload) : createTaxSetting(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax-settings'] })
      setOpen(false)
      setEditing(null)
    },
  })

  const toggleActive = useMutation({
    mutationFn: (tax: TaxSetting) => updateTaxSetting(tax.id, { is_active: !tax.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax-settings'] })
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => deleteTaxSetting(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax-settings'] })
    },
  })

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      tax_type: 'both',
      rate_percentage: 0,
      description: '',
      is_active: true,
    },
  })

  const openCreate = () => {
    setEditing(null)
    reset({
      name: '',
      tax_type: 'both',
      rate_percentage: 0,
      description: '',
      is_active: true,
    })
    save.reset()
    setOpen(true)
  }

  const openEdit = (tax: TaxSetting) => {
    setEditing(tax)
    reset({
      name: tax.name,
      tax_type: tax.tax_type ?? 'both',
      rate_percentage: Number(tax.rate_percentage),
      description: tax.description ?? '',
      is_active: tax.is_active,
    })
    save.reset()
    setOpen(true)
  }

  const columns: ColumnDef<TaxSetting>[] = [
    {
      accessorKey: 'code',
      header: 'Code',
      cell: ({ row }) =>
        row.original.code ? (
          <span className="font-mono text-xs font-medium bg-muted px-2 py-0.5 rounded">
            {row.original.code}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      accessorKey: 'name',
      header: 'Tax Name',
      enableSorting: true,
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.name}</div>
          {row.original.description && (
            <div className="text-xs text-muted-foreground line-clamp-1">
              {row.original.description}
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'tax_type',
      header: 'Type',
      cell: ({ row }) => {
        const meta = TAX_TYPE_MAP[row.original.tax_type ?? 'both'] ?? TAX_TYPE_MAP.both
        return <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
      },
    },
    {
      accessorKey: 'rate_percentage',
      header: 'Rate',
      enableSorting: true,
      cell: ({ row }) => (
        <span className="font-mono font-medium">
          {Number(row.original.rate_percentage).toFixed(2)}%
        </span>
      ),
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => {
        const tax = row.original
        return canEdit ? (
          <button
            type="button"
            onClick={() => toggleActive.mutate(tax)}
            disabled={toggleActive.isPending}
            title="Click to toggle status"
            className="cursor-pointer"
          >
            <Badge variant={tax.is_active ? 'default' : 'secondary'}>
              {tax.is_active ? 'Active' : 'Inactive'}
            </Badge>
          </button>
        ) : (
          <Badge variant={tax.is_active ? 'default' : 'secondary'}>
            {tax.is_active ? 'Active' : 'Inactive'}
          </Badge>
        )
      },
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex gap-1 justify-end">
          {canEdit && (
            <>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Edit ${row.original.name}`}
                onClick={() => openEdit(row.original)}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Delete ${row.original.name}`}
                onClick={() => {
                  if (confirm(`Are you sure you want to delete "${row.original.name}"?`)) {
                    remove.mutate(row.original.id)
                  }
                }}
                disabled={remove.isPending}
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <SettingsHeaderActions>
        {canEdit && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" /> Add Tax
          </Button>
        )}
      </SettingsHeaderActions>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground mr-1">Filter by type:</span>
        <Button
          size="sm"
          variant={typeFilter === 'all' ? 'default' : 'outline'}
          onClick={() => {
            setTypeFilter('all')
            setPage(1)
          }}
        >
          All
        </Button>
        {TAX_TYPE_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            size="sm"
            variant={typeFilter === opt.value ? 'default' : 'outline'}
            onClick={() => {
              setTypeFilter(opt.value)
              setPage(1)
            }}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        pagination={data ? { page, per_page: data.per_page, total: data.total } : undefined}
        onPageChange={setPage}
        filterKey="name"
        filterPlaceholder="Search taxes by name…"
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Tax' : 'Add Tax'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4 py-2">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1">
                <Label htmlFor="tax-name">Tax Name</Label>
                <Input id="tax-name" {...register('name')} placeholder="e.g. Standard VAT" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="tax-code">Code</Label>
                <Input
                  id="tax-code"
                  value={editing ? (editing.code ?? '—') : 'Auto-generated'}
                  readOnly
                  disabled
                  className="font-mono text-xs bg-muted"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="tax-type">Tax Type</Label>
                <Controller
                  control={control}
                  name="tax_type"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="tax-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {TAX_TYPE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.tax_type && (
                  <p className="text-xs text-destructive">{errors.tax_type.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="tax-rate">Rate (%)</Label>
                <Input
                  id="tax-rate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  {...register('rate_percentage')}
                />
                {errors.rate_percentage && (
                  <p className="text-xs text-destructive">{errors.rate_percentage.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="tax-description">Description (Optional)</Label>
              <Textarea
                id="tax-description"
                rows={2}
                {...register('description')}
                placeholder="e.g. Standard rate for taxable goods and services"
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input id="tax-active" type="checkbox" {...register('is_active')} className="h-4 w-4" />
              <Label htmlFor="tax-active">Active</Label>
            </div>

            {save.isError && (
              <p className="text-xs text-destructive">
                {getErrorMessage(save.error, 'Failed to save tax')}
              </p>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || save.isPending}>
                {editing ? 'Save Changes' : 'Create Tax'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
