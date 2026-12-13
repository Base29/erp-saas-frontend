import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  fetchSupplierCategories,
  createSupplierCategory,
  updateSupplierCategory,
  deleteSupplierCategory,
  previewSequence,
  type SupplierCategory,
} from '@/api/tenant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import DataTable from '@/components/DataTable'
import type { ColumnDef } from '@tanstack/react-table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import SettingsHeaderActions from './SettingsHeaderActions'
import { canWrite } from '@/utils/permissions'

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  is_active: z.boolean().optional(),
})

type FormValues = z.infer<typeof schema>

export default function SupplierCategoriesTab() {
  const queryClient = useQueryClient()
  const role = useAuthStore((s) => s.role)
  const canEdit = canWrite(role, 'settings')

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<SupplierCategory | null>(null)
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['supplier-categories', page],
    queryFn: () => fetchSupplierCategories({ page }).then((r) => r.data),
  })

  const { data: nextCodePreview } = useQuery({
    queryKey: ['sequence-preview', 'supplier_category'],
    queryFn: () => previewSequence('supplier_category').then((r) => r.data.data.next_number),
    enabled: open && !editing,
  })

  const save = useMutation({
    mutationFn: (v: FormValues) => {
      return editing
        ? updateSupplierCategory(editing.id, v)
        : createSupplierCategory(v as Omit<SupplierCategory, 'id'>)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier-categories'] })
      queryClient.invalidateQueries({ queryKey: ['sequence-preview', 'supplier_category'] })
      setOpen(false)
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => deleteSupplierCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier-categories'] })
    },
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', is_active: true },
  })

  const openCreate = () => {
    setEditing(null)
    reset({ name: '', is_active: true })
    setOpen(true)
  }

  const openEdit = (c: SupplierCategory) => {
    setEditing(c)
    reset({
      name: c.name,
      is_active: c.is_active ?? true,
    })
    setOpen(true)
  }

  const columns: ColumnDef<SupplierCategory>[] = [
    {
      accessorKey: 'code',
      header: 'Code',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-primary">
          {row.original.code || '—'}
        </span>
      ),
    },
    { accessorKey: 'name', header: 'Name', enableSorting: true },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.is_active !== false ? 'success' : 'secondary'}>
          {row.original.is_active !== false ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex gap-1 justify-end">
          {canEdit && (
            <>
              <Button size="sm" variant="ghost" onClick={() => openEdit(row.original)}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (confirm('Are you sure you want to delete this vendor category?')) {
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
            <Plus className="h-4 w-4 mr-2" /> Add Category
          </Button>
        )}
      </SettingsHeaderActions>

      <DataTable
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        pagination={data ? { page, per_page: data.per_page, total: data.total } : undefined}
        onPageChange={setPage}
        filterKey="name"
        filterPlaceholder="Search by name…"
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Vendor Category' : 'Add Vendor Category'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Category Code</Label>
              <Input
                value={editing ? (editing.code || '—') : (nextCodePreview || 'Auto-generated (e.g. SCAT-00001)')}
                readOnly
                disabled
                className="bg-muted font-mono cursor-not-allowed"
              />
            </div>
            <div className="space-y-1">
              <Label>Category Name</Label>
              <Input {...register('name')} placeholder="e.g. Raw Material Suppliers" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" {...register('is_active')} className="rounded" />
              Active
            </label>

            {save.isError && <p className="text-xs text-destructive">Failed to save vendor category</p>}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || save.isPending}>
                {editing ? 'Save Changes' : 'Create Category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
