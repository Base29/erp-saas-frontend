import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { isModuleActive, isExtensionActive, canAccessSection } from '@/utils/permissions'
import { getSubdomain } from '@/utils/subdomain'
import { useEffect, useState } from 'react'

// Layouts
import PlatformLayout from '@/layouts/PlatformLayout'
import TenantLayout from '@/layouts/TenantLayout'
import TenantResolutionGuard from '@/components/tenant/TenantResolutionGuard'

// Platform pages
import PlatformLoginPage from '@/pages/platform/LoginPage'
import TenantsPage from '@/pages/platform/TenantsPage'
import TenantDetailPage from '@/pages/platform/TenantDetailPage'
import PlatformDashboardPage from '@/pages/platform/DashboardPage'
import TenantModulesPage from '@/pages/platform/TenantModulesPage'

// Tenant pages
import TenantLoginPage from '@/pages/tenant/LoginPage'
import AcceptInvitePage from '@/pages/tenant/AcceptInvitePage'
import TenantDashboardPage from '@/pages/tenant/DashboardPage'
import RecentActivitiesPage from '@/pages/tenant/RecentActivitiesPage'
import SettingsPage from '@/pages/tenant/settings/SettingsPage'
import SettingsOverviewTab from '@/pages/tenant/settings/SettingsOverviewTab'
import FiscalPeriodsTab from '@/pages/tenant/settings/FiscalPeriodsTab'
import TaxSettingsTab from '@/pages/tenant/settings/TaxSettingsTab'
import SequencesTab from '@/pages/tenant/settings/SequencesTab'
import UsersTab from '@/pages/tenant/settings/UsersTab'
import RolesTab from '@/pages/tenant/settings/RolesTab'
import ActiveModulesTab from '@/pages/tenant/settings/ActiveModulesTab'
import ProductCategoriesTab from '@/pages/tenant/settings/ProductCategoriesTab'
import CustomerCategoriesTab from '@/pages/tenant/settings/CustomerCategoriesTab'
import SupplierCategoriesTab from '@/pages/tenant/settings/SupplierCategoriesTab'
import CompaniesTab from '@/pages/tenant/settings/CompaniesTab'
import AccountCategoriesTab from '@/pages/tenant/settings/AccountCategoriesTab'
import DataMigrationPage from '@/pages/tenant/settings/DataMigrationPage'
import SubscriptionPage from '@/pages/tenant/SubscriptionPage'

// Accounts pages
import ChartOfAccountsPage from '@/pages/tenant/accounts/ChartOfAccountsPage'
import JournalVouchersPage from '@/pages/tenant/accounts/JournalVouchersPage'
import JournalVoucherFormPage from '@/pages/tenant/accounts/JournalVoucherFormPage'
import JournalVoucherDetailPage from '@/pages/tenant/accounts/JournalVoucherDetailPage'
import GeneralLedgerPage from '@/pages/tenant/accounts/reports/GeneralLedgerPage'
import TrialBalancePage from '@/pages/tenant/accounts/reports/TrialBalancePage'
import ProfitAndLossPage from '@/pages/tenant/accounts/reports/ProfitAndLossPage'
import BalanceSheetPage from '@/pages/tenant/accounts/reports/BalanceSheetPage'
import CashFlowPage from '@/pages/tenant/accounts/reports/CashFlowPage'
import EquityChangesPage from '@/pages/tenant/accounts/reports/EquityChangesPage'
import CustomerStatementPage from '@/pages/tenant/accounts/reports/CustomerStatementPage'
import SupplierStatementPage from '@/pages/tenant/accounts/reports/SupplierStatementPage'
import SuppliersPage from '@/pages/tenant/accounts/payables/SuppliersPage'
import PurchaseInvoicesPage from '@/pages/tenant/accounts/payables/PurchaseInvoicesPage'
import PurchaseInvoiceFormPage from '@/pages/tenant/accounts/payables/PurchaseInvoiceFormPage'
import SupplierPaymentsPage from '@/pages/tenant/accounts/payables/SupplierPaymentsPage'
import SupplierPaymentFormPage from '@/pages/tenant/accounts/payables/SupplierPaymentFormPage'
import CostCentersPage from '@/pages/tenant/accounts/CostCentersPage'
import BankReconciliationPage from '@/pages/tenant/accounts/BankReconciliationPage'
import BankStatementFormPage from '@/pages/tenant/accounts/BankStatementFormPage'
import BankReconciliationWorkspacePage from '@/pages/tenant/accounts/BankReconciliationWorkspacePage'
import BudgetsPage from '@/pages/tenant/accounts/BudgetsPage'
import BudgetReportPage from '@/pages/tenant/accounts/BudgetReportPage'

// Inventory pages
import ItemsPage from '@/pages/tenant/inventory/ItemsPage'
import WarehousesPage from '@/pages/tenant/inventory/WarehousesPage'

// Projects pages
import ProjectsListPage from '@/pages/tenant/projects/ProjectsListPage'
import ProjectDetailPage from '@/pages/tenant/projects/ProjectDetailPage'

// Procurement pages
import RequisitionsPage from '@/pages/tenant/procurement/RequisitionsPage'
import RequisitionDetailPage from '@/pages/tenant/procurement/RequisitionDetailPage'
import PurchaseOrdersPage from '@/pages/tenant/procurement/PurchaseOrdersPage'
import PurchaseOrderFormPage from '@/pages/tenant/procurement/PurchaseOrderFormPage'
import PurchaseOrderDetailPage from '@/pages/tenant/procurement/PurchaseOrderDetailPage'
import RfqsPage from '@/pages/tenant/procurement/RfqsPage'
import RfqDetailPage from '@/pages/tenant/procurement/RfqDetailPage'

// Manufacturing & Plastics Molding Extension
import ManufacturingOverviewPage from '@/pages/tenant/manufacturing/ManufacturingOverviewPage'
import ResourcesPage from '@/pages/tenant/manufacturing/ResourcesPage'
import BomBuilderPage from '@/pages/tenant/manufacturing/BomBuilderPage'
import BomFormPage from '@/pages/tenant/manufacturing/BomFormPage'
import ProductionPlansPage from '@/pages/tenant/manufacturing/ProductionPlansPage'
import ProductionOrdersPage from '@/pages/tenant/manufacturing/ProductionOrdersPage'
import DailyProductionPage from '@/pages/tenant/manufacturing/DailyProductionPage'
import PackingPage from '@/pages/tenant/manufacturing/PackingPage'
import MouldsPage from '@/pages/tenant/manufacturing/MouldsPage'
import CrusherRecoveryPage from '@/pages/tenant/manufacturing/CrusherRecoveryPage'
import ManufacturingReportsPage from '@/pages/tenant/manufacturing/ManufacturingReportsPage'

import GoodsReceiptsPage from '@/pages/tenant/inventory/GoodsReceiptsPage'
import GoodsIssuesPage from '@/pages/tenant/inventory/GoodsIssuesPage'
import StockTransfersPage from '@/pages/tenant/inventory/StockTransfersPage'
import InventoryReportsPage from '@/pages/tenant/inventory/InventoryReportsPage'

// Sales pages
import CustomersPage from '@/pages/tenant/sales/CustomersPage'
import PriceListsPage from '@/pages/tenant/sales/PriceListsPage'
import QuotationsPage from '@/pages/tenant/sales/QuotationsPage'
import SaleOrdersPage from '@/pages/tenant/sales/SaleOrdersPage'
import SaleInvoicesPage from '@/pages/tenant/sales/SaleInvoicesPage'
import ReceiptsPage from '@/pages/tenant/sales/ReceiptsPage'
import CreditNotesPage from '@/pages/tenant/sales/CreditNotesPage'
import GatePassesPage from '@/pages/tenant/sales/GatePassesPage'
import SalesReportsPage from '@/pages/tenant/sales/SalesReportsPage'

import ModuleNotActivePage from '@/pages/tenant/ModuleNotActivePage'

// Guards
function useHydrated() {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    // useAuthStore.persist.hasHydrated() is true once localStorage is loaded
    const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true))
    if (useAuthStore.persist.hasHydrated()) setHydrated(true)
    return unsub
  }, [])
  return hydrated
}

function PlatformProtectedRoute() {
  const token = useAuthStore((s) => s.token)
  const isPlatform = useAuthStore((s) => s.isPlatform)
  const hydrated = useHydrated()
  if (!hydrated) return null
  if (!token || !isPlatform) return <Navigate to="/platform/login" replace />
  return <Outlet />
}

function TenantProtectedRoute() {
  const token = useAuthStore((s) => s.token)
  const isPlatform = useAuthStore((s) => s.isPlatform)
  const hydrated = useHydrated()
  if (!hydrated) return null
  if (!token || isPlatform) return <Navigate to="/login" replace />
  return <Outlet />
}

// Guard that redirects to ModuleNotActivePage if the module is inactive, or to /dashboard if permission is denied
function ModuleGuard({ moduleKey, section }: { moduleKey?: string; section?: string }) {
  const role = useAuthStore((s) => s.role)
  if (moduleKey && !isModuleActive(moduleKey)) return <ModuleNotActivePage />
  const targetSection = section || moduleKey
  if (targetSection && !canAccessSection(role, targetSection)) {
    return <Navigate to="/dashboard" replace />
  }
  return <Outlet />
}

function ExtensionGuard({ extensionKey, parentModuleKey = 'manufacturing', section }: { extensionKey: string; parentModuleKey?: string; section?: string }) {
  const role = useAuthStore((s) => s.role)
  if (parentModuleKey && !isModuleActive(parentModuleKey)) return <ModuleNotActivePage />
  if (extensionKey && !isExtensionActive(extensionKey)) return <ModuleNotActivePage />
  const targetSection = section || parentModuleKey
  if (targetSection && !canAccessSection(role, targetSection)) {
    return <Navigate to="/dashboard" replace />
  }
  return <Outlet />
}

function FallbackRedirect() {
  const subdomain = getSubdomain()
  return <Navigate to={subdomain ? '/login' : '/platform/login'} replace />
}

export const router = createBrowserRouter([
  // Platform routes
  {
    path: '/platform/login',
    element: <PlatformLoginPage />,
  },
  {
    path: '/platform',
    element: <PlatformProtectedRoute />,
    children: [
      {
        element: <PlatformLayout />,
        children: [
          { index: true, element: <Navigate to="/platform/dashboard" replace /> },
          { path: 'dashboard', element: <PlatformDashboardPage /> },
          { path: 'tenants', element: <TenantsPage /> },
          { path: 'tenants/:id', element: <TenantDetailPage /> },
          { path: 'tenants/:id/modules', element: <TenantModulesPage /> },
        ],
      },
    ],
  },

  // Tenant routes wrapped with TenantResolutionGuard
  {
    element: <TenantResolutionGuard />,
    children: [
      {
        path: '/login',
        element: <TenantLoginPage />,
      },
      {
        path: '/accept-invite',
        element: <AcceptInvitePage />,
      },
      {
        path: '/',
        element: <TenantProtectedRoute />,
        children: [
          {
            element: <TenantLayout />,
            children: [
              { index: true, element: <Navigate to="/dashboard" replace /> },
              { path: 'dashboard', element: <TenantDashboardPage /> },
          { path: 'activities', element: <RecentActivitiesPage /> },
          { path: 'reports', element: <Navigate to="/accounts/reports/general-ledger" replace /> },
          { 
            path: 'settings', 
            element: <ModuleGuard section="settings" />,
            children: [
              {
                element: <SettingsPage />,
                children: [
                  { index: true, element: <SettingsOverviewTab /> },
                  { path: 'companies', element: <CompaniesTab /> },
                  { path: 'modules', element: <ActiveModulesTab /> },
                  { path: 'fiscal', element: <FiscalPeriodsTab /> },
                  { path: 'tax', element: <TaxSettingsTab /> },
                  { path: 'account-categories', element: <AccountCategoriesTab /> },
                  { path: 'sequences', element: <SequencesTab /> },
                  { path: 'categories', element: <ProductCategoriesTab /> },
                  { path: 'customer-categories', element: <CustomerCategoriesTab /> },
                  { path: 'supplier-categories', element: <SupplierCategoriesTab /> },
                  { path: 'users', element: <UsersTab /> },
                  { path: 'roles', element: <RolesTab /> },
                  { path: 'data-migration', element: <DataMigrationPage /> },
                  { path: 'subscription', element: <SubscriptionPage /> },
                ],
              },
            ],
          },
          {
            path: 'data-migration',
            element: <ModuleGuard section="settings" />,
            children: [
              { index: true, element: <Navigate to="/settings/data-migration" replace /> },
            ],
          },
          // Accounts module
          {
            path: 'accounts',
            element: <ModuleGuard moduleKey="accounts" />,
            children: [
              { path: 'chart-of-accounts', element: <ChartOfAccountsPage /> },
              { path: 'journal-vouchers', element: <JournalVouchersPage /> },
              { path: 'journal-vouchers/new', element: <JournalVoucherFormPage /> },
              { path: 'journal-vouchers/:id', element: <JournalVoucherDetailPage /> },
              { path: 'journal-vouchers/:id/edit', element: <JournalVoucherFormPage /> },
              
              // Accounts Payable (moved to Procurement)
              { path: 'suppliers', element: <Navigate to="/procurement/suppliers" replace /> },
              { path: 'purchase-invoices', element: <Navigate to="/procurement/purchase-invoices" replace /> },
              { path: 'supplier-payments', element: <Navigate to="/procurement/supplier-payments" replace /> },
              
              // Cost Centers
              { path: 'cost-centers', element: <CostCentersPage /> },
              
              // Bank Reconciliation
              { path: 'bank-reconciliation', element: <BankReconciliationPage /> },
              { path: 'bank-reconciliation/new', element: <BankStatementFormPage /> },
              { path: 'bank-reconciliation/:id', element: <BankReconciliationWorkspacePage /> },
              
              // Budgets
              { path: 'budgets', element: <BudgetsPage /> },
              { path: 'budgets/:id/report', element: <BudgetReportPage /> },

              // Bulk Upload / Migration (redirect to Settings -> Bulk Upload & Migration)
              { path: 'data-migration', element: <Navigate to="/settings/data-migration" replace /> },

              // Report sub-routes
              { path: 'reports', element: <Navigate to="/accounts/reports/general-ledger" replace /> },
              { path: 'reports/general-ledger',     element: <GeneralLedgerPage /> },
              { path: 'reports/trial-balance',      element: <TrialBalancePage /> },
              { path: 'reports/profit-and-loss',    element: <ProfitAndLossPage /> },
              { path: 'reports/balance-sheet',      element: <BalanceSheetPage /> },
              { path: 'reports/cash-flow',          element: <CashFlowPage /> },
              { path: 'reports/equity-changes',     element: <EquityChangesPage /> },
              { path: 'reports/customer-statement', element: <CustomerStatementPage /> },
              { path: 'reports/supplier-statement', element: <SupplierStatementPage /> },
            ],
          },
          // Inventory module
          {
            path: 'inventory',
            element: <ModuleGuard moduleKey="inventory" />,
            children: [
              { path: 'items', element: <ItemsPage /> },
              { path: 'warehouses', element: <WarehousesPage /> },
              { path: 'goods-receipts', element: <GoodsReceiptsPage /> },
              { path: 'goods-issues', element: <GoodsIssuesPage /> },
              { path: 'transfers', element: <StockTransfersPage /> },
              { path: 'reports', element: <InventoryReportsPage /> },
            ],
          },
          // Sales module
          {
            path: 'sales',
            element: <ModuleGuard moduleKey="sales" />,
            children: [
              { path: 'customers', element: <CustomersPage /> },
              { path: 'price-lists', element: <PriceListsPage /> },
              { path: 'quotations', element: <QuotationsPage /> },
              { path: 'orders', element: <SaleOrdersPage /> },
              { path: 'invoices', element: <SaleInvoicesPage /> },
              { path: 'receipts', element: <ReceiptsPage /> },
              { path: 'credit-notes', element: <CreditNotesPage /> },
              { path: 'gate-passes', element: <GatePassesPage /> },
              { path: 'reports', element: <SalesReportsPage /> },
            ],
          },
          // Projects module
          {
            path: 'projects',
            element: <ModuleGuard moduleKey="projects" />,
            children: [
              { index: true, element: <ProjectsListPage /> },
              { path: ':id', element: <ProjectDetailPage /> },
            ],
          },
          // Procurement module
          {
            path: 'procurement',
            element: <ModuleGuard moduleKey="procurement" />,
            children: [
              { index: true, element: <Navigate to="/procurement/orders" replace /> },
              { path: 'suppliers', element: <SuppliersPage /> },
              { path: 'requisitions', element: <RequisitionsPage /> },
              { path: 'requisitions/:id', element: <RequisitionDetailPage /> },
              { path: 'rfqs', element: <RfqsPage /> },
              { path: 'rfqs/:id', element: <RfqDetailPage /> },
              { path: 'orders', element: <PurchaseOrdersPage /> },
              { path: 'orders/new', element: <PurchaseOrderFormPage /> },
              { path: 'orders/:id', element: <PurchaseOrderDetailPage /> },
              { path: 'orders/:id/edit', element: <PurchaseOrderFormPage /> },
              { path: 'purchase-invoices', element: <PurchaseInvoicesPage /> },
              { path: 'purchase-invoices/new', element: <PurchaseInvoiceFormPage /> },
              { path: 'purchase-invoices/:id/edit', element: <PurchaseInvoiceFormPage /> },
              { path: 'supplier-payments', element: <SupplierPaymentsPage /> },
              { path: 'supplier-payments/new', element: <SupplierPaymentFormPage /> },
            ],
          },
          // Manufacturing module & Plastics Extension
          {
            path: 'manufacturing',
            element: <ModuleGuard moduleKey="manufacturing" />,
            children: [
              { index: true, element: <ManufacturingOverviewPage /> },
              { path: 'resources', element: <ResourcesPage /> },
              { path: 'work-centers', element: <Navigate to="/manufacturing/resources" replace /> },
              { path: 'boms', element: <BomBuilderPage /> },
              { path: 'boms/create', element: <BomFormPage /> },
              { path: 'boms/:id/edit', element: <BomFormPage /> },
              { path: 'plans', element: <ProductionPlansPage /> },
              { path: 'orders', element: <ProductionOrdersPage /> },
              { path: 'daily-production', element: <DailyProductionPage /> },
              { path: 'packing', element: <PackingPage /> },
              { path: 'reports', element: <ManufacturingReportsPage /> },
              {
                element: <ExtensionGuard extensionKey="plastics_molding" />,
                children: [
                  { path: 'moulds', element: <MouldsPage /> },
                  { path: 'crusher', element: <CrusherRecoveryPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  ],
},

  // Fallback
  { path: '*', element: <FallbackRedirect /> },
])
