import type { ReactNode } from 'react'
import { useActiveCompany } from '@/hooks/useActiveCompany'

interface PrintCompanyHeaderProps {
  title: string
  subtitle?: string
  meta?: ReactNode
}

export default function PrintCompanyHeader({ title, subtitle, meta }: PrintCompanyHeaderProps) {
  const company = useActiveCompany()

  return (
    <div className="hidden print:flex items-start justify-between gap-6 border-b border-gray-300 pb-4 mb-6">
      <div className="flex items-start gap-3">
        {company?.logo_url && (
          <img
            src={company.logo_url}
            alt={company.name}
            className="h-14 w-auto max-w-[160px] object-contain"
          />
        )}
        <div className="space-y-0.5">
          {company?.name && (
            <div className="text-base font-bold text-black">{company.name}</div>
          )}
          {company?.address && (
            <div className="text-xs text-gray-600">{company.address}</div>
          )}
          {(company?.phone || company?.email) && (
            <div className="text-xs text-gray-600">
              {[company.phone, company.email].filter(Boolean).join(' · ')}
            </div>
          )}
          {company?.tax_number && (
            <div className="text-xs text-gray-600">Tax / NTN: {company.tax_number}</div>
          )}
        </div>
      </div>

      <div className="text-right shrink-0">
        <h2 className="text-xl font-bold tracking-tight text-black uppercase">{title}</h2>
        {subtitle && (
          <div className="text-sm font-semibold text-gray-800 mt-0.5">{subtitle}</div>
        )}
        {meta && (
          <div className="text-xs text-gray-600 mt-1 space-y-0.5">{meta}</div>
        )}
      </div>
    </div>
  )
}
