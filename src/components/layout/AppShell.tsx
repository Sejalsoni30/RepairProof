import type { ReactNode } from 'react'
import { Footer } from './Footer'
import { Navbar } from './Navbar'
import { OfflineStatusBanner } from './OfflineStatusBanner'

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)] transition-colors duration-200">
      <Navbar />
      <OfflineStatusBanner />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
