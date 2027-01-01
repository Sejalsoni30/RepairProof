import { useMemo } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { countChecklistProgress } from '../../lib/comparison'
import { LIFECYCLE_STAGES } from '../../lib/lifecycle'
import type { RepairRecord } from '../../types/repair'
import { getStageLabel } from '../repair/RepairTimeline'
import { Card } from '../ui/Card'

export function DashboardCharts({ records }: { records: RepairRecord[] }) {
  const { lang } = useLanguage()

  const stageCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const s of LIFECYCLE_STAGES) map.set(s, 0)
    for (const r of records) {
      map.set(r.lifecycleStage, (map.get(r.lifecycleStage) ?? 0) + 1)
    }
    return LIFECYCLE_STAGES.map((stage) => ({
      stage,
      label: getStageLabel(stage, lang),
      count: map.get(stage) ?? 0,
    }))
  }, [records, lang])

  const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count))

  const checkTotals = useMemo(() => {
    let working = 0
    let problem = 0
    let unable = 0
    for (const r of records) {
      const p = countChecklistProgress(r.beforeHardware)
      working += p.working
      problem += p.problem
      unable += p.unable + p.skipped
    }
    const total = working + problem + unable
    return { working, problem, unable, total }
  }, [records])

  const radius = 42
  const circumference = 2 * Math.PI * radius
  const safeTotal = Math.max(1, checkTotals.total)
  const workingDash = (checkTotals.working / safeTotal) * circumference
  const problemDash = (checkTotals.problem / safeTotal) * circumference
  const unableDash = (checkTotals.unable / safeTotal) * circumference

  if (records.length === 0) return null

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Repair Stage Bar Chart */}
      <Card className="space-y-4 lg:col-span-7">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {lang === 'hi' ? 'रिपेयर चरण वितरण' : 'Repair Stage Distribution'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {lang === 'hi'
              ? 'आपके स्थानीय/क्लाउड रिकॉर्ड के आधार पर वास्तविक गिनती।'
              : 'Computed live from your stored repair records.'}
          </p>
        </div>

        <div className="space-y-2.5">
          {stageCounts.map((item) => (
            <div key={item.stage} className="grid grid-cols-12 items-center gap-3 text-xs">
              <span className="col-span-5 truncate font-medium text-[var(--text-secondary)] sm:col-span-4">
                {item.label}
              </span>
              <div className="col-span-5 h-2.5 overflow-hidden rounded-full bg-[var(--surface-secondary)] sm:col-span-7">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(item.count / maxStageCount) * 100}%`,
                    backgroundColor:
                      item.stage === 'closed' ? 'var(--success)' : 'var(--primary)',
                  }}
                />
              </div>
              <span className="col-span-2 text-right font-bold tabular-nums text-[var(--text-primary)] sm:col-span-1">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Before-Inspection Health Donut Chart */}
      <Card className="flex flex-col justify-between space-y-4 lg:col-span-5">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {lang === 'hi' ? 'जांच परिणाम सारांश' : 'Logged Inspection Checks'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {lang === 'hi'
              ? 'सभी पहले-रिपेयर चेकलिस्ट का कुल वितरण।'
              : 'Aggregate across all recorded before-repair checklists.'}
          </p>
        </div>

        <div className="flex items-center gap-6">
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
              <circle
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke="var(--surface-secondary)"
                strokeWidth="12"
              />
              {checkTotals.total > 0 && (
                <>
                  <circle
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="12"
                    strokeDasharray={`${workingDash} ${circumference}`}
                    strokeDashoffset={0}
                  />
                  <circle
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="12"
                    strokeDasharray={`${problemDash} ${circumference}`}
                    strokeDashoffset={-workingDash}
                  />
                  <circle
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="12"
                    strokeDasharray={`${unableDash} ${circumference}`}
                    strokeDashoffset={-(workingDash + problemDash)}
                  />
                </>
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
                {checkTotals.total}
              </span>
              <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                {lang === 'hi' ? 'चेक' : 'checks'}
              </span>
            </div>
          </div>

          <ul className="space-y-2 text-xs">
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="text-[var(--text-secondary)]">
                {lang === 'hi' ? 'पास' : 'Passed'}:
              </span>
              <strong className="tabular-nums text-[var(--text-primary)]">
                {checkTotals.working}
              </strong>
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <span className="text-[var(--text-secondary)]">
                {lang === 'hi' ? 'फेल / दिक्कत' : 'Failed'}:
              </span>
              <strong className="tabular-nums text-[var(--text-primary)]">
                {checkTotals.problem}
              </strong>
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
              <span className="text-[var(--text-secondary)]">
                {lang === 'hi' ? 'असमर्थ / छोड़ा' : 'Unable / Skipped'}:
              </span>
              <strong className="tabular-nums text-[var(--text-primary)]">
                {checkTotals.unable}
              </strong>
            </li>
          </ul>
        </div>
      </Card>
    </div>
  )
}
