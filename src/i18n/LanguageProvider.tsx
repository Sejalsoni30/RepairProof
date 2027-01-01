import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Language } from '../types/repair'
import { en } from './en'
import { hi } from './hi'
import { LanguageContext, type LanguageContextValue } from './LanguageContext'

const STORAGE_KEY = 'repairproof-lang-v2'

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'hi') {
      return saved
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Ignore storage access errors
    }
  }, [lang])

  const setLang = useCallback((next: Language) => {
    setLangState(next)
  }, [])

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'hi' ? 'en' : 'hi'))
  }, [])

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      t: lang === 'hi' ? hi : en,
      setLang,
      toggleLang,
    }),
    [lang, setLang, toggleLang],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
