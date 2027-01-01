import { CheckCircle2, Clock, FileEdit, HelpCircle, MinusCircle, RefreshCw, AlertCircle } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'
import type { CheckStatus, ComparisonStatus, RecordStatus } from '../../types/repair'
import { Badge, type BadgeTone } from '../ui/Badge'

export function RecordStatusBadge({ status }: { status: RecordStatus }) {
  const { t } = useLanguage()
  const config: Record<RecordStatus, { tone: BadgeTone; icon: typeof FileEdit }> = {
    draft: { tone: 'slate', icon: FileEdit },
    before_signed: { tone: 'blue', icon: Clock },
    completed: { tone: 'emerald', icon: CheckCircle2 },
  }
  const { tone, icon: Icon } = config[status]
  return (
    <Badge tone={tone}>
      <Icon className="h-3.5 w-3.5" />
      {t.status[status]}
    </Badge>
  )
}

export function CheckStatusBadge({ status }: { status: CheckStatus }) {
  const { t } = useLanguage()
  if (!status) {
    return <Badge tone="slate">{t.checkStatus.pending}</Badge>
  }
  const map: Record<Exclude<CheckStatus, null>, { tone: BadgeTone; icon: typeof CheckCircle2 }> = {
    working: { tone: 'emerald', icon: CheckCircle2 },
    problem: { tone: 'amber', icon: AlertCircle },
    unable: { tone: 'slate', icon: HelpCircle },
    skipped: { tone: 'slate', icon: MinusCircle },
  }
  const { tone, icon: Icon } = map[status]
  return (
    <Badge tone={tone}>
      <Icon className="h-3.5 w-3.5" />
      {t.checkStatus[status]}
    </Badge>
  )
}

export function ComparisonStatusBadge({ result }: { result: ComparisonStatus }) {
  const { t } = useLanguage()
  const map: Record<ComparisonStatus, { tone: BadgeTone; icon: typeof CheckCircle2 }> = {
    no_change: { tone: 'emerald', icon: CheckCircle2 },
    issue_resolved: { tone: 'blue', icon: RefreshCw },
    new_issue_detected: { tone: 'orange', icon: AlertCircle },
    unable_to_test: { tone: 'slate', icon: HelpCircle },
  }
  const { tone, icon: Icon } = map[result]
  return (
    <Badge tone={tone}>
      <Icon className="h-3.5 w-3.5" />
      {t.comparison[result]}
    </Badge>
  )
}
