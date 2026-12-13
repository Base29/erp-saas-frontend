import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createSupplier,
  updateSupplier,
  fetchAccounts,
  fetchNextSupplierCode,
  fetchSupplierCategories,
  type Supplier,
  type Account,
} from '@/api/tenant'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import AccountCombobox from '@/components/accounts/AccountCombobox'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  supplier_code: z.string().optional().default(''),
  supplier_category_id: z.string().nullable().optional(),
  tax_number: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  default_payable_account_id: z.string().optional(),
  is_active: z.boolean().default(true),
})

type FormValues = z.infer<typeof schema>

interface SupplierModalProps {
  supplier?: Supplier | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function SupplierModal({ supplier, open, onOpenChange }: SupplierModalProps) {
  const qc = useQueryClient()
  const isEdit = !!supplier

  const { data: accountsData } = useQuery({
    queryKey: ['accounts-all'],
    queryFn: () => fetchAccounts({ per_page: -1 }).then((r) => r.data),
    enabled: open,
  })

  const { data: nextSupplierCode } = useQuery({
    queryKey: ['supplier-next-code'],
    queryFn: () => fetchNextSupplierCode().then((r) => r.data.supplier_code),
    enabled: open && !isEdit,
  })

  const { data: categoriesData } = useQuery({
    queryKey: ['supplier-categories-all'],
    queryFn: () => fetchSupplierCategories({ per_page: 500, is_active: 1 }).then((r) => r.data.data),
    enabled: open,
  })
  const categories = categoriesData ?? []

  const accounts: Account[] = useMemo(() => {
    if (!accountsData) return []
    if (Array.isArray(accountsData)) return accountsData
    if (Array.isArray((accountsData as any).data)) return (accountsData as any).data
    return []
  }, [accountsData])

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      is_active: true,
    },
  })

  useEffect(() => {
    if (supplier) {
      reset({
        name: supplier.name,
        supplier_code: supplier.supplier_code,
        supplier_category_id: supplier.supplier_category_id || null,
        tax_number: supplier.tax_number || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        default_payable_account_id: supplier.default_payable_account_id || '',
        is_active: supplier.is_active,
      })
    } else {
      reset({
        name: '',
        supplier_code: nextSupplierCode || '',
        supplier_category_id: null,
        tax_number: '',
        email: '',
        phone: '',
        address: '',
        default_payable_account_id: '',
        is_active: true,
      })
    }
  }, [supplier, reset, open, nextSupplierCode])

  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const payload = { ...v }
      return isEdit ? updateSupplier(supplier!.id, payload) : createSupplier(payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['suppliers'] })
      qc.invalidateQueries({ queryKey: ['supplier-next-code'] })
      onOpenChange(false)
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Supplier' : 'Add New Supplier'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="supplier_code">Supplier Code</Label>
              <Input
                id="supplier_code"
                {...register('supplier_code')}
                readOnly
                disabled
                className="bg-muted font-mono cursor-not-allowed"
                placeholder="Auto-generated (e.g. SUP-00001)"
              />
              {errors.supplier_code && <p className="text-xs text-destructive">{errors.supplier_code.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Supplier Name</Label>
              <Input id="name" {...register('name')} placeholder="Acme Corp" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Vendor Category</Label>
            <Select
              value={watch('supplier_category_id') || '__none__'}
              onValueChange={(val) => setValue('supplier_category_id', val === '__none__' ? null : val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register('email')} placeholder="vendor@example.com" />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...register('phone')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tax_number">Tax Number</Label>
              <Input id="tax_number" {...register('tax_number')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Textarea id="address" {...register('address')} rows={2} />
          </div>

          <div className="space-y-2">
            <Label>Default Payable Account</Label>
            <AccountCombobox
              value={watch('default_payable_account_id') || ''}
              onChange={(val) => setValue('default_payable_account_id', val)}
              accounts={accounts}
              placeholder="Select account…"
            />
          </div>

          <div className="flex items-center gap-2">
             <input type="checkbox" id="is_active" {...register('is_active')} className="rounded border-gray-300" />
             <Label htmlFor="is_active">Active</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || save.isPending}>
              {isSubmitting ? 'Saving...' : 'Save Supplier'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
