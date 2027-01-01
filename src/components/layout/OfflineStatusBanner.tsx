import { WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'

export function OfflineStatusBanner() {
  const { lang } = useLanguage()
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  if (online) return null

  return (
    <div
      role="status"
      className="no-print border-b border-[var(--warning-border)] bg-[var(--warning-bg)] px-4 py-2 text-xs font-semibold text-[var(--warning)]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center">
        <WifiOff className="h-3.5 w-3.5 shrink-0" />
        <span>
          {lang === 'hi'
            ? 'ऑफ़लाइन मोड सक्रिय — आपके ड्राफ्ट, फ़ोटो, हस्ताक्षर और PDF निर्यात स्थानीय ब्राउज़र स्टोरेज में सुरक्षित रूप से काम कर रहे हैं।'
            : 'Offline Mode — Drafts, inspection checklists, photos, signatures, and PDF reports continue saving locally in IndexedDB.'}
        </span>
      </div>
    </div>
  )
}
