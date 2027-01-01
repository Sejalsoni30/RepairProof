import { Home, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { useLanguage } from '../i18n/LanguageContext'

export function NotFoundPage() {
  const { t } = useLanguage()
  return (
    <div className="mx-auto max-w-2xl px-4 py-20">
      <EmptyState
        icon={<SearchX className="h-7 w-7" />}
        title="404 — Page Not Found"
        description={t.detail.notFoundDesc}
        action={
          <Link to="/">
            <Button variant="primary" icon={<Home className="h-4 w-4" />}>
              {t.common.goHome}
            </Button>
          </Link>
        }
      />
    </div>
  )
}
