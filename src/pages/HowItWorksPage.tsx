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
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101B32] sm:text-4xl">
          {t.howItWorksPage.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {t.howItWorksPage.subtitle}
        </p>
      </div>

      {/* 5 Step Cards */}
      <div className="mt-12 space-y-4">
        {t.landing.steps.map((step, idx) => {
          const Icon = stepIcons[idx % stepIcons.length]
          return (
            <Card key={step.step} className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#101B32] text-[#38BDF8]">
                <Icon className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold tracking-wider text-[#2563EB]">
                    STEP {step.step}
                  </span>
                </div>
                <h2 className="mt-0.5 text-lg font-bold text-[#101B32]">{step.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Honest Capability Matrix */}
      <Card className="mt-12 overflow-hidden p-0">
        <div className="border-b border-slate-100 px-6 py-5">
          <h2 className="text-xl font-bold text-[#101B32]">{t.howItWorksPage.matrixTitle}</h2>
          <p className="mt-1 text-sm text-slate-600">{t.howItWorksPage.matrixSubtitle}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#F5F7FB] text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-6 py-3.5">{t.howItWorksPage.colCapability}</th>
                <th className="px-5 py-3.5 text-[#2563EB]">{t.howItWorksPage.colWeb}</th>
                <th className="px-5 py-3.5">{t.howItWorksPage.colAndroid}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {t.howItWorksPage.rows.map((row) => (
                <tr key={row.capability}>
                  <td className="px-6 py-4 font-bold text-[#101B32]">{row.capability}</td>
                  <td className="px-5 py-4 text-slate-700">{row.web}</td>
                  <td className="px-5 py-4 text-slate-500">{row.android}</td>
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
