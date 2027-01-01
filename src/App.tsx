import { MotionConfig } from 'framer-motion'
import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ToastProvider } from './hooks/useToast'
import { LanguageProvider } from './i18n/LanguageContext'
import { AboutPage } from './pages/AboutPage'
import { AfterRepairPage } from './pages/AfterRepairPage'
import { BeforeRepairWizardPage } from './pages/BeforeRepairWizardPage'
import { DashboardPage } from './pages/DashboardPage'
import { DualSignaturePage } from './pages/DualSignaturePage'
import { HowItWorksPage } from './pages/HowItWorksPage'
import { LandingPage } from './pages/LandingPage'
import { NewRepairPage } from './pages/NewRepairPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { RecordDetailPage } from './pages/RecordDetailPage'
import { RecordsPage } from './pages/RecordsPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <ToastProvider>
          <BrowserRouter>
            <ScrollToTop />
            <AppShell>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/repair/new" element={<NewRepairPage />} />
                <Route path="/repair/:id/before" element={<BeforeRepairWizardPage />} />
                <Route path="/repair/:id/sign" element={<DualSignaturePage />} />
                <Route path="/repair/:id/after" element={<AfterRepairPage />} />
                <Route path="/repair/:id" element={<RecordDetailPage />} />
                <Route path="/records" element={<RecordsPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </AppShell>
          </BrowserRouter>
        </ToastProvider>
      </LanguageProvider>
    </MotionConfig>
  )
}

export default App
