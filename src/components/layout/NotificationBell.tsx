import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCheck, Clock, Receipt, ShieldAlert, Wrench } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import { getAllRecords } from '../../lib/db'
import { formatDateTime } from '../../lib/format'
import { getStageLabel, getWarrantyStatus } from '../../lib/lifecycle'
import type { RepairRecord } from '../../types/repair'

const READ_STORAGE_KEY = 'repairproof-read-notifications-v1'

interface DerivedNotification {
  id: string
  recordId: string
  recordCode: string
  title: string
  detail: string
  timestamp: string
  kind: 'action' | 'warranty' | 'activity'
}

function loadReadIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? new Set(parsed as string[]) : new Set()
  } catch {
    return new Set()
  }
}

function saveReadIds(ids: Set<string>) {
  try {
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify([...ids].slice(-200)))
  } catch {
    // Ignore quota errors
  }
}

export function NotificationBell() {
  const { lang } = useLanguage()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [records, setRecords] = useState<RepairRecord[]>([])
  const [readIds, setReadIds] = useState<Set<string>>(loadReadIds)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let active = true
    const sync = () => {
      void getAllRecords().then((list) => {
        if (active) setRecords(list)
      })
    }
    sync()
    window.addEventListener('repairproof-records-changed', sync)
    return () => {
      active = false
      window.removeEventListener('repairproof-records-changed', sync)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const notifications = useMemo<DerivedNotification[]>(() => {
    const list: DerivedNotification[] = []

    for (const rec of records) {
      const deviceName = [rec.device.brand, rec.device.model].filter(Boolean).join(' ') || rec.recordCode

      // 1. Actionable reminders
      if (
        (rec.repair.estimateItems?.length ?? 0) > 0 &&
        rec.repair.estimateApproval?.status === 'pending'
      ) {
        list.push({
          id: `est-${rec.id}-${rec.repair.estimatedCost}`,
          recordId: rec.id,
          recordCode: rec.recordCode,
          title:
            lang === 'hi'
              ? `${rec.recordCode}: अनुमान स्वीकृति लंबित`
              : `${rec.recordCode}: Estimate awaiting approval`,
          detail: `${deviceName} — ${rec.repair.shopName || 'Repair Shop'}`,
          timestamp: rec.updatedAt,
          kind: 'action',
        })
      }

      if (rec.lifecycleStage === 'ready_for_pickup') {
        list.push({
          id: `pickup-${rec.id}`,
          recordId: rec.id,
          recordCode: rec.recordCode,
          title:
            lang === 'hi'
              ? `${rec.recordCode}: फोन पिकअप के लिए तैयार`
              : `${rec.recordCode}: Phone ready for pickup`,
          detail: `${deviceName} — Complete after-repair check`,
          timestamp: rec.updatedAt,
          kind: 'action',
        })
      }

      const w = getWarrantyStatus(rec.warranty)
      if (w.state === 'active' && w.daysRemaining <= 7) {
        list.push({
          id: `war-${rec.id}-${rec.warranty?.expiresAt}`,
          recordId: rec.id,
          recordCode: rec.recordCode,
          title:
            lang === 'hi'
              ? `${rec.recordCode}: वारंटी ${w.daysRemaining} दिनों में समाप्त`
              : `${rec.recordCode}: Warranty ends in ${w.daysRemaining}d`,
          detail: deviceName,
          timestamp: rec.updatedAt,
          kind: 'warranty',
        })
      }

      // 2. Recent status timeline events (skip static demo seed noise unless latest)
      const latestEvents = [...(rec.statusHistory ?? [])].slice(-2)
      for (const ev of latestEvents) {
        list.push({
          id: `ev-${ev.id}`,
          recordId: rec.id,
          recordCode: rec.recordCode,
          title: `${rec.recordCode}: ${getStageLabel(ev.stage, lang)}`,
          detail: ev.note || `${deviceName} · ${ev.actorName}`,
          timestamp: ev.createdAt,
          kind: 'activity',
        })
      }
    }

    return list
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 12)
  }, [records, lang])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.has(n.id)).length,
    [notifications, readIds],
  )

  const markRead = (id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      saveReadIds(next)
      return next
    })
  }

  const markAllRead = () => {
    const next = new Set(readIds)
    for (const n of notifications) next.add(n.id)
    setReadIds(next)
    saveReadIds(next)
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'relative inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-lg border transition-all',
          'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]',
          'hover:border-[var(--border-hover)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary-ink-hover)]',
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={lang === 'hi' ? 'सूचनाएं' : 'Notifications'}
        title={lang === 'hi' ? 'सूचनाएं' : 'Notifications'}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-extrabold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-50 mt-2 flex max-h-[75dvh] w-80 max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-elevated)] sm:w-96"
            role="menu"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <div>
                <p className="text-xs font-extrabold tracking-wider text-[var(--text-primary)] uppercase">
                  {lang === 'hi' ? 'सूचना केंद्र' : 'Notifications'}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {unreadCount > 0
                    ? `${unreadCount} unread updates`
                    : lang === 'hi'
                      ? 'सभी अपडेट पढ़े जा चुके हैं'
                      : 'All caught up'}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[var(--primary-ink)] hover:text-[var(--primary-ink-hover)] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  {lang === 'hi' ? 'सब पढ़ा हुआ चिह्नित करें' : 'Mark all read'}
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {notifications.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                  {lang === 'hi'
                    ? 'अभी कोई गतिविधि या सूचना नहीं है।'
                    : 'No repair notifications yet.'}
                </div>
              ) : (
                <ul className="space-y-1">
                  {notifications.map((n) => {
                    const unread = !readIds.has(n.id)
                    return (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => {
                            markRead(n.id)
                            setOpen(false)
                            navigate(`/repair/${n.recordId}`)
                          }}
                          className={cn(
                            'flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition',
                            unread
                              ? 'bg-[var(--primary-soft)] hover:bg-[var(--primary-soft-hover)]'
                              : 'hover:bg-[var(--surface-secondary)]',
                          )}
                        >
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--primary-ink)] shadow-xs">
                            {n.kind === 'action' ? (
                              <Receipt className="h-3.5 w-3.5" />
                            ) : n.kind === 'warranty' ? (
                              <ShieldAlert className="h-3.5 w-3.5 text-[var(--warning)]" />
                            ) : (
                              <Wrench className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-bold text-[var(--text-primary)]">
                              {n.title}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-[11px] text-[var(--text-secondary)]">
                              {n.detail}
                            </span>
                            <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                              <Clock className="h-2.5 w-2.5" />
                              {formatDateTime(n.timestamp, lang)}
                            </span>
                          </span>
                          {unread && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--primary)]" />
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
