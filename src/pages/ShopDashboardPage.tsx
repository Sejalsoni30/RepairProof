import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FolderOpen,
  PackageCheck,
  Search,
  Star,
  Store,
  UserCheck,
  Wrench,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { RecordStatusBadge } from '../components/records/StatusBadge'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { useAuth } from '../context/AuthContext'
import { useRecords } from '../hooks/useRecords'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { cn } from '../lib/cn'
import { formatDateTime, formatINR } from '../lib/format'
import { appendStatusEvent, getStageLabel } from '../lib/lifecycle'
import type { LifecycleStage, RepairRecord } from '../types/repair'

type ShopFilter = 'all' | 'needs_review' | 'in_progress' | 'ready' | 'completed'

function getShopBucket(rec: RepairRecord): Exclude<ShopFilter, 'all'> {
  if (rec.lifecycleStage === 'closed' || rec.lifecycleStage === 'after_completed') return 'completed'
  if (rec.lifecycleStage === 'ready_for_pickup') return 'ready'
  if (rec.lifecycleStage === 'in_progress' || rec.lifecycleStage === 'shop_confirmed') {
    return 'in_progress'
  }
  return 'needs_review'
}

export function ShopDashboardPage() {
  const { lang } = useLanguage()
  const { profile } = useAuth()
  const { records, loading, updateRecord } = useRecords()
  const { showToast } = useToast()

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ShopFilter>('all')
  const [onlyMatchingShop, setOnlyMatchingShop] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const shopLabel = profile?.role === 'shop' ? profile.shopName || profile.fullName : ''

  const scopedRecords = useMemo(() => {
    if (!onlyMatchingShop || !shopLabel) return records
    const needle = shopLabel.trim().toLowerCase()
    return records.filter(
      (r) =>
        r.repair.shopName.trim().toLowerCase().includes(needle) ||
        r.shopId === profile?.id,
    )
  }, [records, onlyMatchingShop, shopLabel, profile?.id])

  const counts = useMemo(() => {
    let needsReview = 0
    let inProgress = 0
    let ready = 0
    let completed = 0
    let ratingSum = 0
    let ratingCount = 0
    for (const r of scopedRecords) {
      const b = getShopBucket(r)
      if (b === 'needs_review') needsReview++
      else if (b === 'in_progress') inProgress++
      else if (b === 'ready') ready++
      else completed++
      if (r.feedback) {
        ratingSum += r.feedback.rating
        ratingCount++
      }
    }
    const avgRating = ratingCount > 0 ? (ratingSum / ratingCount).toFixed(1) : null
    return { total: scopedRecords.length, needsReview, inProgress, ready, completed, avgRating, ratingCount }
  }, [scopedRecords])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return scopedRecords.filter((rec) => {
      if (filter !== 'all' && getShopBucket(rec) !== filter) return false
      if (!q) return true
      return (
        rec.recordCode.toLowerCase().includes(q) ||
        rec.device.brand.toLowerCase().includes(q) ||
        rec.device.model.toLowerCase().includes(q) ||
        rec.device.ownerName.toLowerCase().includes(q) ||
        rec.repair.shopName.toLowerCase().includes(q) ||
        rec.repair.reportedIssue.toLowerCase().includes(q)
      )
    })
  }, [scopedRecords, filter, query])

  const handleQuickStage = async (
    rec: RepairRecord,
    nextStage: LifecycleStage,
    note: string,
  ) => {
    setBusyId(rec.id)
    try {
      const actorName =
        profile?.role === 'shop'
          ? profile.shopName || profile.fullName
          : rec.repair.technicianName || rec.repair.shopName || 'Repair Shop'
      const updated = appendStatusEvent(rec, nextStage, note, 'shop', actorName)
      await updateRecord(updated)
      showToast(
        lang === 'hi'
          ? `${rec.recordCode} की स्थिति अपडेट की गई`
          : `Updated ${rec.recordCode} to ${getStageLabel(nextStage, 'en')}`,
        'success',
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Shop Header */}
      <Card className="mb-6 border-[var(--border-strong)] bg-[#111827] text-[#F8FAFC] dark:bg-[var(--surface-secondary)]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#34D399]">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold tracking-wider text-[#34D399] uppercase">
                  {lang === 'hi' ? 'रिपेयर शॉप डैशबोर्ड' : 'Repair Shop Workbench'}
                </span>
                {profile?.role === 'shop' ? (
                  <Badge tone="emerald">
                    <UserCheck className="h-3.5 w-3.5" />
                    {profile.shopName || profile.fullName}
                  </Badge>
                ) : (
                  <Badge tone="slate">
                    {lang === 'hi' ? 'साझा शॉप व्यू' : 'Workspace View'}
                  </Badge>
                )}
                {counts.avgRating && (
                  <Badge tone="amber">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {counts.avgRating} / 5 ({counts.ratingCount})
                  </Badge>
                )}
              </div>
              <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
                {profile?.role === 'shop' && profile.shopName
                  ? profile.shopName
                  : lang === 'hi'
                    ? 'शॉप रिपेयर कतार और स्थिति'
                    : 'Shop Repair Queue & Tracking'}
              </h1>
              <p className="mt-1 text-xs text-gray-300 sm:text-sm">
                {profile?.role === 'shop'
                  ? [profile.fullName, profile.phone, profile.shopAddress].filter(Boolean).join(' · ') ||
                    'Manage incoming phone inspections, repair estimates, and pickup readiness.'
                  : lang === 'hi'
                    ? 'ग्राहक द्वारा साझा किए गए रिपेयर अनुरोध देखें, जांच पुष्टि करें, और स्थिति अपडेट करें।'
                    : 'Review customer handovers, post shop confirmations, update repair stages, and launch individual Shop Portals.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile?.role !== 'shop' && (
              <Link to="/auth">
                <Button size="sm" variant="primary" icon={<Store className="h-4 w-4" />}>
                  {lang === 'hi' ? 'शॉप प्रोफ़ाइल से जुड़ें' : 'Sign in as Repair Shop'}
                </Button>
              </Link>
            )}
            <Link to="/dashboard">
              <Button
                size="sm"
                variant="secondary"
                className="border-white/15 bg-white/10 text-[#F8FAFC] hover:border-[#34D399] hover:bg-[#047857] hover:text-white"
              >
                {lang === 'hi' ? 'ग्राहक डैशबोर्ड' : 'Customer Dashboard'}
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Shop KPI Strip */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          {
            key: 'all' as ShopFilter,
            label: lang === 'hi' ? 'कुल जॉब्स' : 'Total Records',
            value: counts.total,
            icon: FolderOpen,
            style: 'bg-[var(--surface-secondary)] text-[var(--text-primary)]',
          },
          {
            key: 'needs_review' as ShopFilter,
            label: lang === 'hi' ? 'जांच / पुष्टि बाकी' : 'Needs Review',
            value: counts.needsReview,
            icon: Clock,
            style: 'bg-[var(--warning-bg)] text-[var(--warning)]',
          },
          {
            key: 'in_progress' as ShopFilter,
            label: lang === 'hi' ? 'मरम्मत जारी' : 'In Progress',
            value: counts.inProgress,
            icon: Wrench,
            style: 'bg-[var(--primary-soft)] text-[var(--primary-ink)]',
          },
          {
            key: 'ready' as ShopFilter,
            label: lang === 'hi' ? 'पिकअप तैयार' : 'Ready Pickup',
            value: counts.ready,
            icon: PackageCheck,
            style: 'bg-[var(--accent-soft)] text-[var(--accent)]',
          },
          {
            key: 'completed' as ShopFilter,
            label: lang === 'hi' ? 'पूर्ण' : 'Completed',
            value: counts.completed,
            icon: CheckCircle2,
            style: 'bg-[var(--success-bg)] text-[var(--success)]',
          },
        ].map((kpi) => {
          const Icon = kpi.icon
          const selected = filter === kpi.key
          return (
            <button
              key={kpi.key}
              type="button"
              onClick={() => setFilter(kpi.key)}
              className="cursor-pointer text-left"
            >
              <Card
                className={cn(
                  'h-full p-4',
                  selected && 'border-[var(--primary)] ring-2 ring-[var(--primary-soft)]',
                )}
                interactive
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.style}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                    {loading ? '—' : kpi.value}
                  </span>
                </div>
                <p className="mt-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                  {kpi.label}
                </p>
              </Card>
            </button>
          )
        })}
      </div>

      {/* Search + Scope Controls */}
      <Card className="mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'रिकॉर्ड ID, ग्राहक या मॉडल से खोजें...'
                  : 'Search by record ID, customer, device model, or issue...'
              }
              className="min-h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-input)] py-2 pr-3 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {shopLabel && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={onlyMatchingShop}
                  onChange={(e) => setOnlyMatchingShop(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--primary)]"
                />
                <span>
                  {lang === 'hi' ? `केवल "${shopLabel}"` : `Only "${shopLabel}"`}
                </span>
              </label>
            )}

            {(
              [
                ['all', lang === 'hi' ? 'सभी' : 'All'],
                ['needs_review', lang === 'hi' ? 'समीक्षा बाकी' : 'Needs Review'],
                ['in_progress', lang === 'hi' ? 'जारी' : 'In Progress'],
                ['ready', lang === 'hi' ? 'तैयार' : 'Ready'],
                ['completed', lang === 'hi' ? 'पूर्ण' : 'Completed'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn(
                  'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                  filter === key
                    ? 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]'
                    : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary-ink-hover)]',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Queue List */}
      {loading ? (
        <Card className="py-12 text-center text-sm text-[var(--text-muted)]">
          {lang === 'hi' ? 'लोड हो रहा है...' : 'Loading shop queue...'}
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Store className="h-7 w-7" />}
          title={lang === 'hi' ? 'इस फ़िल्टर में कोई जॉब नहीं मिला' : 'No repairs in this view'}
          description={
            lang === 'hi'
              ? 'फिल्टर बदलें या ग्राहक द्वारा साझा किए गए आमंत्रण लिंक से पोर्टल खोलें।'
              : 'Try clearing search filters or open a customer share link to collaborate on a device.'
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => {
            const busy = busyId === rec.id
            return (
              <Card key={rec.id} className="space-y-4">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[var(--text-primary)]">
                        {rec.recordCode}
                      </span>
                      <RecordStatusBadge status={rec.status} />
                      <Badge tone="blue">{getStageLabel(rec.lifecycleStage, lang)}</Badge>
                      <Badge tone="slate">v{rec.version}</Badge>
                      {rec.feedback && (
                        <Badge tone="amber">
                          <Star className="h-3 w-3 fill-current" />
                          {rec.feedback.rating}/5
                        </Badge>
                      )}
                      {rec.isDemo && <Badge tone="cyan">Demo</Badge>}
                    </div>

                    <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                      {[rec.device.brand, rec.device.model].filter(Boolean).join(' ') || 'Untitled Device'}
                      <span className="ml-2 text-sm font-semibold text-[var(--text-secondary)]">
                        · {rec.device.ownerName || 'Owner'}
                      </span>
                    </h2>

                    <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                      <strong>{lang === 'hi' ? 'समस्या' : 'Issue'}:</strong>{' '}
                      {rec.repair.reportedIssue || '—'} ·{' '}
                      <strong>{lang === 'hi' ? 'शॉप' : 'Shop'}:</strong>{' '}
                      {rec.repair.shopName || 'Unassigned'} ·{' '}
                      <strong>{lang === 'hi' ? 'अनुमान' : 'Estimate'}:</strong>{' '}
                      <span className="tabular-nums font-bold text-[var(--text-primary)]">
                        {formatINR(rec.repair.estimatedCost)}
                      </span>
                    </p>

                    <p className="text-[11px] text-[var(--text-muted)]">
                      Updated: {formatDateTime(rec.updatedAt, lang)}
                      {rec.repair.expectedCompletionDate
                        ? ` · ETA: ${rec.repair.expectedCompletionDate}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {rec.lifecycleStage !== 'shop_confirmed' &&
                      rec.lifecycleStage !== 'in_progress' &&
                      rec.lifecycleStage !== 'ready_for_pickup' &&
                      rec.lifecycleStage !== 'after_completed' &&
                      rec.lifecycleStage !== 'closed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={busy}
                          icon={<ClipboardCheck className="h-3.5 w-3.5" />}
                          onClick={() =>
                            void handleQuickStage(
                              rec,
                              'shop_confirmed',
                              'Shop confirmed intake inspection via Shop Workbench',
                            )
                          }
                        >
                          {lang === 'hi' ? 'पुष्टि करें' : 'Confirm Intake'}
                        </Button>
                      )}

                    {rec.lifecycleStage !== 'in_progress' &&
                      rec.lifecycleStage !== 'ready_for_pickup' &&
                      rec.lifecycleStage !== 'after_completed' &&
                      rec.lifecycleStage !== 'closed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={busy}
                          icon={<Wrench className="h-3.5 w-3.5" />}
                          onClick={() =>
                            void handleQuickStage(
                              rec,
                              'in_progress',
                              'Repair work started by shop',
                            )
                          }
                        >
                          {lang === 'hi' ? 'मरम्मत शुरू' : 'Start Work'}
                        </Button>
                      )}

                    {(rec.lifecycleStage === 'shop_confirmed' ||
                      rec.lifecycleStage === 'in_progress') && (
                      <Button
                        size="sm"
                        variant="primary"
                        loading={busy}
                        icon={<PackageCheck className="h-3.5 w-3.5" />}
                        onClick={() =>
                          void handleQuickStage(
                            rec,
                            'ready_for_pickup',
                            'Phone ready for customer pickup & after-inspection',
                          )
                        }
                      >
                        {lang === 'hi' ? 'पिकअप तैयार' : 'Ready for Pickup'}
                      </Button>
                    )}

                    <Link to={`/shop/${encodeURIComponent(rec.shareToken)}`}>
                      <Button
                        size="sm"
                        variant="navy"
                        icon={<ExternalLink className="h-3.5 w-3.5" />}
                      >
                        {lang === 'hi' ? 'शॉप पोर्टल' : 'Shop Portal'}
                      </Button>
                    </Link>

                    <Link to={`/repair/${rec.id}`}>
                      <Button size="sm" variant="secondary">
                        {lang === 'hi' ? 'विवरण' : 'Full Record'}
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
