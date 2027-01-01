import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ThemeMode } from '../types/repair'

const THEME_KEY = 'repairproof-theme-v2'

interface ThemeContextValue {
  theme: ThemeMode
  isDark: boolean
  setTheme: (mode: ThemeMode) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'blueprint' || saved === 'carbon') return saved
    // Migrate old 'dark' preference to the upgraded 'blueprint' theme
    const legacy = window.localStorage.getItem('repairproof-theme')
    if (legacy === 'dark') return 'blueprint'
  } catch {
    // Ignore storage access errors
  }
  return 'light'
}

function applyThemeToDom(mode: ThemeMode) {
  const root = document.documentElement
  const dark = mode !== 'light'
  root.classList.toggle('dark', dark)
  root.setAttribute('data-theme', mode)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme)

  useEffect(() => {
    applyThemeToDom(theme)
    try {
      window.localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Ignore storage access errors
    }
  }, [theme])

  const setTheme = useCallback((mode: ThemeMode) => {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => void
    }
    if (
      typeof doc.startViewTransition === 'function' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      doc.startViewTransition(() => {
        applyThemeToDom(mode)
        setThemeState(mode)
      })
    } else {
      setThemeState(mode)
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'light' ? 'blueprint' : theme === 'blueprint' ? 'carbon' : 'light')
  }, [theme, setTheme])

  const value = useMemo(
    () => ({ theme, isDark: theme !== 'light', setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
