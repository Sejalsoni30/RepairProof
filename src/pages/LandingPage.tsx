import { motion } from 'framer-motion'
import {
  ArrowRight,
  Camera,
  CheckSquare,
  ClipboardList,
  Cpu,
  EyeOff,
  FileText,
  FolderLock,
  HardDrive,
  IndianRupee,
  Info,
  KeyRound,
  LayoutDashboard,
  MessageSquareOff,
  PenTool,
  Scale,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Users,
  Volume2,
  WifiOff,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PhoneDiagnosticIllustration } from '../components/illustrations/PhoneDiagnosticIllustration'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useLanguage } from '../i18n/LanguageContext'

const problemIcons = [ShieldAlert, ClipboardList, Users, Scale]
const stepIcons = [Smartphone, Camera, IndianRupee, PenTool, CheckSquare]
const featureIcons = [CheckSquare, Cpu, Camera, IndianRupee, PenTool, FileText, WifiOff, Volume2]
const trustIcons = [KeyRound, MessageSquareOff, EyeOff, Shield, Scale, FolderLock]

export function LandingPage() {
  const { t } = useLanguage()

  return (
    <div>
      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden border-b border-[var(--border)] bg-diagnostic-grid">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] px-3.5 py-1 text-xs font-bold text-[var(--primary-ink)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.landing.heroEyebrow}
              </span>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[54px] lg:leading-[1.12]">
                {t.landing.heroHeadline}
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                {t.landing.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link to="/repair/new">
                  <Button size="lg" variant="primary" iconRight={<ArrowRight className="h-4 w-4" />}>
                    {t.landing.primaryCta}
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button size="lg" variant="secondary">
                    {t.landing.secondaryCta}
                  </Button>
                </a>
                <Link to="/dashboard">
                  <Button size="lg" variant="ghost" icon={<LayoutDashboard className="h-4 w-4" />}>
                    {t.landing.dashboardCta}
                  </Button>
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5 text-[var(--primary-ink)]" />
                  {t.landing.heroNote}
                </span>
              </div>
            </motion.div>

            <div className="lg:col-span-5">
              <PhoneDiagnosticIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* ===== PROBLEM SECTION ===== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-wider text-[var(--primary-ink)] uppercase">
            {t.landing.problemEyebrow}
          </p>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {t.landing.problemTitle}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
            {t.landing.problemSubtitle}
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.landing.problems.map((item, idx) => {
            const Icon = problemIcons[idx % problemIcons.length]
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ delay: idx * 0.06, duration: 0.35 }}
              >
                <Card className="group h-full" interactive>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)] transition-colors group-hover:bg-[#047857] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.desc}
                  </p>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* ===== HOW IT WORKS (5 STEPS) ===== */}
      <section
        id="how-it-works"
        className="border-y border-[var(--border)] bg-[var(--surface)] py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-wider text-[var(--primary-ink)] uppercase">
              {t.landing.howEyebrow}
            </p>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {t.landing.howTitle}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
              {t.landing.howSubtitle}
            </p>
          </div>

          <div className="relative mt-12 grid gap-5 md:grid-cols-5">
            {t.landing.steps.map((step, idx) => {
              const Icon = stepIcons[idx % stepIcons.length]
              return (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ delay: idx * 0.06, duration: 0.35 }}
                  className="group relative flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-5 transition-colors hover:border-[var(--border-hover)]"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111827] text-[#34D399] transition-colors group-hover:bg-[#047857] group-hover:text-white dark:bg-[var(--surface-muted)] dark:group-hover:bg-[#047857]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-extrabold tracking-wider text-[var(--primary-ink)]">
                      {step.step}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] sm:text-[15px]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                    {step.desc}
                  </p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ===== FEATURES (8 ITEMS) ===== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-wider text-[var(--primary-ink)] uppercase">
            {t.landing.featuresEyebrow}
          </p>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {t.landing.featuresTitle}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
            {t.landing.featuresSubtitle}
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.landing.features.map((feat, idx) => {
            const Icon = featureIcons[idx % featureIcons.length]
            return (
              <Card key={feat.title} className="group h-full" interactive>
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--primary-ink)] transition-colors group-hover:border-[#047857] group-hover:bg-[#047857] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {feat.desc}
                </p>
              </Card>
            )
          })}
        </div>
      </section>

      {/* ===== TRUST & PRIVACY ===== */}
      <section className="border-t border-[var(--border)] bg-[#111827] py-16 text-[#F8FAFC] dark:bg-[#0B0F19] lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4">
              <p className="text-xs font-bold tracking-wider text-[#34D399] uppercase">
                {t.landing.trustEyebrow}
              </p>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-3xl">
                {t.landing.trustTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-300 sm:text-base">
                {t.landing.trustSubtitle}
              </p>

              <div className="mt-6 rounded-2xl border border-[#34D399]/25 bg-white/5 p-4 text-xs leading-relaxed text-gray-200">
                <div className="mb-1.5 flex items-center gap-2 font-bold text-[#34D399]">
                  <Info className="h-4 w-4 shrink-0" />
                  <span>{t.landing.platformNoteTitle}</span>
                </div>
                <p className="text-gray-300">{t.landing.platformNoteDesc}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
              {t.landing.trustPoints.map((point, idx) => {
                const Icon = trustIcons[idx % trustIcons.length]
                return (
                  <div
                    key={point.title}
                    className="group rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-[#047857]/70 hover:bg-white/[0.08]"
                  >
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#059669]/25 text-[#34D399] transition-colors group-hover:bg-[#047857] group-hover:text-white">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <h3 className="text-sm font-bold text-[#F8FAFC] sm:text-[15px]">{point.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-300 sm:text-sm">
                      {point.desc}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ===== FINAL CTA ===== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-elevated)] sm:p-12">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {t.landing.finalCtaTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
            {t.landing.finalCtaSubtitle}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/repair/new">
              <Button size="lg" variant="primary" iconRight={<ArrowRight className="h-4 w-4" />}>
                {t.landing.finalCtaButton}
              </Button>
            </Link>
            <Link to="/privacy">
              <Button size="lg" variant="secondary">
                {t.nav.privacy}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
