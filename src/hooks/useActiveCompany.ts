import { useQuery } from '@tanstack/react-query'
import { fetchCompanies, type Company } from '@/api/tenant'
import { useAuthStore } from '@/store/authStore'

export function useCompaniesList() {
  const token = useAuthStore((s) => s.token)

  return useQuery<Company[]>({
    queryKey: ['companies', 'switcher'],
    queryFn: () => fetchCompanies({ per_page: 100 }).then((res) => res.data.data ?? []),
    enabled: Boolean(token),
    staleTime: 60_000,
  })
}

export function useActiveCompany(): Company | undefined {
  const activeCompanyId = useAuthStore((s) => s.activeCompanyId)
  const { data: companies = [] } = useCompaniesList()
  return companies.find((c) => c.id === activeCompanyId) ?? companies[0]
}
