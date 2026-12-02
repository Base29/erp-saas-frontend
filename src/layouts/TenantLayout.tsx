import { useState, useEffect, useMemo } from 'react'
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  BookOpen,
  ShoppingCart,
  Package,
  Settings,
  LogOut,
  Users,
  FileText,
  CreditCard,
  Target,
  RefreshCcw,
  PieChart,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Building2,
  ChevronDown,
  Check,
  Blocks,
  Calendar,
  Percent,
  Network,
  ListOrdered,
  UserCog,
  ShieldCheck,
  UploadCloud,
  Search,
  FolderGit2,
  BarChart3,
  ShoppingBag,
  ClipboardList,
  Layers,
  Wrench,
  AlertTriangle,
  AlertOctagon,
  Clock,
  Megaphone,
  Factory,
  Cpu,
  KeyRound,
} from 'lucide-react'
import { ChangePasswordDialog } from '@/components/tenant/ChangePasswordDialog'
import { useAuthStore, type UserRole } from '@/store/authStore'
import { tenantLogout, tenantMe } from '@/api/tenant'
import { canAccessSection, isModuleActive, isExtensionActive, ROLE_LABELS, hasPermission } from '@/utils/permissions'
import { Button } from '@/components/ui/button'
import NotificationBell from '@/components/NotificationBell'
import { useQueryClient, useQuery } from '@tanstack/react-query'
import apiClient from '@/api/client'
import { fetchCompanies, fetchSubscription, type Company } from '@/api/tenant'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ThemeToggle } from '@/components/ThemeToggle'
import { GenieHeaderButton, GenieFloatingTrigger } from '@/components/genie/GenieTrigger'
import { GenieAssistantDrawer } from '@/components/genie/GenieAssistantDrawer'
import { useGenieStore } from '@/store/genieStore'
import { useAppVersion } from '@/utils/version'

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  section?: string | null
  moduleKey?: string | null
  extensionKey?: string | null
}

interface NavSection {
  section: string | null
  moduleKey: string | null
  items: NavItem[]
  groupLabel?: string
  icon?: React.ComponentType<{ className?: string }>
}

const navSections: NavSection[] = [
  {
    section: null, // always visible
    moduleKey: null,
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    icon: LayoutDashboard,
  },
  {
    section: 'accounts',
    moduleKey: 'accounts',
    items: [
      { to: '/accounts/chart-of-accounts', label: 'Chart of Accounts', icon: BookOpen },
      { to: '/accounts/journal-vouchers', label: 'Journal Vouchers', icon: BookOpen },
      { to: '/accounts/cost-centers', label: 'Cost Centers', icon: Target },
      { to: '/accounts/bank-reconciliation', label: 'Bank Reconciliation', icon: RefreshCcw },
      { to: '/accounts/budgets', label: 'Budgeting', icon: PieChart },
    ],
    groupLabel: 'Accounts',
    icon: BookOpen,
  },
  {
    section: 'sales',
    moduleKey: 'sales',
    items: [
      { to: '/sales/customers', label: 'Customers', icon: Users },
      { to: '/sales/price-lists', label: 'Price Lists', icon: ShoppingCart },
      { to: '/sales/quotations', label: 'Quotations', icon: FileText },
      { to: '/sales/orders', label: 'Sale Orders', icon: ShoppingCart },
      { to: '/sales/invoices', label: 'Invoices', icon: FileText },
      { to: '/sales/receipts', label: 'Receipts', icon: CreditCard },
      { to: '/sales/credit-notes', label: 'Credit Notes', icon: FileText },
      { to: '/sales/gate-passes', label: 'Gate Passes', icon: Package },
    ],
    groupLabel: 'Sales',
    icon: ShoppingCart,
  },
  {
    section: 'inventory',
    moduleKey: 'inventory',
    items: [
      { to: '/inventory/items', label: 'Items', icon: Package },
      { to: '/inventory/warehouses', label: 'Warehouses', icon: Building2 },
      { to: '/inventory/goods-receipts', label: 'Goods Receipts', icon: Package },
      { to: '/inventory/goods-issues', label: 'Goods Issues', icon: Package },
      { to: '/inventory/transfers', label: 'Stock Transfers', icon: RefreshCcw },
    ],
    groupLabel: 'Inventory',
    icon: Package,
  },
  {
    section: 'projects',
    moduleKey: 'projects',
    items: [
      { to: '/projects', label: 'All Projects', icon: FolderGit2 },
    ],
    groupLabel: 'Projects',
    icon: FolderGit2,
  },
  {
    section: 'procurement',
    moduleKey: 'procurement',
    items: [
      { to: '/procurement/suppliers', label: 'Suppliers', icon: Users },
      { to: '/procurement/requisitions', label: 'Requisitions', icon: ClipboardList },
      { to: '/procurement/rfqs', label: 'Sourcing & RFQs', icon: Layers },
      { to: '/procurement/orders', label: 'Purchase Orders', icon: ShoppingBag },
      { to: '/procurement/purchase-invoices', label: 'Purchase Invoices', icon: FileText },
      { to: '/procurement/supplier-payments', label: 'Supplier Payments', icon: CreditCard },
    ],
    groupLabel: 'Procurement',
    icon: ShoppingBag,
  },
  {
    section: 'manufacturing',
    moduleKey: 'manufacturing',
    items: [
      { to: '/manufacturing', label: 'Overview', icon: LayoutDashboard },
      { to: '/manufacturing/resources', label: 'Resources', icon: Cpu },
      { to: '/manufacturing/boms', label: 'Bills of Materials', icon: Layers },
      { to: '/manufacturing/plans', label: 'Production Plans', icon: ClipboardList },
      { to: '/manufacturing/orders', label: 'Work Orders', icon: ListOrdered },
      { to: '/manufacturing/daily-production', label: 'Daily Production', icon: Clock },
      { to: '/manufacturing/packing', label: 'Packing Station', icon: Package },
      { to: '/manufacturing/moulds', label: 'Plastics Moulds', icon: Wrench, extensionKey: 'plastics_molding' },
      { to: '/manufacturing/crusher', label: 'Crusher & Regrind', icon: RefreshCcw, extensionKey: 'plastics_molding' },
    ],
    groupLabel: 'Manufacturing',
    icon: Factory,
  },
  {
    section: 'reports',
    moduleKey: null,
    items: [
      { to: '/accounts/reports/general-ledger', label: 'General Ledger', icon: BookOpen, section: 'accounts', moduleKey: 'accounts' },
      { to: '/accounts/reports/trial-balance', label: 'Trial Balance', icon: BookOpen, section: 'accounts', moduleKey: 'accounts' },
      { to: '/accounts/reports/profit-and-loss', label: 'Profit & Loss', icon: BookOpen, section: 'accounts', moduleKey: 'accounts' },
      { to: '/accounts/reports/balance-sheet', label: 'Balance Sheet', icon: BookOpen, section: 'accounts', moduleKey: 'accounts' },
      { to: '/accounts/reports/cash-flow', label: 'Cash Flow', icon: BookOpen, section: 'accounts', moduleKey: 'accounts' },
      { to: '/accounts/reports/equity-changes', label: 'Equity Changes', icon: BookOpen, section: 'accounts', moduleKey: 'accounts' },
      { to: '/accounts/reports/customer-statement', label: 'Customer Statement', icon: BookOpen, section: 'accounts', moduleKey: 'accounts' },
      { to: '/accounts/reports/supplier-statement', label: 'Supplier Statement', icon: BookOpen, section: 'accounts', moduleKey: 'accounts' },
      { to: '/sales/reports', label: 'Sales Reports', icon: BookOpen, section: 'sales', moduleKey: 'sales' },
      { to: '/inventory/reports', label: 'Inventory Reports', icon: BookOpen, section: 'inventory', moduleKey: 'inventory' },
      { to: '/manufacturing/reports', label: 'Manufacturing Reports', icon: BarChart3, section: 'manufacturing', moduleKey: 'manufacturing' },
    ],
    groupLabel: 'Reports',
    icon: BarChart3,
  },
  {
    section: 'settings',
    moduleKey: null,
    items: [
      { to: '/settings', label: 'Overview', icon: Settings },
      { to: '/settings/companies', label: 'Companies', icon: Building2 },
      { to: '/settings/modules', label: 'Active Modules', icon: Blocks },
      { to: '/settings/fiscal', label: 'Fiscal Periods', icon: Calendar },
      { to: '/settings/tax', label: 'Tax Settings', icon: Percent },
      { to: '/settings/account-categories', label: 'Account Categories', icon: Network },
      { to: '/settings/sequences', label: 'Sequences', icon: ListOrdered },
      { to: '/settings/categories', label: 'Product Categories', icon: Package },
      { to: '/settings/customer-categories', label: 'Customer Categories', icon: Users },
      { to: '/settings/users', label: 'Users', icon: UserCog },
      { to: '/settings/roles', label: 'Roles & Permissions', icon: ShieldCheck },
      { to: '/settings/subscription', label: 'Subscription', icon: CreditCard },
      { to: '/settings/data-migration', label: 'Bulk Upload & Migration', icon: UploadCloud },
    ],
    groupLabel: 'Settings',
    icon: Settings,
  },
]

const EXACT_MATCH_ROUTES = new Set(['/dashboard', '/manufacturing', '/projects', '/settings'])

export function isItemActive(itemTo: string, pathname: string): boolean {
  if (EXACT_MATCH_ROUTES.has(itemTo)) {
    return pathname === itemTo
  }
  return pathname === itemTo || pathname.startsWith(`${itemTo}/`)
}

export function getActiveGroup(pathname: string, role?: UserRole | null): string | null {
  for (const group of navSections) {
    if (group.groupLabel) {
      if (group.section && role && !canAccessSection(role, group.section)) continue
      if (group.moduleKey && !isModuleActive(group.moduleKey)) continue
      const hasActiveItem = group.items.some((item) => {
        if (item.section && role && !canAccessSection(role, item.section)) return false
        if (item.moduleKey && !isModuleActive(item.moduleKey)) return false
        if (item.extensionKey && !isExtensionActive(item.extensionKey)) return false
        return isItemActive(item.to, pathname)
      })
      if (hasActiveItem) {
        return group.groupLabel
      }
    }
  }
  return null
}

interface SidebarContentProps {
  collapsed?: boolean
  onNavItemClick?: () => void
  role: UserRole | null
  user: { name?: string; email?: string } | null
  onLogout: () => void
  onChangePassword: () => void
  pathname: string
  expandedGroup: string | null
  onToggleGroup: (groupLabel: string) => void
}

function SidebarContent({
  collapsed = false,
  onNavItemClick = () => {},
  role,
  user,
  onLogout,
  onChangePassword,
  pathname,
  expandedGroup,
  onToggleGroup,
}: SidebarContentProps) {
  const version = useAppVersion()

  return (
    <>
      <div className={cn('h-16 px-4 border-b border-border/70 shrink-0 flex items-center', collapsed ? 'justify-center' : 'justify-between')}>
        {!collapsed ? (
          <div className="flex items-center gap-2 px-1 overflow-hidden select-none">
            <span className="text-xl font-extrabold tracking-tight text-foreground">
              Genie{' '}
              <span className="bg-gradient-to-r from-primary via-indigo-500 to-purple-500 bg-clip-text text-transparent font-bold">
                Cloud
              </span>
            </span>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-primary/10 text-primary border border-primary/20">
              {version}
            </span>
          </div>
        ) : (
          <div
            title={`Genie Cloud ${version}`}
            className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center font-bold text-primary text-base shadow-subtle select-none"
          >
            G
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
        {navSections.map((group, gi) => {
          if (group.section && !canAccessSection(role, group.section)) return null
          if (group.moduleKey && !isModuleActive(group.moduleKey)) return null

          const visibleItems = group.items.filter((item) => {
            if (item.section && !canAccessSection(role, item.section)) return false
            if (item.moduleKey && !isModuleActive(item.moduleKey)) return false
            if (item.extensionKey && !isExtensionActive(item.extensionKey)) return false
            return true
          })

          if (visibleItems.length === 0) return null

          const isExpanded = !group.groupLabel || expandedGroup === group.groupLabel

          return (
            <div key={gi} className="space-y-0.5">
              {group.groupLabel && !collapsed && (
                <button
                  type="button"
                  onClick={() => onToggleGroup(group.groupLabel!)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 hover:text-foreground transition-colors group select-none rounded-md"
                >
                  <span>{group.groupLabel}</span>
                  <ChevronDown
                    size={13}
                    className={cn('transition-transform duration-200 text-muted-foreground/60 group-hover:text-foreground', isExpanded ? 'rotate-0' : '-rotate-90')}
                  />
                </button>
              )}

              {collapsed && group.icon && (
                <div className="flex justify-center py-1">
                  <NavLink
                    to={visibleItems[0].to}
                    title={group.groupLabel || visibleItems[0].label}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center justify-center rounded-lg p-2.5 transition-all duration-150',
                        isActive || visibleItems.some((item) => isItemActive(item.to, pathname))
                          ? 'bg-primary text-primary-foreground shadow-subtle'
                          : 'text-muted-foreground hover:bg-accent/80 hover:text-foreground'
                      )
                    }
                  >
                    <group.icon className="h-4 w-4" />
                  </NavLink>
                </div>
              )}

              <div
                className={cn(
                  'space-y-0.5 overflow-hidden transition-all duration-200',
                  !isExpanded || collapsed ? 'max-h-0 opacity-0 pointer-events-none' : 'max-h-[1000px] opacity-100'
                )}
              >
                {visibleItems.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={EXACT_MATCH_ROUTES.has(to)}
                    onClick={onNavItemClick}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all duration-150',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-subtle font-semibold'
                          : 'text-muted-foreground hover:bg-accent/70 hover:text-foreground',
                        collapsed && 'hidden'
                      )
                    }
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          )
        })}
      </nav>

      {/* User & Logout Footer */}
      <div className={cn('p-3 border-t border-border/70 shrink-0 bg-card/50', collapsed && 'p-2 flex justify-center')}>
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 overflow-hidden min-w-0">
              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-semibold text-xs flex items-center justify-center shrink-0">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="overflow-hidden min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{user?.name}</p>
                <div className="flex items-center gap-1.5">
                  <p className="text-[10px] text-muted-foreground truncate">{role ? ROLE_LABELS[role] : user?.email}</p>
                  <span className="text-[9px] text-muted-foreground/70 font-mono">({version})</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-primary shrink-0"
                title="Change Password"
                aria-label="Change Password"
                onClick={onChangePassword}
              >
                <KeyRound className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                title="Logout"
                onClick={onLogout}
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            title="Logout"
            onClick={onLogout}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        )}
      </div>
    </>
  )
}

export default function TenantLayout() {
  const { user, role, logout, setActiveModules, token, activeCompanyId, setActiveCompanyId } = useAuthStore()
  const { toggleOpen } = useGenieStore()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [companies, setCompanies] = useState<Company[]>([])
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)

  // Live subscription status & remaining days countdown for tenant admin
  const { data: subData } = useQuery({
    queryKey: ['tenant', 'subscription'],
    queryFn: () => fetchSubscription().then((res) => res.data.data),
    enabled: Boolean(token && role === 'tenant_admin'),
    staleTime: 60_000,
  })

  const subDaysRemaining = useMemo(() => {
    const s = subData?.subscription
    if (!s) return null
    if (!s.current_period_ends_at) return s.days_remaining ?? 0
    const diffMs = new Date(s.current_period_ends_at).getTime() - Date.now()
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)))
  }, [subData])
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar-collapsed')
    return saved === 'true'
  })
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Accordion state: track which single group label is expanded to minimize vertical scroll
  const [expandedGroup, setExpandedGroup] = useState<string | null>(() => {
    return getActiveGroup(location.pathname, role)
  })

  const toggleGroup = (groupLabel: string) => {
    setExpandedGroup((prev) => (prev === groupLabel ? null : groupLabel))
  }

  // Auto-expand section containing active item on navigation and close others
  useEffect(() => {
    const activeGroup = getActiveGroup(location.pathname, role)
    setExpandedGroup(activeGroup)
  }, [location.pathname, role])

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(isCollapsed))
  }, [isCollapsed])

  const [globalNotice, setGlobalNotice] = useState<{
    id?: string
    title: string
    message: string
    level: 'maintenance' | 'warning' | 'critical' | 'info'
    starts_at?: string
    ends_at?: string
    dismissible?: boolean
    is_active?: boolean
  } | null>(null)
  const [noticeDismissed, setNoticeDismissed] = useState(false)

  // Poll active global system notices (e.g. Scheduled System Maintenance)
  useEffect(() => {
    const fetchGlobalNotice = async () => {
      try {
        const res = await apiClient.get('/v1/system/global-notice')
        const notice = res.data?.notice
        if (notice && notice.is_active) {
          const key = `dismissed_notice_${notice.id || notice.title}`
          if (!sessionStorage.getItem(key)) {
            setGlobalNotice(notice)
            setNoticeDismissed(false)
          }
        } else {
          setGlobalNotice(null)
        }
      } catch {
        // Non-blocking
      }
    }

    fetchGlobalNotice()
    const interval = setInterval(fetchGlobalNotice, 45000)
    return () => clearInterval(interval)
  }, [])

  // Re-fetch active modules and user profile/permissions on mount
  useEffect(() => {
    if (!token) return

    tenantMe()
      .then((res) => {
        const u = res.data?.user || res.data?.data
        if (u) {
          useAuthStore.getState().setUser(u)
        }
      })
      .catch(() => {})

    apiClient
      .get<{ data: string[] }>('/v1/settings/active-modules')
      .then((res) => setActiveModules(res.data.data ?? []))
      .catch(() => {})

    fetchCompanies({ per_page: 100 })
      .then((res) => {
        const list = res.data.data ?? []
        setCompanies(list)
        const isValid = list.some((c) => c.id === activeCompanyId)
        if ((!activeCompanyId || !isValid) && list.length > 0) {
          setActiveCompanyId(list[0].id)
        }
      })
      .catch(() => {})
  }, [token, activeCompanyId])

  useEffect(() => {
    if (activeCompanyId) {
      queryClient.invalidateQueries()
    }
  }, [activeCompanyId, queryClient])

  const canAccessGenie = canAccessSection(role, 'genie') || hasPermission('genie.read')
  const canAccessSettings = canAccessSection(role, 'settings') || hasPermission('settings.read')

  // Keyboard shortcut for Cmd+K / Ctrl+K to toggle Genie Assistant
  useEffect(() => {
    if (!canAccessGenie) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        toggleOpen()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleOpen, canAccessGenie])

  const activeCompany = companies.find((c) => c.id === activeCompanyId)

  const handleLogout = async () => {
    try {
      await tenantLogout()
    } catch {
      // ignore
    } finally {
      logout()
      navigate('/login')
    }
  }

  return (
    <div className="flex h-screen bg-background/50 overflow-hidden text-foreground relative">
      {/* Antigravity Atmospheric Mesh Orbs */}
      <div className="fixed -top-32 -right-32 w-96 h-96 rounded-full bg-primary/10 dark:bg-primary/20 blur-3xl pointer-events-none -z-10 animate-pulse-slow" />
      <div className="fixed -bottom-32 left-1/4 w-96 h-96 rounded-full bg-purple-500/10 dark:bg-purple-500/15 blur-3xl pointer-events-none -z-10 animate-float" />

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col border-r border-white/40 dark:border-white/10 bg-card/75 dark:bg-card/50 backdrop-blur-2xl transition-all duration-300 relative select-none shadow-[4px_0_30px_rgba(0,0,0,0.03)] dark:shadow-[4px_0_30px_rgba(0,0,0,0.3)]',
          isCollapsed ? 'w-16' : 'w-56'
        )}
      >
        <SidebarContent
          collapsed={isCollapsed}
          role={role}
          user={user}
          onLogout={handleLogout}
          onChangePassword={() => setChangePasswordOpen(true)}
          pathname={location.pathname}
          expandedGroup={expandedGroup}
          onToggleGroup={toggleGroup}
        />

        {/* Toggle Button */}
        <Button
          variant="secondary"
          size="icon"
          className="absolute -right-3 top-5 h-6 w-6 rounded-full border border-border/80 shadow-subtle z-20 hidden lg:flex bg-card hover:bg-accent text-muted-foreground hover:text-foreground transition-transform active:scale-95"
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </Button>
      </aside>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 w-64 bg-card border-r border-border/70 z-50 transform transition-transform duration-300 lg:hidden flex flex-col shadow-xl',
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="absolute right-3 top-3 lg:hidden">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsMobileMenuOpen(false)}>
            <X size={18} />
          </Button>
        </div>
        <SidebarContent
          onNavItemClick={() => setIsMobileMenuOpen(false)}
          role={role}
          user={user}
          onLogout={handleLogout}
          onChangePassword={() => {
            setIsMobileMenuOpen(false)
            setChangePasswordOpen(true)
          }}
          pathname={location.pathname}
          expandedGroup={expandedGroup}
          onToggleGroup={toggleGroup}
        />
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Sticky Frosted Header */}
        <header className="glass-header h-14 flex items-center justify-between px-4 lg:px-6 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mobile Menu Toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 lg:hidden text-muted-foreground"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu size={18} />
            </Button>

            {/* Modern Company Switcher Pill */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border/70 bg-background/60 hover:bg-accent/60 transition-all text-xs font-medium max-w-[210px] text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <Building2 size={12} />
                  </div>
                  <span className="truncate text-foreground font-semibold">
                    {activeCompany ? activeCompany.name : 'Select Company'}
                  </span>
                  <ChevronDown size={12} className="text-muted-foreground shrink-0 opacity-70 ml-auto" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 shadow-elevated">
                <DropdownMenuLabel className="text-xs text-muted-foreground font-medium">Switch Company</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {companies.map((company) => (
                  <DropdownMenuItem
                    key={company.id}
                    onClick={() => setActiveCompanyId(company.id)}
                    className="justify-between text-xs py-2 cursor-pointer"
                  >
                    <span className="truncate font-medium">{company.name}</span>
                    {activeCompanyId === company.id && <Check size={14} className="text-primary shrink-0" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Quick Search trigger button */}
            {canAccessGenie && (
              <button
                type="button"
                onClick={toggleOpen}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/70 bg-muted/40 hover:bg-muted/70 text-muted-foreground hover:text-foreground text-xs transition-colors"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Ask Genie AI or Search...</span>
                <kbd className="pointer-events-none inline-flex h-4 select-none items-center gap-1 rounded bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground border border-border/60">
                  ⌘K
                </kbd>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Subscription Term Countdown for Tenant Admin */}
            {role === 'tenant_admin' && subDaysRemaining !== null && (
              <Link
                to="/settings/subscription"
                className={cn(
                  'gap-1.5 text-xs h-8 px-2.5 rounded-lg border hidden sm:inline-flex items-center font-medium transition-colors shadow-xs',
                  subDaysRemaining <= 7
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'
                    : subDaysRemaining === 0
                    ? 'bg-destructive/10 border-destructive/30 text-destructive hover:bg-destructive/20'
                    : 'bg-card/70 border-border/70 text-muted-foreground hover:text-foreground hover:bg-accent/60'
                )}
                title={
                  subData?.subscription?.current_period_ends_at
                    ? `Subscription expires on ${new Date(subData.subscription.current_period_ends_at).toLocaleDateString()}`
                    : 'Subscription Details'
                }
              >
                <Clock className={cn('h-3.5 w-3.5', subDaysRemaining <= 7 ? 'text-amber-500 animate-pulse' : 'text-primary')} />
                <span>{subDaysRemaining}d remaining</span>
              </Link>
            )}

            {canAccessSettings && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-8 hidden sm:inline-flex border-border/70 hover:bg-accent text-foreground/80 hover:text-foreground"
                onClick={() => navigate('/settings/data-migration')}
              >
                <UploadCloud className="h-3.5 w-3.5 text-primary" />
                <span>Bulk Upload</span>
              </Button>
            )}

            {canAccessGenie && <GenieHeaderButton />}
            <ThemeToggle />
            <NotificationBell />

            {/* User Pill / Profile */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="flex items-center gap-2 pl-2 border-l border-border/70 rounded-md py-1 pr-1.5 hover:bg-accent/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="h-7 w-7 rounded-full bg-primary/10 text-primary font-semibold text-xs flex items-center justify-center shrink-0">
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-xs font-semibold text-foreground leading-tight truncate max-w-[120px]">
                      {user?.name}
                    </span>
                    {role && (
                      <span className="text-[10px] text-muted-foreground leading-tight">
                        {ROLE_LABELS[role]}
                      </span>
                    )}
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-xs font-semibold leading-none text-foreground">{user?.name}</p>
                    <p className="text-[11px] leading-none text-muted-foreground truncate">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setChangePasswordOpen(true)} className="gap-2 cursor-pointer">
                  <KeyRound className="h-3.5 w-3.5 text-primary" />
                  <span>Change Password</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Global System Notice Banner (e.g. Scheduled System Maintenance) */}
        {globalNotice && !noticeDismissed && (
          <div
            role="alert"
            className={cn(
              'px-4 py-2.5 text-xs flex items-center justify-between border-b shadow-sm relative z-30 transition-all shrink-0 animate-fade-in',
              globalNotice.level === 'critical'
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-300 dark:text-rose-200'
                : globalNotice.level === 'warning'
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 dark:text-amber-200'
                : globalNotice.level === 'maintenance'
                ? 'bg-gradient-to-r from-amber-600/20 via-orange-600/20 to-amber-700/20 border-amber-500/40 text-amber-200 dark:text-amber-100'
                : 'bg-blue-500/15 border-blue-500/30 text-blue-300 dark:text-blue-200'
            )}
          >
            <div className="flex items-center gap-3 overflow-hidden min-w-0">
              <div
                className={cn(
                  'h-7 w-7 rounded-lg flex items-center justify-center shrink-0 border shadow-xs',
                  globalNotice.level === 'critical'
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                    : globalNotice.level === 'warning' || globalNotice.level === 'maintenance'
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                    : 'bg-blue-500/20 border-blue-500/40 text-blue-400'
                )}
              >
                {globalNotice.level === 'maintenance' ? (
                  <Wrench className="h-3.5 w-3.5 animate-pulse" />
                ) : globalNotice.level === 'critical' ? (
                  <AlertOctagon className="h-3.5 w-3.5" />
                ) : globalNotice.level === 'warning' ? (
                  <AlertTriangle className="h-3.5 w-3.5" />
                ) : (
                  <Megaphone className="h-3.5 w-3.5" />
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 overflow-hidden">
                <span
                  className={cn(
                    'px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase inline-block shrink-0',
                    globalNotice.level === 'critical'
                      ? 'bg-rose-500/30 text-rose-200 border border-rose-500/40'
                      : globalNotice.level === 'maintenance'
                      ? 'bg-amber-500/30 text-amber-200 border border-amber-500/40'
                      : globalNotice.level === 'warning'
                      ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-500/40'
                      : 'bg-blue-500/30 text-blue-200 border border-blue-500/40'
                  )}
                >
                  {globalNotice.level === 'maintenance'
                    ? 'Scheduled Maintenance'
                    : globalNotice.level.toUpperCase()}
                </span>
                <strong className="font-semibold text-foreground/95 shrink-0">
                  {globalNotice.title}
                </strong>
                <span className="text-muted-foreground hidden md:inline shrink-0">•</span>
                <span className="text-foreground/80 truncate font-normal">
                  {globalNotice.message}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-3">
              {globalNotice.dismissible !== false && (
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.setItem(`dismissed_notice_${globalNotice.id || globalNotice.title}`, 'true')
                    setNoticeDismissed(true)
                  }}
                  className="p-1 rounded-md text-foreground/60 hover:text-foreground hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                  title="Dismiss notification"
                  aria-label="Dismiss notice"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Page content with smooth animated transition */}
        <main key={location.pathname} className="flex-1 overflow-auto bg-muted/20 animate-fade-in">
          <Outlet />
        </main>
      </div>

      {/* Genie AI Assistant Floating Trigger & Drawer */}
      {canAccessGenie && (
        <>
          <GenieFloatingTrigger />
          <GenieAssistantDrawer />
        </>
      )}

      <ChangePasswordDialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
    </div>
  )
}
