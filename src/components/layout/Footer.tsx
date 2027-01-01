import { HardDrive, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n/LanguageContext'
import { BrandLogo } from './BrandLogo'

export function Footer() {
  const { t } = useLanguage()

  return (
    <footer className="no-print mt-auto border-t border-[var(--border)] bg-[var(--surface-footer)] text-gray-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <BrandLogo inverted />
            <p className="text-sm font-semibold text-[#34D399]">{t.brand.tagline}</p>
            <p className="max-w-sm text-sm leading-relaxed text-gray-300/90">
              {t.footer.description}
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-gray-200">
              <HardDrive className="h-3.5 w-3.5 text-[#34D399]" />
              {t.brand.prototypeBadge}
            </span>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-bold tracking-wider text-gray-400 uppercase">
              {t.footer.linksTitle}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition hover:text-[#34D399]">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="transition hover:text-[#34D399]">
                  {t.nav.dashboard}
                </Link>
              </li>
              <li>
                <Link to="/repair/new" className="transition hover:text-[#34D399]">
                  {t.nav.newRepair}
                </Link>
              </li>
              <li>
                <Link to="/records" className="transition hover:text-[#34D399]">
                  {t.nav.records}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="transition hover:text-[#34D399]">
                  {t.nav.howItWorks}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="transition hover:text-[#34D399]">
                  {t.nav.privacy}
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition hover:text-[#34D399]">
                  {t.nav.about}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-4">
            <h4 className="text-xs font-bold tracking-wider text-gray-400 uppercase">
              {t.footer.trustTitle}
            </h4>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-gray-300">
              <div className="mb-2 flex items-center gap-2 font-semibold text-[#F8FAFC]">
                <Shield className="h-4 w-4 text-[#34D399]" />
                <span>{t.nav.privacy}</span>
              </div>
              <p>{t.footer.localFirstNote}</p>
              <p className="mt-2 text-gray-400">{t.footer.prototypeDisclaimer}</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-gray-400 sm:flex-row sm:items-center">
          <p>{t.footer.copyright}</p>
          <p>React • TypeScript • Supabase • IndexedDB • jsPDF</p>
        </div>
      </div>
    </footer>
  )
}
