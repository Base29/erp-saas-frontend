import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { setToken } from '@/api/client'
import apiClient from '@/api/client'

export type UserRole =
  | 'super_admin'
  | 'tenant_admin'
  | 'accountant'
  | 'sales_manager'
  | 'sales_person'
  | 'inventory_manager'
  | 'viewer'

export interface AuthUser {
  id: number | string
  name: string
  email: string
  role?: UserRole
  permissions?: string[]
}

interface AuthState {
  token: string | null
  user: AuthUser | null
  role: UserRole | null
  permissions: string[]
  isPlatform: boolean
  activeModules: string[]
  activeCompanyId: string | null
  activeCompanyCurrency: string
  login: (token: string, user: AuthUser, isPlatform?: boolean, initialModules?: string[], initialCompanyId?: string | null) => Promise<void>
  logout: () => void
  setUser: (user: AuthUser) => void
  setPermissions: (permissions: string[]) => void
  setActiveModules: (modules: string[]) => void
  setActiveCompanyId: (id: string | null) => void
  setActiveCompanyCurrency: (currency: string) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      role: null,
      permissions: [],
      isPlatform: false,
      activeModules: [],
      activeCompanyId: null,
      activeCompanyCurrency: 'PKR',

      login: async (token, user, isPlatform = false, initialModules?: string[], initialCompanyId?: string | null) => {
        setToken(token)
        const modules = initialModules ?? []
        set({
          token,
          user,
          role: user.role ?? null,
          permissions: user.permissions ?? [],
          isPlatform,
          activeModules: modules,
          activeCompanyId: initialCompanyId ?? null,
        })

        // Fetch active modules for tenant users if not already provided in login response
        if (!isPlatform && modules.length === 0) {
          try {
            const res = await apiClient.get<{ data: string[] }>('/v1/settings/active-modules')
            set({ activeModules: res.data.data ?? [] })
          } catch {
            // Non-fatal: default to empty (all modules treated as inactive)
          }
        }
      },

      logout: () => {
        setToken(null)
        set({ token: null, user: null, role: null, permissions: [], isPlatform: false, activeModules: [], activeCompanyId: null, activeCompanyCurrency: 'PKR' })
      },

      setUser: (user) => {
        set({ user, role: user.role ?? null, permissions: user.permissions ?? [] })
      },

      setPermissions: (permissions) => {
        set({ permissions })
      },

      setActiveModules: (modules) => {
        set({ activeModules: modules })
      },

      setActiveCompanyId: (id) => {
        set({ activeCompanyId: id })
      },

      setActiveCompanyCurrency: (currency) => {
        set({ activeCompanyCurrency: currency || 'PKR' })
      },
    }),
    {
      name: 'auth-storage',
      // Rehydrate the in-memory token on store load so axios interceptor has it
      onRehydrateStorage: () => (state) => {
        if (state?.token) setToken(state.token)
      },
    }
  )
)
