import { QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { queryClient } from './lib/queryClient'
import { OfflineSyncProvider } from './offline/OfflineSyncProvider'
import { BrandThemeProvider } from './theme/BrandThemeProvider'
import { ToastProvider } from './components/ui'
import { AppShell } from './components/layout/AppShell'
import { LoginScreen } from './pages/auth/LoginScreen'
import { RegistrationScreen } from './pages/auth/RegistrationScreen'
import { ForgotPasswordScreen } from './pages/auth/ForgotPasswordScreen'
import { ResetPasswordScreen } from './pages/auth/ResetPasswordScreen'
import { EmailVerificationScreen } from './pages/auth/EmailVerificationScreen'
import { TermsScreen } from './pages/legal/TermsScreen'
import { PrivacyScreen } from './pages/legal/PrivacyScreen'
import { WelcomeScreen } from './pages/onboarding/WelcomeScreen'
import { BusinessInformationScreen } from './pages/onboarding/BusinessInformationScreen'
import { BusinessCategoryScreen } from './pages/onboarding/BusinessCategoryScreen'
import { CurrencyTimezoneScreen } from './pages/onboarding/CurrencyTimezoneScreen'
import { InitialProductSetupScreen } from './pages/onboarding/InitialProductSetupScreen'
import { DashboardScreen } from './pages/main/DashboardScreen'
import { SalesListScreen } from './pages/main/SalesListScreen'
import { NewSaleScreen } from './pages/main/NewSaleScreen'
import { SaleDetailsScreen } from './pages/main/SaleDetailsScreen'
import { ProductListScreen } from './pages/main/ProductListScreen'
import { AddProductScreen } from './pages/main/AddProductScreen'
import { EditProductScreen } from './pages/main/EditProductScreen'
import { InventoryOverviewScreen } from './pages/main/InventoryOverviewScreen'
import { InventoryAdjustmentsScreen } from './pages/main/InventoryAdjustmentsScreen'
import { OpeningStockScreen } from './pages/main/OpeningStockScreen'
import { ExpenseListScreen } from './pages/main/ExpenseListScreen'
import { AddExpenseScreen } from './pages/main/AddExpenseScreen'
import { CustomerListScreen } from './pages/main/CustomerListScreen'
import { CustomerProfileScreen } from './pages/main/CustomerProfileScreen'
import { CustomerDebtRecordsScreen } from './pages/main/CustomerDebtRecordsScreen'
import { SupplierListScreen } from './pages/main/SupplierListScreen'
import { PurchaseRecordsScreen } from './pages/main/PurchaseRecordsScreen'
import { ReportsScreen } from './pages/main/ReportsScreen'
import { SettingsScreen } from './pages/main/SettingsScreen'
import { SynchronisationStatusScreen } from './pages/main/SynchronisationStatusScreen'

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrandThemeProvider>
          <OfflineSyncProvider>
            <ToastProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-navy focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lift"
            >
              Skip to main content
            </a>
            <Routes>
              <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
              <Route path="/login" element={<LoginScreen />} />
              <Route path="/register" element={<RegistrationScreen />} />
              <Route path="/forgot-password" element={<ForgotPasswordScreen />} />
              <Route path="/reset-password" element={<ResetPasswordScreen />} />
              <Route path="/verify-email" element={<EmailVerificationScreen />} />
              <Route path="/terms" element={<TermsScreen />} />
              <Route path="/privacy" element={<PrivacyScreen />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/onboarding/welcome" element={<WelcomeScreen />} />
                <Route path="/onboarding/business" element={<BusinessInformationScreen />} />
                <Route path="/onboarding/category" element={<BusinessCategoryScreen />} />
                <Route path="/onboarding/currency" element={<CurrencyTimezoneScreen />} />
                <Route path="/onboarding/products" element={<InitialProductSetupScreen />} />
                <Route element={<AppShell />}>
                  <Route path="/app/dashboard" element={<DashboardScreen />} />
                  <Route path="/app/sales" element={<SalesListScreen />} />
                  <Route path="/app/sales/new" element={<NewSaleScreen />} />
                  <Route path="/app/sales/:id" element={<SaleDetailsScreen />} />
                  <Route path="/app/products" element={<ProductListScreen />} />
                  <Route path="/app/products/new" element={<AddProductScreen />} />
                  <Route path="/app/products/:id/edit" element={<EditProductScreen />} />
                  <Route path="/app/inventory" element={<InventoryOverviewScreen />} />
                  <Route path="/app/inventory/opening" element={<OpeningStockScreen />} />
                  <Route path="/app/inventory/adjustments" element={<InventoryAdjustmentsScreen />} />
                  <Route path="/app/expenses" element={<ExpenseListScreen />} />
                  <Route path="/app/expenses/new" element={<AddExpenseScreen />} />
                  <Route path="/app/customers" element={<CustomerListScreen />} />
                  <Route path="/app/customers/debts" element={<CustomerDebtRecordsScreen />} />
                  <Route path="/app/customers/:id" element={<CustomerProfileScreen />} />
                  <Route path="/app/suppliers" element={<SupplierListScreen />} />
                  <Route path="/app/purchases" element={<PurchaseRecordsScreen />} />
                  <Route path="/app/reports" element={<ReportsScreen />} />
                  <Route path="/app/settings" element={<SettingsScreen />} />
                  <Route path="/app/synchronization" element={<SynchronisationStatusScreen />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
            </Routes>
            </ToastProvider>
          </OfflineSyncProvider>
        </BrandThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
