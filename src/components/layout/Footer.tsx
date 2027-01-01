import { HardDrive, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PwaInstallButton } from './PwaInstallButton'
import { useLanguage } from '../../i18n/LanguageContext'
import { BrandLogo } from './BrandLogo'

const socialLinks = [
  {
    name: 'GitHub',
    label: 'GitHub — Sejalsoni30',
    href: 'https://github.com/Sejalsoni30',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    label: 'LinkedIn — Sejal Soni',
    href: 'https://www.linkedin.com/in/sejal-soni-361897303/',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    ),
  },
  {
    name: 'X',
    label: 'X — @Sejalsoni02',
    href: 'https://x.com/Sejalsoni02',
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
] as const

export function Footer() {
  const { t } = useLanguage()

  return (
    <footer className="no-print mt-auto border-t border-(--border) bg-(--surface-footer) text-gray-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <BrandLogo inverted />
            <p className="text-sm font-semibold text-[#34D399]">{t.brand.tagline}</p>
            <p className="max-w-sm text-sm leading-relaxed text-gray-300/90">
              {t.footer.description}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-gray-200">
                <HardDrive className="h-3.5 w-3.5 text-[#34D399]" />
                {t.brand.prototypeBadge}
              </span>
              <PwaInstallButton />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {socialLinks.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                  title={item.label}
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-gray-200 transition-colors hover:border-emerald-hover hover:bg-emerald-hover hover:text-soft-white"
                >
                  {item.icon}
                  <span>{item.name}</span>
                </a>
              ))}
            </div>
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
              <div className="mb-2 flex items-center gap-2 font-semibold text-soft-white">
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
          <p>React • TypeScript • Cloud Firestore • IndexedDB • jsPDF</p>
        </div>
      </div>
    </footer>
  )
}
