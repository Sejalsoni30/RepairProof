import { ShieldCheck } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { useRecords } from '../hooks/useRecords'
import { useLanguage } from '../i18n/LanguageContext'

export function NewRepairPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { createDraft } = useRecords()
  const creatingRef = useRef(false)

  useEffect(() => {
    if (creatingRef.current) return
    creatingRef.current = true
    void createDraft().then((draft) => {
      navigate(`/repair/${draft.id}/before`, { replace: true })
    })
  }, [createDraft, navigate])

  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <Card className="flex flex-col items-center gap-3 py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
          <ShieldCheck className="h-6 w-6 animate-pulse" />
        </div>
        <p className="text-sm font-semibold text-[var(--text-primary)]">{t.common.loading}</p>
      </Card>
    </div>
  )
}
