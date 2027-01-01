import { MessageSquare, Star } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import { formatDateTime } from '../../lib/format'
import type { CustomerFeedback, LifecycleStage } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextAreaField } from '../ui/Input'

interface CustomerFeedbackPanelProps {
  lifecycleStage: LifecycleStage
  feedback?: CustomerFeedback
  onSubmitFeedback: (next: CustomerFeedback) => Promise<void>
}

export function CustomerFeedbackPanel({
  lifecycleStage,
  feedback,
  onSubmitFeedback,
}: CustomerFeedbackPanelProps) {
  const { lang } = useLanguage()
  const [rating, setRating] = useState<number>(feedback?.rating ?? 5)
  const [pricingTransparent, setPricingTransparent] = useState<boolean>(
    feedback?.pricingTransparent ?? true,
  )
  const [conditionMatched, setConditionMatched] = useState<boolean>(
    feedback?.conditionMatched ?? true,
  )
  const [timelyUpdates, setTimelyUpdates] = useState<boolean>(feedback?.timelyUpdates ?? true)
  const [comment, setComment] = useState<string>(feedback?.comment ?? '')
  const [editing, setEditing] = useState<boolean>(!feedback)
  const [busy, setBusy] = useState(false)

  const eligible =
    lifecycleStage === 'ready_for_pickup' ||
    lifecycleStage === 'after_completed' ||
    lifecycleStage === 'closed' ||
    Boolean(feedback)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await onSubmitFeedback({
        rating,
        pricingTransparent,
        conditionMatched,
        timelyUpdates,
        comment: comment.trim(),
        submittedAt: new Date().toISOString(),
      })
      setEditing(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <MessageSquare className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {lang === 'hi'
                ? 'ग्राहक अनुभव और प्रतिक्रिया (Customer Feedback)'
                : 'Post-Repair Customer Feedback'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {lang === 'hi'
                ? 'रिपेयर पारदर्शिता, अनुमान स्पष्टता और अनुभव पर अपनी निष्पक्ष प्रतिक्रिया दें।'
                : 'Record honest, transparent feedback after repair completion and pickup.'}
            </p>
          </div>
        </div>
        {feedback && (
          <div className="flex items-center gap-2">
            <Badge tone="emerald">
              <Star className="h-3.5 w-3.5 fill-current" />
              {feedback.rating} / 5
            </Badge>
            <Button size="sm" variant="ghost" onClick={() => setEditing((v) => !v)}>
              {editing ? (lang === 'hi' ? 'बंद करें' : 'Close') : lang === 'hi' ? 'संपादित करें' : 'Edit'}
            </Button>
          </div>
        )}
      </div>

      {!eligible ? (
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-3 text-xs text-[var(--text-muted)]">
          {lang === 'hi'
            ? 'रिपेयर "लेने के लिए तैयार" या "पूर्ण" होने के बाद ग्राहक प्रतिक्रिया दर्ज कर सकेंगे।'
            : 'Feedback unlocks once the repair reaches Ready for Pickup or After-Repair Completed.'}
        </p>
      ) : feedback && !editing ? (
        <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 text-xs">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={cn(
                  'h-4.5 w-4.5',
                  star <= feedback.rating
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-[var(--text-muted)]',
                )}
              />
            ))}
            <span className="ml-2 font-semibold text-[var(--text-muted)]">
              {formatDateTime(feedback.submittedAt, lang)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {feedback.pricingTransparent && (
              <Badge tone="emerald">
                {lang === 'hi' ? 'स्पष्ट मूल्य' : 'Clear pricing'}
              </Badge>
            )}
            {feedback.conditionMatched && (
              <Badge tone="emerald">
                {lang === 'hi' ? 'स्थिति जांच अनुरूप' : 'Condition matched report'}
              </Badge>
            )}
            {feedback.timelyUpdates && (
              <Badge tone="blue">
                {lang === 'hi' ? 'समय पर अपडेट' : 'Timely updates'}
              </Badge>
            )}
          </div>
          {feedback.comment && (
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">{feedback.comment}</p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[var(--text-secondary)] uppercase">
              {lang === 'hi' ? 'रेटिंग चुनें' : 'Overall transparency & experience'}
            </span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="cursor-pointer rounded-lg p-1 transition hover:scale-110"
                  aria-label={`Rate ${star} of 5 stars`}
                >
                  <Star
                    className={cn(
                      'h-6 w-6',
                      star <= rating ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]',
                    )}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-bold text-[var(--text-primary)]">
                {rating} / 5
              </span>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {[
              {
                checked: pricingTransparent,
                onChange: setPricingTransparent,
                en: 'Final price matched quote',
                hi: 'अंतिम बिल अनुमान के अनुरूप था',
              },
              {
                checked: conditionMatched,
                onChange: setConditionMatched,
                en: 'After condition accurately logged',
                hi: 'बाद की स्थिति साफ दर्ज हुई',
              },
              {
                checked: timelyUpdates,
                onChange: setTimelyUpdates,
                en: 'Shop timeline updates were helpful',
                hi: 'शॉप टाइमलाइन अपडेट उपयोगी थे',
              },
            ].map((item) => (
              <label
                key={item.en}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                <span>{lang === 'hi' ? item.hi : item.en}</span>
              </label>
            ))}
          </div>

          <TextAreaField
            label={lang === 'hi' ? 'प्रतिक्रिया टिप्पणी (वैकल्पिक)' : 'Feedback comment (optional)'}
            placeholder={
              lang === 'hi'
                ? 'जैसे: दोनों तरफ़ से जांच और बिल पूरी तरह साफ रहे।'
                : 'e.g. Smooth handover and clear before/after check process.'
            }
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />

          <div className="flex justify-end">
            <Button type="submit" size="md" variant="primary" loading={busy}>
              {feedback
                ? lang === 'hi'
                  ? 'प्रतिक्रिया अपडेट करें'
                  : 'Update Feedback'
                : lang === 'hi'
                  ? 'प्रतिक्रिया जमा करें'
                  : 'Submit Feedback'}
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
