import { useState } from 'react'
import axios from 'axios'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import SettingsHeaderActions from './SettingsHeaderActions'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  fetchFiscalPeriods,
  createFiscalPeriod,
  updateFiscalPeriod,
  closeFiscalPeriod,
  deleteFiscalPeriod,
  type FiscalPeriod,
} from '@/api/tenant'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import DataTable from '@/components/DataTable'
import { formatDate } from '@/utils/format'
import { useAuthStore } from '@/store/authStore'
import { canWrite } from '@/utils/permissions'
import type { ColumnDef } from '@tanstack/react-table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'

const schema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    start_date: z.string().min(1, 'Start date is required'),
    end_date: z.string().min(1, 'End date is required'),
  })
  .refine((data) => !data.start_date || !data.end_date || data.end_date > data.start_date, {
    message: 'End date must be after start date',
    path: ['end_date'],
  })

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined
    const firstFieldError = data?.errors ? Object.values(data.errors).flat()[0] : undefined
    return firstFieldError || data?.message || fallback
  }
  return fallback
}

type FormValues = z.infer<typeof schema>

export default function FiscalPeriodsTab() {
  const queryClient = useQueryClient()
  const role = useAuthStore((s) => s.role)
  const canEditSettings = canWrite(role, 'settings')

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<FiscalPeriod | null>(null)
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['fiscal-periods', page],
    queryFn: () => fetchFiscalPeriods({ page }).then((r) => r.data),
  })

  const periods = data?.data ?? []

  const save = useMutation({
    mutationFn: (v: FormValues) =>
      editing ? updateFiscalPeriod(editing.id, v) : createFiscalPeriod(v),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fiscal-periods'] })
      setOpen(false)
      setEditing(null)
    },
  })

  const close = useMutation({
    mutationFn: (id: string) => closeFiscalPeriod(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['fiscal-periods'] }),
  })

  const remove = useMutation({
    mutationFn: (id: string) => deleteFiscalPeriod(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['fiscal-periods'] }),
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const openCreate = () => {
    setEditing(null)
    reset({ name: '', start_date: '', end_date: '' })
    save.reset()
    setOpen(true)
  }

  const openEdit = (period: FiscalPeriod) => {
    setEditing(period)
    reset({
      name: period.name,
      start_date: period.start_date.slice(0, 10),
      end_date: period.end_date.slice(0, 10),
    })
    save.reset()
    setOpen(true)
  }

  const onSubmit = (v: FormValues) => save.mutate(v)

  const columns: ColumnDef<FiscalPeriod>[] = [
    { accessorKey: 'name', header: 'Name', enableSorting: true },
    { accessorKey: 'start_date', header: 'Start', enableSorting: true, cell: ({ row }) => formatDate(row.original.start_date) },
    { accessorKey: 'end_date', header: 'End', enableSorting: true, cell: ({ row }) => formatDate(row.original.end_date) },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'open' ? 'success' : 'secondary'}>
          {row.original.status}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const period = row.original
        const isClosed = period.status === 'closed'
        const hasRelated = Boolean(period.has_related_data)
        const locked = isClosed || hasRelated
        const lockReason = isClosed
          ? 'Closed fiscal periods cannot be edited or deleted'
          : hasRelated
            ? 'Fiscal periods with related data cannot be edited or deleted'
            : undefined

        return (
          <div className="flex items-center justify-end gap-1">
            {canEditSettings && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  title={lockReason ?? 'Edit fiscal period'}
                  disabled={locked}
                  onClick={() => openEdit(period)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  title={lockReason ?? 'Delete fiscal period'}
                  disabled={locked || remove.isPending}
                  onClick={() => {
                    if (confirm(`Are you sure you want to delete "${period.name}"?`)) {
                      remove.mutate(period.id)
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
                {!isClosed && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => close.mutate(period.id)}
                    disabled={close.isPending}
                  >
                    Close
                  </Button>
                )}
              </>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-4">
      <SettingsHeaderActions>
        {canEditSettings && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" /> Add Period
          </Button>
        )}
      </SettingsHeaderActions>

      {remove.isError && (
        <p className="text-xs text-destructive">
          {getErrorMessage(remove.error, 'Failed to delete period')}
        </p>
      )}

      <DataTable
        columns={columns}
        data={periods}
        isLoading={isLoading}
        pagination={data ? { page, per_page: data.per_page, total: data.total } : undefined}
        onPageChange={setPage}
        filterKey="name"
        filterPlaceholder="Search by name…"
      />

      <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setEditing(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Fiscal Period' : 'New Fiscal Period'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="fp-name">Name</Label>
              <Input id="fp-name" {...register('name')} placeholder="e.g. FY 2025-26" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="fp-start">Start Date</Label>
              <Input id="fp-start" type="date" {...register('start_date')} />
              {errors.start_date && <p className="text-xs text-destructive">{errors.start_date.message}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="fp-end">End Date</Label>
              <Input id="fp-end" type="date" {...register('end_date')} />
              {errors.end_date && <p className="text-xs text-destructive">{errors.end_date.message}</p>}
            </div>
            {save.isError && (
              <p className="text-xs text-destructive">
                {getErrorMessage(save.error, editing ? 'Failed to update period' : 'Failed to create period')}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting || save.isPending}>
                {editing ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
