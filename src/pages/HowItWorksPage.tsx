import { ArrowRight, Camera, CheckSquare, IndianRupee, PenTool, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useLanguage } from '../i18n/LanguageContext'

const stepIcons = [Smartphone, Camera, IndianRupee, PenTool, CheckSquare]

export function HowItWorksPage() {
  const { t } = useLanguage()

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <Badge tone="blue">{t.brand.prototypeBadge}</Badge>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {t.howItWorksPage.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t.howItWorksPage.subtitle}
        </p>
      </div>

      {/* 5 Step Cards */}
      <div className="mt-12 space-y-4">
        {t.landing.steps.map((step, idx) => {
          const Icon = stepIcons[idx % stepIcons.length]
          return (
            <Card key={step.step} className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#111827] text-[#34D399] dark:bg-[var(--surface-secondary)]">
                <Icon className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold tracking-wider text-[var(--primary-ink)]">
                    STEP {step.step}
                  </span>
                </div>
                <h2 className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">{step.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {step.desc}
                </p>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Honest Capability Matrix */}
      <Card className="mt-12 overflow-hidden p-0">
        <div className="border-b border-[var(--border)] px-6 py-5">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            {t.howItWorksPage.matrixTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t.howItWorksPage.matrixSubtitle}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[var(--surface-secondary)] text-xs font-bold text-[var(--text-secondary)] uppercase">
              <tr>
                <th className="px-6 py-3.5">{t.howItWorksPage.colCapability}</th>
                <th className="px-5 py-3.5 text-[var(--primary-ink)]">{t.howItWorksPage.colWeb}</th>
                <th className="px-5 py-3.5">{t.howItWorksPage.colAndroid}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {t.howItWorksPage.rows.map((row) => (
                <tr key={row.capability}>
                  <td className="px-6 py-4 font-bold text-[var(--text-primary)]">
                    {row.capability}
                  </td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">{row.web}</td>
                  <td className="px-5 py-4 text-[var(--text-muted)]">{row.android}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-10 text-center">
        <Link to="/repair/new">
          <Button size="lg" variant="primary" iconRight={<ArrowRight className="h-4 w-4" />}>
            {t.howItWorksPage.startNowBtn}
          </Button>
        </Link>
      </div>
    </div>
  )
}
