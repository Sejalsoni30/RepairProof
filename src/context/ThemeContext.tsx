import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { ResolvedTheme, ThemeMode } from '../types/repair'

const THEME_KEY = 'repairproof-theme-v3'

interface ThemeContextValue {
  theme: ThemeMode
  resolvedTheme: ResolvedTheme
  isDark: boolean
  setTheme: (mode: ThemeMode) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved

    // Gracefully migrate earlier theme preferences
    const prevV2 = window.localStorage.getItem('repairproof-theme-v2')
    if (prevV2 === 'light') return 'light'
    if (prevV2 === 'blueprint' || prevV2 === 'carbon') return 'dark'

    const prevV1 = window.localStorage.getItem('repairproof-theme')
    if (prevV1 === 'dark' || prevV1 === 'light') return prevV1
  } catch {
    // Ignore storage access errors
  }
  return 'system'
}

function resolveThemeMode(mode: ThemeMode, systemPref: ResolvedTheme): ResolvedTheme {
  return mode === 'system' ? systemPref : mode
}

function applyResolvedTheme(resolved: ResolvedTheme) {
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.setAttribute('data-theme', resolved)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme)
  const [systemPref, setSystemPref] = useState<ResolvedTheme>(getSystemTheme)

  const resolvedTheme = resolveThemeMode(theme, systemPref)

  // Track live OS theme changes for System Default mode
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPref(e.matches ? 'dark' : 'light')
    }
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [])

  // Apply resolved theme class & persist user selection
  useEffect(() => {
    applyResolvedTheme(resolvedTheme)
    try {
      window.localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Ignore storage access errors
    }
  }, [theme, resolvedTheme])

  const setTheme = useCallback(
    (mode: ThemeMode) => {
      const nextResolved = resolveThemeMode(mode, getSystemTheme())
      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => void
      }
      if (
        typeof doc.startViewTransition === 'function' &&
        !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        doc.startViewTransition(() => {
          applyResolvedTheme(nextResolved)
          setThemeState(mode)
        })
      } else {
        setThemeState(mode)
      }
    },
    [],
  )

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')
  }, [theme, setTheme])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      isDark: resolvedTheme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, resolvedTheme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
