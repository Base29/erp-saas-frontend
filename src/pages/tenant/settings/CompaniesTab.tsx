import { useEffect, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { fetchCompanies, createCompany, updateCompany, uploadCompanyLogo, deleteCompanyLogo, deleteCompany, previewSequence, type Company } from '@/api/tenant'
import { CURRENCIES, DEFAULT_CURRENCY } from '@/utils/currencies'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import DataTable from '@/components/DataTable'
import type { ColumnDef } from '@tanstack/react-table'
import { useAuthStore } from '@/store/authStore'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { MoreHorizontal, Building2, Check, Globe, Mail, Phone, MapPin, Plus, Upload, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import SettingsHeaderActions from './SettingsHeaderActions'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  address: z.string().optional(),
  registration_number: z.string().optional(),
  tax_number: z.string().optional(),
  base_currency: z.string().length(3, 'Base currency must be a 3-letter ISO code'),
})

type FormValues = z.infer<typeof schema>

export default function CompaniesTab() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [editingCompany, setEditingCompany] = useState<Company | null>(null)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null)
  const [removeExistingLogo, setRemoveExistingLogo] = useState(false)
  const [logoError, setLogoError] = useState<string | null>(null)
  const logoInputRef = useRef<HTMLInputElement | null>(null)
  const [page, setPage] = useState(1)
  const { activeCompanyId, setActiveCompanyId, setActiveCompanyCurrency } = useAuthStore()

  const { data: nextCodePreview } = useQuery({
    queryKey: ['sequence-preview', 'company'],
    queryFn: () => previewSequence('company').then((r) => r.data.data.next_number),
    enabled: open && !editingCompany,
  })

  useEffect(() => {
    return () => {
      if (logoPreviewUrl && logoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(logoPreviewUrl)
      }
    }
  }, [logoPreviewUrl])

  const resetLogoState = (existingUrl: string | null = null) => {
    if (logoPreviewUrl && logoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreviewUrl)
    }
    setLogoFile(null)
    setLogoPreviewUrl(existingUrl)
    setRemoveExistingLogo(false)
    setLogoError(null)
    if (logoInputRef.current) {
      logoInputRef.current.value = ''
    }
  }

  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const allowed = ['image/png', 'image/jpeg', 'image/webp']
    if (!allowed.includes(file.type)) {
      setLogoError('Please select a PNG, JPG, or WEBP image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Logo must be 2 MB or smaller.')
      return
    }
    if (logoPreviewUrl && logoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreviewUrl)
    }
    setLogoError(null)
    setLogoFile(file)
    setLogoPreviewUrl(URL.createObjectURL(file))
    setRemoveExistingLogo(false)
  }

  const handleRemoveLogo = () => {
    if (logoPreviewUrl && logoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreviewUrl)
    }
    setLogoFile(null)
    setLogoPreviewUrl(null)
    setRemoveExistingLogo(Boolean(editingCompany?.logo_url))
    setLogoError(null)
    if (logoInputRef.current) {
      logoInputRef.current.value = ''
    }
  }

  const { data, isLoading } = useQuery({
    queryKey: ['companies', page],
    queryFn: () => fetchCompanies({ page }).then((r) => r.data),
  })

  const companies = data?.data ?? []

  const create = useMutation({
    mutationFn: (v: FormValues) => createCompany({
      name: v.name,
      email: v.email || null,
      phone: v.phone || null,
      website: v.website || null,
      address: v.address || null,
      registration_number: v.registration_number || null,
      tax_number: v.tax_number || null,
      base_currency: v.base_currency || DEFAULT_CURRENCY,
      is_active: true,
      logo: logoFile,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      queryClient.invalidateQueries({ queryKey: ['sequence-preview', 'company'] })
      setOpen(false)
      resetLogoState(null)
    },
  })

  const update = useMutation({
    mutationFn: async (v: FormValues) => {
      const companyId = editingCompany!.id
      const res = await updateCompany(companyId, {
        name: v.name,
        email: v.email || null,
        phone: v.phone || null,
        website: v.website || null,
        address: v.address || null,
        registration_number: v.registration_number || null,
        tax_number: v.tax_number || null,
        base_currency: v.base_currency || DEFAULT_CURRENCY,
        is_active: true,
      })
      if (companyId === activeCompanyId && v.base_currency) {
        setActiveCompanyCurrency(v.base_currency)
      }
      if (logoFile) {
        return uploadCompanyLogo(companyId, logoFile)
      }
      if (removeExistingLogo) {
        return deleteCompanyLogo(companyId)
      }
      return res
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      queryClient.invalidateQueries({ queryKey: ['sequence-preview', 'company'] })
      setOpen(false)
      resetLogoState(null)
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => deleteCompany(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['companies'] }),
  })

  const { register, handleSubmit, reset, control, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      base_currency: DEFAULT_CURRENCY,
    },
  })

  const onSubmit = (v: FormValues) => {
    if (editingCompany) {
      update.mutate(v)
    } else {
      create.mutate(v)
    }
  }

  const handleEdit = (company: Company) => {
    setEditingCompany(company)
    resetLogoState(company.logo_url ?? null)
    reset({
      name: company.name,
      email: company.email ?? '',
      phone: company.phone ?? '',
      website: company.website ?? '',
      address: company.address ?? '',
      registration_number: company.registration_number ?? '',
      tax_number: company.tax_number ?? '',
      base_currency: company.base_currency || DEFAULT_CURRENCY,
    })
    setOpen(true)
  }

  const columns: ColumnDef<Company>[] = [
    {
      accessorKey: 'code',
      header: 'Code',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-primary">
          {row.original.code || '—'}
        </span>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Company Name',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {row.original.logo_url ? (
            <img
              src={row.original.logo_url}
              alt={row.original.name}
              className="w-8 h-8 rounded object-contain p-0.5 border border-border/60 bg-background shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Building2 size={16} />
            </div>
          )}
          <div>
            <div className="font-medium flex items-center gap-2">
              {row.original.name}
              {activeCompanyId === row.original.id && (
                <Badge variant="success" className="h-4 px-1 text-[10px]">Active</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground">{row.original.email}</div>
          </div>
        </div>
      )
    },
    {
      accessorKey: 'registration_number',
      header: 'Reg #',
    },
    {
      accessorKey: 'tax_number',
      header: 'Tax #',
    },
    {
      accessorKey: 'base_currency',
      header: 'Base Currency',
      cell: ({ row }) => (
        <Badge variant="outline" className="font-mono text-xs">
          {row.original.base_currency || DEFAULT_CURRENCY}
        </Badge>
      ),
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.is_active ? 'success' : 'secondary'}>
          {row.original.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <div className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm"><MoreHorizontal size={16} /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setActiveCompanyId(row.original.id)}>
                <Check size={14} className="mr-2" /> Set as Active
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleEdit(row.original)}>Edit Details</DropdownMenuItem>
              <DropdownMenuItem 
                className="text-destructive"
                onClick={() => {
                  if (confirm('Are you sure you want to delete this company?')) {
                    remove.mutate(row.original.id)
                  }
                }}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <SettingsHeaderActions>
        <Button size="sm" onClick={() => { setEditingCompany(null); resetLogoState(null); reset({ name: '', email: '', phone: '', website: '', address: '', registration_number: '', tax_number: '', base_currency: DEFAULT_CURRENCY }); setOpen(true) }}>
          <Plus className="h-4 w-4 mr-2" /> Add Company
        </Button>
      </SettingsHeaderActions>

      <DataTable
        columns={columns}
        data={companies}
        isLoading={isLoading}
        pagination={data ? { page, per_page: data.per_page, total: data.total } : undefined}
        onPageChange={setPage}
        filterKey="name"
        filterPlaceholder="Search companies…"
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCompany ? 'Edit Company' : 'Add New Company'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Company Code</Label>
              <Input
                value={editingCompany ? (editingCompany.code || '—') : (nextCodePreview || 'Auto-generated (e.g. CMP-00001)')}
                readOnly
                disabled
                className="bg-muted font-mono cursor-not-allowed"
              />
            </div>

            {/* Company Logo Upload */}
            <div className="flex items-center gap-4 p-3 rounded-lg border border-border/60 bg-muted/20">
              {logoPreviewUrl ? (
                <img
                  src={logoPreviewUrl}
                  alt="Company logo preview"
                  className="h-14 w-14 rounded-lg object-contain p-1 border border-border/60 bg-background shrink-0"
                />
              ) : (
                <div className="h-14 w-14 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Building2 size={24} />
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-1.5">
                <Label className="text-xs font-medium">Company Logo</Label>
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoSelect}
                    className="hidden"
                    id="c-logo-input"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1.5"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {logoPreviewUrl ? 'Change Logo' : 'Upload Logo'}
                  </Button>
                  {logoPreviewUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground hover:text-destructive gap-1"
                      onClick={handleRemoveLogo}
                    >
                      <X className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">PNG, JPG or WEBP (32×32 to 2000×2000 px, max 2 MB).</p>
                {logoError && <p className="text-xs text-destructive">{logoError}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1">
                <Label htmlFor="c-name">Company Name</Label>
                <Input id="c-name" {...register('name')} placeholder="e.g. Acme Corp" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              
              <div className="space-y-1">
                <Label htmlFor="c-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input id="c-email" className="pl-8" {...register('email')} placeholder="office@acme.com" />
                </div>
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="c-phone">Phone</Label>
                <div className="relative">
                  <Phone className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input id="c-phone" className="pl-8" {...register('phone')} placeholder="+1 234..." />
                </div>
              </div>

              <div className="col-span-2 space-y-1">
                <Label htmlFor="c-website">Website</Label>
                <div className="relative">
                  <Globe className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input id="c-website" className="pl-8" {...register('website')} placeholder="https://..." />
                </div>
              </div>

              <div className="col-span-2 space-y-1">
                <Label htmlFor="c-address">Address</Label>
                <div className="relative">
                  <MapPin className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input id="c-address" className="pl-8" {...register('address')} />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="c-reg">Reg. Number</Label>
                <Input id="c-reg" {...register('registration_number')} />
              </div>

              <div className="space-y-1">
                <Label htmlFor="c-tax">Tax Number</Label>
                <Input id="c-tax" {...register('tax_number')} />
              </div>

              <div className="col-span-2 space-y-1">
                <Label htmlFor="c-currency">Base Currency</Label>
                <Controller
                  name="base_currency"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value || DEFAULT_CURRENCY} onValueChange={field.onChange}>
                      <SelectTrigger id="c-currency">
                        <SelectValue placeholder="Select base currency" />
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c.code} value={c.code}>
                            {c.code} — {c.name} ({c.symbol})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-[11px] text-muted-foreground">Used as the default currency for all transactions and reports in this company.</p>
                {errors.base_currency && <p className="text-xs text-destructive">{errors.base_currency.message}</p>}
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {editingCompany ? 'Save Changes' : 'Create Company'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
