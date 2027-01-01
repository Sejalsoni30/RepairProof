import { ArrowRight, Code2, Globe2, Scale, ShieldCheck, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useLanguage } from '../i18n/LanguageContext'

export function AboutPage() {
  const { t } = useLanguage()

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#111827] text-[#34D399] dark:bg-[var(--surface)]">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {t.aboutPage.title}
        </h1>
        <p className="mt-2 text-sm font-bold text-[var(--primary-ink)]">{t.brand.tagline}</p>
        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t.aboutPage.subtitle}
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2">
        <Card className="space-y-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <Target className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {t.aboutPage.missionTitle}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.aboutPage.missionBody}
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <Scale className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {t.aboutPage.neutralTitle}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.aboutPage.neutralBody}
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <Globe2 className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {t.aboutPage.indiaTitle}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.aboutPage.indiaBody}
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <Code2 className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {t.aboutPage.roadmapTitle}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.aboutPage.roadmapBody}
          </p>
        </Card>
      </div>

      <Card className="mt-10 flex flex-col items-center justify-between gap-4 border-[var(--border)] bg-[#111827] text-[#F8FAFC] dark:bg-[var(--surface-secondary)] sm:flex-row">
        <div>
          <h2 className="text-lg font-bold">{t.aboutPage.ctaTitle}</h2>
          <p className="mt-0.5 text-sm text-gray-300">{t.brand.prototypeBadge}</p>
        </div>
        <Link to="/repair/new">
          <Button size="lg" variant="primary" iconRight={<ArrowRight className="h-4 w-4" />}>
            {t.aboutPage.ctaBtn}
          </Button>
        </Link>
      </Card>
    </div>
  )
}
