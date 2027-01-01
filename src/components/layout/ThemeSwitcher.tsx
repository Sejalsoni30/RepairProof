import { AnimatePresence, motion } from 'framer-motion'
import { Check, MoonStar, Sparkles, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/cn'
import type { ThemeMode } from '../../types/repair'

const THEMES: Array<{
  id: ThemeMode
  name: string
  subtitle: string
  swatch: string
  icon: typeof Sun
}> = [
  {
    id: 'light',
    name: 'Studio Light',
    subtitle: 'Crisp white & navy',
    swatch: 'linear-gradient(135deg, #FFFFFF 0%, #E2E8F0 55%, #2563EB 100%)',
    icon: Sun,
  },
  {
    id: 'blueprint',
    name: 'Diagnostic Blueprint',
    subtitle: 'Obsidian glass & cyan grid',
    swatch: 'linear-gradient(135deg, #060D1E 0%, #0F2342 55%, #38BDF8 100%)',
    icon: Sparkles,
  },
  {
    id: 'carbon',
    name: 'Carbon Lab',
    subtitle: 'Neutral matte graphite',
    swatch: 'linear-gradient(135deg, #0A0C10 0%, #1C2029 58%, #60A5FA 100%)',
    icon: MoonStar,
  },
]

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()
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

  const active = THEMES.find((x) => x.id === theme) ?? THEMES[0]
  const ActiveIcon = active.icon

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-all',
          'border-slate-200 bg-white text-[#101B32] hover:bg-slate-50',
          'dark:border-sky-400/25 dark:bg-slate-900/75 dark:text-slate-100 dark:hover:border-sky-400/45',
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Choose appearance theme"
        title={`Theme: ${active.name}`}
      >
        <span
          className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10 dark:ring-white/25"
          style={{ background: active.swatch }}
        />
        <ActiveIcon className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#38BDF8]" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            role="menu"
            className="theme-popover absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-elevated z-50"
          >
            <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              Appearance
            </p>
            {THEMES.map((item) => {
              const Icon = item.icon
              const selected = item.id === theme
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    setTheme(item.id)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition',
                    selected
                      ? 'bg-blue-50 text-[#101B32] dark:bg-sky-500/15 dark:text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5',
                  )}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-xs ring-1 ring-black/10 dark:ring-white/20"
                    style={{ background: item.swatch }}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4',
                        item.id === 'light' ? 'text-[#101B32]' : 'text-white',
                      )}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold leading-tight">{item.name}</span>
                    <span className="block text-[10.5px] text-slate-500 dark:text-slate-400">
                      {item.subtitle}
                    </span>
                  </span>
                  {selected && (
                    <Check className="h-4 w-4 shrink-0 text-[#2563EB] dark:text-[#38BDF8]" />
                  )}
                </button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
