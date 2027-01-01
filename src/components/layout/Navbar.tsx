import { AnimatePresence, motion } from 'framer-motion'
import { Cloud, CloudOff, Languages, LayoutDashboard, Menu, Moon, Sun, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import { BrandLogo } from './BrandLogo'

export function Navbar() {
  const { lang, t, setLang } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const { isConfigured, user } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  const navLinks = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/repair/new', label: t.nav.newRepair },
    { to: '/records', label: t.nav.records },
    { to: '/how-it-works', label: t.nav.howItWorks },
    { to: '/privacy', label: t.nav.privacy },
    { to: '/about', label: t.nav.about },
  ]

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0" aria-label="RepairProof Home">
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-[13.5px] font-semibold transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-blue-50 text-[#2563EB]'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#101B32]',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <Link
            to="/dashboard"
            className={cn(
              'hidden items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition sm:inline-flex',
              location.pathname === '/dashboard'
                ? 'border-[#101B32] bg-[#101B32] text-white dark:border-[#38BDF8] dark:bg-[#2563EB]'
                : 'border-slate-200 bg-white text-[#101B32] hover:bg-slate-50',
            )}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span>{t.nav.dashboard}</span>
          </Link>

          {/* Cloud / Auth pill */}
          <Link
            to="/auth"
            title={
              isConfigured
                ? user
                  ? `Signed in: ${user.email}`
                  : 'Sign in with Supabase'
                : 'Local-First Mode — Click to configure Supabase'
            }
            className={cn(
              'hidden h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold transition md:inline-flex',
              isConfigured && user
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-100/80 text-slate-600 hover:bg-slate-200/80',
            )}
          >
            {isConfigured ? <Cloud className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
            <span>{isConfigured ? (user ? 'Synced' : 'Sign In') : 'Local'}</span>
          </Link>

          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#101B32] transition hover:bg-slate-50"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#38BDF8]" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" />
            )}
          </button>

          {/* Language Toggle */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
            role="group"
            aria-label="Language selector"
          >
            <Languages className="ml-1.5 hidden h-3.5 w-3.5 text-slate-500 sm:block" />
            <button
              type="button"
              onClick={() => setLang('en')}
              className={cn(
                'cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold transition',
                lang === 'en'
                  ? 'bg-white text-[#101B32] shadow-xs'
                  : 'text-slate-500 hover:text-[#101B32]',
              )}
              aria-pressed={lang === 'en'}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={cn(
                'cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold transition',
                lang === 'hi'
                  ? 'bg-white text-[#101B32] shadow-xs'
                  : 'text-slate-500 hover:text-[#101B32]',
              )}
              aria-pressed={lang === 'hi'}
            >
              हिंदी
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#101B32] transition hover:bg-slate-50 xl:hidden"
            aria-label={open ? t.nav.menuClose : t.nav.menuOpen}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-slate-200/80 bg-white xl:hidden"
            aria-label="Mobile navigation"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold transition',
                      isActive
                        ? 'bg-blue-50 text-[#2563EB]'
                        : 'text-slate-700 hover:bg-slate-100',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink
                to="/dashboard"
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'mt-1 flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition',
                    isActive
                      ? 'border-[#101B32] bg-[#101B32] text-white'
                      : 'border-slate-200 bg-slate-50 text-[#101B32] hover:bg-slate-100',
                  )
                }
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>{t.nav.dashboard}</span>
              </NavLink>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
