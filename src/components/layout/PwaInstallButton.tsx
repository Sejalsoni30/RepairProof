import { CheckCircle2, Download } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import { usePwaInstallPrompt } from '../../lib/pwa'

export function PwaInstallButton() {
  const { lang } = useLanguage()
  const { canInstall, isInstalled, installing, promptInstall } = usePwaInstallPrompt()

  if (isInstalled) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-[#34D399]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {lang === 'hi' ? 'ऐप इंस्टॉल है (ऑफ़लाइन तैयार)' : 'Installed App (Offline Ready)'}
      </span>
    )
  }

  if (!canInstall) return null

  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      disabled={installing}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#059669]/50 bg-[#059669] px-3.5 py-1 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Download className="h-3.5 w-3.5" />
      {installing
        ? lang === 'hi'
          ? 'इंस्टॉल हो रहा है...'
          : 'Installing...'
        : lang === 'hi'
          ? 'ऐप इंस्टॉल करें (ऑफ़लाइन)'
          : 'Install App (Offline)'}
    </button>
  )
}
