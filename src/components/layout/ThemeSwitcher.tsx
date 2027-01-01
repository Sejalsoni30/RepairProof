import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Monitor, Moon, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import type { ThemeMode } from '../../types/repair'

export function ThemeSwitcher() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const { lang } = useLanguage()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const options: Array<{
    id: ThemeMode
    label: string
    subtitle: string
    icon: typeof Sun
  }> = [
    {
      id: 'light',
      label: lang === 'hi' ? 'लाइट मोड' : 'Light',
      subtitle: lang === 'hi' ? 'सॉफ्ट व्हाइट और एमराल्ड ग्रीन' : 'Soft white & emerald green',
      icon: Sun,
    },
    {
      id: 'dark',
      label: lang === 'hi' ? 'डार्क मोड' : 'Dark',
      subtitle: lang === 'hi' ? 'डार्क चारकोल और एमराल्ड' : 'Deep charcoal & emerald',
      icon: Moon,
    },
    {
      id: 'system',
      label: lang === 'hi' ? 'सिस्टम डिफ़ॉल्ट' : 'System Default',
      subtitle:
        lang === 'hi'
          ? `डिवाइस अनुसार (${resolvedTheme === 'dark' ? 'डार्क' : 'लाइट'})`
          : `Follows OS (${resolvedTheme === 'dark' ? 'Dark' : 'Light'})`,
      icon: Monitor,
    },
  ]

  const active = options.find((o) => o.id === theme) ?? options[2]
  const ActiveIcon = active.icon

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-all duration-150',
          'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]',
          'hover:border-[var(--border-hover)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary-ink-hover)]',
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={lang === 'hi' ? 'थीम चुनें' : 'Select theme'}
        title={`${active.label}`}
      >
        <ActiveIcon className="h-3.5 w-3.5 text-[var(--primary-ink)]" />
        <span className="hidden md:inline xl:hidden 2xl:inline">{active.label}</span>
        <ChevronDown
          className={cn(
            'h-3 w-3 text-[var(--text-secondary)] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            role="menu"
            aria-label={lang === 'hi' ? 'थीम विकल्प' : 'Theme options'}
            className="absolute right-0 z-50 mt-2 w-60 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-elevated)]"
          >
            <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              {lang === 'hi' ? 'दिखावट (Theme)' : 'Appearance'}
            </p>
            {options.map((opt) => {
              const Icon = opt.icon
              const selected = opt.id === theme
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    setTheme(opt.id)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors',
                    selected
                      ? 'bg-[var(--primary-soft)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
                      selected
                        ? 'border-[var(--primary-soft-border)] bg-[var(--surface)] text-[var(--primary-ink)]'
                        : 'border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-secondary)]',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold leading-tight text-[var(--text-primary)]">
                      {opt.label}
                    </span>
                    <span className="block text-[11px] text-[var(--text-secondary)]">
                      {opt.subtitle}
                    </span>
                  </span>
                  {selected && <Check className="h-4 w-4 shrink-0 text-[var(--primary-ink)]" />}
                </button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
