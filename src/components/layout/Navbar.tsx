import { AnimatePresence, motion } from 'framer-motion'
import { Cloud, CloudOff, Languages, LayoutDashboard, Menu, Smartphone, Store, User, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import { BrandLogo } from './BrandLogo'
import { NotificationBell } from './NotificationBell'
import { ThemeSwitcher } from './ThemeSwitcher'

export function Navbar() {
  const { lang, t, setLang } = useLanguage()
  const { isConfigured, user, profile } = useAuth()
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
    <header className="no-print sticky top-0 z-40 border-b border-(--border) bg-(--surface-nav) backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-5 xl:gap-3 xl:px-6">
        <Link to="/" className="group shrink-0" aria-label="RepairProof Home">
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden min-w-0 items-center gap-0.5 xl:flex" aria-label="Main navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-2 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors min-[1400px]:px-3 min-[1400px]:py-2 min-[1400px]:text-[13.5px]',
                  isActive
                    ? 'bg-(--primary-soft) text-(--primary-ink)'
                    : 'text-(--text-secondary) hover:bg-(--primary-soft) hover:text-(--primary-ink-hover)',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            to={profile?.role === 'shop' ? '/shop-dashboard' : '/dashboard'}
            className={cn(
              'hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition sm:inline-flex',
              location.pathname === '/dashboard' || location.pathname === '/shop-dashboard'
                ? 'border-(--primary) bg-(--primary) text-white hover:border-(--primary-hover) hover:bg-(--primary-hover)'
                : 'border-(--border) bg-(--surface) text-(--text-primary) hover:border-(--border-hover) hover:bg-(--primary-soft) hover:text-(--primary-ink-hover)',
            )}
          >
            {profile?.role === 'shop' ? (
              <Store className="h-3.5 w-3.5" />
            ) : (
              <LayoutDashboard className="h-3.5 w-3.5" />
            )}
            <span>
              {profile?.role === 'shop'
                ? lang === 'hi'
                  ? 'शॉप डैशबोर्ड'
                  : 'Shop Desk'
                : t.nav.dashboard}
            </span>
          </Link>

          {/* Cloud / Auth Role pill */}
          <Link
            to="/auth"
            title={
              profile
                ? `${profile.role === 'shop' ? 'Repair Shop' : 'Customer'}: ${profile.fullName}`
                : isConfigured
                  ? 'Sign in or Register'
                  : 'Local-First Mode — Create or switch Customer/Shop profile'
            }
            aria-label={
              profile
                ? `${profile.role === 'shop' ? 'Repair Shop' : 'Customer'}: ${profile.fullName}`
                : isConfigured
                  ? 'Sign in or Register'
                  : 'Local-First account mode'
            }
            className={cn(
              'hidden h-8.5 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold whitespace-nowrap transition md:inline-flex xl:px-2 2xl:px-2.5',
              profile
                ? 'border-(--success-border) bg-(--success-bg) text-(--success) hover:border-(--border-hover)'
                : 'border-(--border) bg-(--surface-secondary) text-(--text-secondary) hover:border-(--border-hover) hover:text-(--primary-ink-hover)',
            )}
          >
            {profile?.role === 'shop' ? (
              <Store className="h-3.5 w-3.5 shrink-0" />
            ) : profile?.role === 'customer' ? (
              <User className="h-3.5 w-3.5 shrink-0" />
            ) : isConfigured ? (
              <Cloud className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <CloudOff className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="max-w-23 truncate md:inline xl:hidden 2xl:inline">
              {profile
                ? profile.role === 'shop'
                  ? profile.shopName || 'Shop'
                  : profile.fullName.split(' ')[0]
                : isConfigured
                  ? user
                    ? 'Synced'
                    : 'Sign In'
                  : 'Local'}
            </span>
          </Link>

          {/* Notifications */}
          <NotificationBell />

          {/* Light / Dark / System Switcher */}
          <ThemeSwitcher />

          {/* Language Toggle */}
          <div
            className="inline-flex shrink-0 items-center rounded-lg border border-(--border) bg-(--surface-secondary) p-0.5"
            role="group"
            aria-label="Language selector"
          >
            <Languages className="ml-1.5 hidden h-3.5 w-3.5 text-(--text-muted) sm:block xl:hidden 2xl:block" />
            <button
              type="button"
              onClick={() => setLang('en')}
              className={cn(
                'cursor-pointer rounded-md px-2 py-1 text-[11px] font-bold transition sm:px-2.5 sm:text-xs',
                lang === 'en'
                  ? 'bg-(--surface) text-(--text-primary) shadow-xs'
                  : 'text-(--text-secondary) hover:text-(--text-primary)',
              )}
              aria-pressed={lang === 'en'}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={cn(
                'cursor-pointer rounded-md px-2 py-1 text-[11px] font-bold transition sm:px-2.5 sm:text-xs',
                lang === 'hi'
                  ? 'bg-(--surface) text-(--text-primary) shadow-xs'
                  : 'text-(--text-secondary) hover:text-(--text-primary)',
              )}
              aria-pressed={lang === 'hi'}
            >
              हिंदी
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-8.5 w-8.5 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-(--border) bg-(--surface) text-(--text-primary) transition hover:bg-(--surface-secondary) xl:hidden"
            aria-label={open ? t.nav.menuClose : t.nav.menuOpen}
            aria-expanded={open}
          >
            {open ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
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
            className="overflow-hidden border-t border-(--border) bg-(--surface) xl:hidden"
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
                        ? 'bg-(--primary-soft) text-(--primary-ink)'
                        : 'text-(--text-secondary) hover:bg-(--primary-soft) hover:text-(--primary-ink-hover)',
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
                      ? 'border-(--primary) bg-(--primary) text-white'
                      : 'border-(--border) bg-(--surface-secondary) text-(--text-primary) hover:border-(--border-hover) hover:text-(--primary-ink-hover)',
                  )
                }
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>{t.nav.dashboard}</span>
              </NavLink>
              <NavLink
                to="/shop-dashboard"
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition',
                    isActive
                      ? 'border-(--primary) bg-(--primary) text-white'
                      : 'border-(--border) bg-(--surface-secondary) text-(--text-primary) hover:border-(--border-hover) hover:text-(--primary-ink-hover)',
                  )
                }
              >
                <Store className="h-4 w-4" />
                <span>{lang === 'hi' ? 'रिपेयर शॉप डैशबोर्ड' : 'Shop Dashboard'}</span>
              </NavLink>
              <NavLink
                to="/devices"
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition',
                    isActive
                      ? 'border-(--primary) bg-(--primary) text-white'
                      : 'border-(--border) bg-(--surface-secondary) text-(--text-primary) hover:border-(--border-hover) hover:text-(--primary-ink-hover)',
                  )
                }
              >
                <Smartphone className="h-4 w-4" />
                <span>{lang === 'hi' ? 'सहेजे गए डिवाइस' : 'My Devices'}</span>
              </NavLink>
              <NavLink
                to="/auth"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--text-primary)"
              >
                {profile?.role === 'shop' ? (
                  <Store className="h-4 w-4" />
                ) : profile?.role === 'customer' ? (
                  <User className="h-4 w-4" />
                ) : isConfigured ? (
                  <Cloud className="h-4 w-4" />
                ) : (
                  <CloudOff className="h-4 w-4" />
                )}
                <span>
                  {profile
                    ? `${profile.role === 'shop' ? 'Shop' : 'Customer'}: ${profile.shopName || profile.fullName}`
                    : isConfigured
                      ? 'Sign In / Register'
                      : 'Customer & Shop Accounts'}
                </span>
              </NavLink>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
