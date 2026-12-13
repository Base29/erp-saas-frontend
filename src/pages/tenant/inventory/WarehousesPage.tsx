import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil } from 'lucide-react'
import { fetchWarehouses, createWarehouse, updateWarehouse, previewSequence, fetchUsers, type Warehouse } from '@/api/tenant'
import DataTable from '@/components/DataTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuthStore } from '@/store/authStore'
import { canWrite } from '@/utils/permissions'
import type { ColumnDef } from '@tanstack/react-table'

const schema = z.object({
  warehouse_code: z.string().max(50, 'Max 50 characters').optional().default(''),
  warehouse_name: z.string().min(1, 'Required'),
  location_description: z.string().nullable().default(null),
  manager_id: z.string().nullable().optional().default(null),
  manager_name: z.string().nullable().optional().default(null),
  contact_number: z.string().nullable().optional().default(null),
  contact_email: z.string().email('Invalid email').nullable().optional().or(z.literal('')).default(null),
  is_active: z.boolean().default(true),
})

type FormValues = z.infer<typeof schema>

export default function WarehousesPage() {
  const qc = useQueryClient()
  const role = useAuthStore((s) => s.role)
  const canEdit = canWrite(role, 'inventory')

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Warehouse | null>(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  const queryParams: Record<string, string | number | boolean> = { page }
  if (search.trim()) queryParams.search = search.trim()
  if (status && status !== '__all__') queryParams.is_active = status === 'active'

  const { data, isLoading } = useQuery({
    queryKey: ['warehouses', queryParams],
    queryFn: () => fetchWarehouses(queryParams).then((r) => r.data),
  })

  const { data: nextCodePreview } = useQuery({
    queryKey: ['sequence-preview', 'warehouse'],
    queryFn: () => previewSequence('warehouse').then((r) => r.data.data.next_number),
    enabled: open && !editing,
  })

  const { data: usersData } = useQuery({
    queryKey: ['users-active-dropdown'],
    queryFn: () => fetchUsers({ is_active: 1, per_page: 500 }).then((r) => r.data.data).catch(() => []),
    enabled: open,
  })
  const users = usersData ?? []

  const warehouses = data?.data ?? []

  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const payload = {
        ...v,
        manager_id: v.manager_id || null,
        manager_name: v.manager_name || null,
        contact_number: v.contact_number || null,
        contact_email: v.contact_email || null,
      }
      return editing ? updateWarehouse(editing.id, payload) : createWarehouse(payload as Omit<Warehouse, 'id'>)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['warehouses'] })
      qc.invalidateQueries({ queryKey: ['sequence-preview', 'warehouse'] })
      setOpen(false)
    },
  })

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) })

  const openCreate = () => {
    setEditing(null)
    reset({
      warehouse_code: '',
      warehouse_name: '',
      location_description: null,
      manager_id: null,
      manager_name: null,
      contact_number: null,
      contact_email: null,
      is_active: true,
    })
    setOpen(true)
  }

  const openEdit = (w: Warehouse) => {
    setEditing(w)
    reset({
      warehouse_code: w.warehouse_code,
      warehouse_name: w.warehouse_name,
      location_description: w.location_description,
      manager_id: w.manager_id ?? null,
      manager_name: w.manager_name ?? null,
      contact_number: w.contact_number ?? null,
      contact_email: w.contact_email ?? null,
      is_active: w.is_active,
    })
    setOpen(true)
  }

  const columns: ColumnDef<Warehouse>[] = [
    { accessorKey: 'warehouse_code', header: 'Code', enableSorting: true },
    { accessorKey: 'warehouse_name', header: 'Name', enableSorting: true },
    { accessorKey: 'location_description', header: 'Location', cell: ({ row }) => row.original.location_description ?? '—' },
    {
      id: 'manager',
      header: 'WH Manager',
      cell: ({ row }) => row.original.manager?.name || row.original.manager_name || '—',
    },
    {
      accessorKey: 'contact_number',
      header: 'Contact #',
      cell: ({ row }) => row.original.contact_number || '—',
    },
    { accessorKey: 'is_active', header: 'Status', cell: ({ row }) => <Badge variant={row.original.is_active ? 'success' : 'secondary'}>{row.original.is_active ? 'Active' : 'Inactive'}</Badge> },
    ...(canEdit ? [{
      id: 'actions', header: '',
      cell: ({ row }: { row: { original: Warehouse } }) => (
        <Button size="sm" variant="ghost" onClick={() => openEdit(row.original)}><Pencil className="h-3.5 w-3.5" /></Button>
      ),
    } as ColumnDef<Warehouse>] : []),
  ]

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Warehouses</h1>
          <p className="text-sm text-muted-foreground">Manage storage locations</p>
        </div>
        {canEdit && <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 mr-1" /> New Warehouse</Button>}
      </div>

      <DataTable
        columns={columns}
        data={warehouses}
        isLoading={isLoading}
        pagination={data ? { page, per_page: data.per_page, total: data.total } : undefined}
        onPageChange={setPage}
        filterKey="search"
        filterPlaceholder="Search warehouses by code, name or location…"
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        hasActiveFilters={Boolean(search || (status && status !== '__all__'))}
        onClearFilters={() => {
          setSearch('')
          setStatus('')
          setPage(1)
        }}
        toolbarExtra={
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
        }
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Warehouse' : 'New Warehouse'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Warehouse Code</Label>
              <Input
                value={editing ? editing.warehouse_code : (nextCodePreview || 'Auto-generated (e.g. WH-00001)')}
                readOnly
                disabled
                className="bg-muted font-mono cursor-not-allowed"
              />
              {errors.warehouse_code && <p className="text-xs text-destructive">{errors.warehouse_code.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Warehouse Name</Label>
              <Input {...register('warehouse_name')} placeholder="Main Warehouse" />
              {errors.warehouse_name && <p className="text-xs text-destructive">{errors.warehouse_name.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Location</Label>
              <Input {...register('location_description')} placeholder="Optional location description" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>WH Manager (User)</Label>
                <Select
                  value={watch('manager_id') || '__none__'}
                  onValueChange={(val) => {
                    const id = val === '__none__' ? null : val
                    setValue('manager_id', id)
                    const selectedUser = users.find((u) => u.id === id)
                    if (selectedUser && !watch('manager_name')) {
                      setValue('manager_name', selectedUser.name)
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">None / Custom</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Manager / Contact Name</Label>
                <Input {...register('manager_name')} placeholder="Responsible person" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Contact #</Label>
                <Input {...register('contact_number')} placeholder="+92 300 0000000" />
              </div>
              <div className="space-y-1">
                <Label>Contact Email</Label>
                <Input {...register('contact_email')} type="email" placeholder="wh@company.com" />
                {errors.contact_email && <p className="text-xs text-destructive">{errors.contact_email.message}</p>}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded border" {...register('is_active')} />
              Active
            </label>
            {save.isError && <p className="text-xs text-destructive">Failed to save warehouse</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting || save.isPending}>{editing ? 'Save' : 'Create'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
