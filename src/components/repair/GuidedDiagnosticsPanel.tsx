import { Maximize2, Palette, RotateCcw, Smartphone, Vibrate, Volume2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import type { HardwareTestId } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'

interface GuidedDiagnosticsPanelProps {
  testId: HardwareTestId
  onAppendNote?: (snippet: string) => void
}

const DISPLAY_SWATCHES = [
  { name: 'White', hex: '#FFFFFF', darkText: true },
  { name: 'Black', hex: '#000000', darkText: false },
  { name: 'Red', hex: '#EF4444', darkText: false },
  { name: 'Green', hex: '#10B981', darkText: false },
  { name: 'Blue', hex: '#2563EB', darkText: false },
  { name: 'Neutral Gray', hex: '#64748B', darkText: false },
] as const

const TOUCH_CELL_COUNT = 24

export function GuidedDiagnosticsPanel({ testId, onAppendNote }: GuidedDiagnosticsPanelProps) {
  const { lang } = useLanguage()

  // 1. Touch grid state
  const [touchedCells, setTouchedCells] = useState<Record<number, boolean>>({})
  const [dragging, setDragging] = useState(false)

  // 2. Display colour fullscreen state
  const [colorOverlayOpen, setColorOverlayOpen] = useState(false)
  const [colorIdx, setColorIdx] = useState(0)

  // 3. Audio / vibration feedback state
  const [helperMsg, setHelperMsg] = useState('')

  useEffect(() => {
    if (!colorOverlayOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setColorOverlayOpen(false)
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setColorIdx((i) => (i + 1) % DISPLAY_SWATCHES.length)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [colorOverlayOpen])

  const touchedCount = Object.values(touchedCells).filter(Boolean).length

  if (
    testId !== 'screen_touch' &&
    testId !== 'display_colors' &&
    testId !== 'speaker' &&
    testId !== 'vibration'
  ) {
    return null
  }

  const markCell = (idx: number) => {
    setTouchedCells((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }))
  }

  const playSpeakerChime = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) {
        setHelperMsg(
          lang === 'hi'
            ? 'इस ब्राउज़र में Web Audio API उपलब्ध नहीं है। कृपया सामान्य वीडियो/कॉल ऑडियो चलाकर जांचें।'
            : 'Web Audio API is unavailable in this browser. Please play a normal voice note or video to check.',
        )
        return
      }
      const ctx = new AudioCtx()
      const now = ctx.currentTime

      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, start)
        gain.gain.setValueAtTime(0.001, start)
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.04)
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(start)
        osc.stop(start + duration)
      }

      playTone(440, now, 0.25)
      playTone(587.33, now + 0.22, 0.28)
      playTone(880, now + 0.45, 0.32)

      window.setTimeout(() => {
        void ctx.close()
      }, 950)

      setHelperMsg(
        lang === 'hi'
          ? 'टेस्ट ध्वनि चलाई गई — सुनें कि स्पीकर साफ बज रहा है या आवाज़ फट रही है।'
          : 'Played a gentle 3-note chime — listen closely for clear volume without crackling.',
      )
    } catch {
      setHelperMsg(
        lang === 'hi'
          ? 'ऑडियो चलाने में दिक्कत हुई। कृपया फ़ोन की सामान्य आवाज़ जांचें।'
          : 'Could not play browser audio. Please test speaker with regular media playback.',
      )
    }
  }

  const triggerVibration = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const triggered = navigator.vibrate([120, 70, 120])
      setHelperMsg(
        triggered
          ? lang === 'hi'
            ? 'वाइब्रेशन पल्स भेजा गया। महसूस करें कि मोटर सही काम कर रही है या नहीं।'
            : 'Vibration pulse sent. Confirm whether you felt the vibration clearly on the phone.'
          : lang === 'hi'
            ? 'इस डिवाइस/ब्राउज़र सेटिंग ने वाइब्रेशन की अनुमति नहीं दी। कृपया साइलेंट/रिंग टॉगल से जांचें।'
            : 'Device/browser blocked browser vibration. Please check manually via ring/silent toggle.',
      )
    } else {
      setHelperMsg(
        lang === 'hi'
          ? 'डेस्कटॉप या iOS ब्राउज़र Web Vibration API सपोर्ट नहीं करते। फोन के रिंगर स्विच से मैन्युअल जांचें।'
          : 'This browser does not support navigator.vibrate (common on desktop & iOS). Test manually on the phone.',
      )
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold tracking-wider text-[var(--primary-ink)] uppercase">
          {lang === 'hi' ? 'इंटरैक्टिव ब्राउज़र सहायक जांच' : 'Interactive Guided Tool'}
        </span>
        <Badge tone="slate">
          {lang === 'hi' ? 'स्व-रिपोर्टेड • कोई सिस्टम एक्सेस नहीं' : 'Self-observed helper'}
        </Badge>
      </div>

      {testId === 'screen_touch' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              {lang === 'hi'
                ? 'नीचे दिए गए सभी 24 बॉक्स पर उंगली या माउस घुमाकर टच जांचें:'
                : 'Tap or drag across all 24 grid tiles below to spot dead touch zones:'}
            </span>
            <Badge tone={touchedCount === TOUCH_CELL_COUNT ? 'emerald' : 'blue'}>
              {touchedCount} / {TOUCH_CELL_COUNT}
            </Badge>
          </div>

          <div
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
            className="grid touch-none grid-cols-6 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 select-none"
          >
            {Array.from({ length: TOUCH_CELL_COUNT }, (_, idx) => {
              const hit = Boolean(touchedCells[idx])
              return (
                <button
                  key={idx}
                  type="button"
                  onPointerDown={() => {
                    setDragging(true)
                    markCell(idx)
                  }}
                  onPointerEnter={() => {
                    if (dragging) markCell(idx)
                  }}
                  onClick={() => markCell(idx)}
                  className={cn(
                    'flex h-10 cursor-pointer items-center justify-center rounded-lg border text-[11px] font-bold transition-colors',
                    hit
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-muted)] hover:border-[var(--border-hover)]',
                  )}
                  aria-label={`Touch zone ${idx + 1}`}
                >
                  {hit ? '✓' : idx + 1}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => setTouchedCells({})}
            >
              {lang === 'hi' ? 'ग्रिड रीसेट करें' : 'Reset Grid'}
            </Button>
            {onAppendNote && touchedCount > 0 && (
              <Button
                size="sm"
                variant="outline"
                icon={<Smartphone className="h-3.5 w-3.5" />}
                onClick={() =>
                  onAppendNote(
                    `Touch grid check: ${touchedCount}/${TOUCH_CELL_COUNT} zones responded`,
                  )
                }
              >
                {lang === 'hi' ? 'नोट में जोड़ें' : 'Add Result to Notes'}
              </Button>
            )}
          </div>
        </div>
      )}

      {testId === 'display_colors' && (
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            {lang === 'hi'
              ? 'फुलस्क्रीन रंग खोलें और टैप करके White, Black, Red, Green, Blue स्क्रीन पर कोई लाइन या धब्बा जांचें।'
              : 'Launch fullscreen solid colour plates and tap to cycle White, Black, Red, Green, Blue, and Gray to inspect for tint, burn-in, lines, or dead pixels.'}
          </p>
          <Button
            size="sm"
            variant="primary"
            icon={<Palette className="h-4 w-4" />}
            iconRight={<Maximize2 className="h-3.5 w-3.5" />}
            onClick={() => {
              setColorIdx(0)
              setColorOverlayOpen(true)
            }}
          >
            {lang === 'hi' ? 'फुलस्क्रीन रंग जांच शुरू करें' : 'Open Fullscreen Colour Inspector'}
          </Button>
        </div>
      )}

      {testId === 'speaker' && (
        <div className="space-y-2.5">
          <Button
            size="sm"
            variant="primary"
            icon={<Volume2 className="h-4 w-4" />}
            onClick={playSpeakerChime}
          >
            {lang === 'hi' ? 'टेस्ट टोन चलाएं' : 'Play Gentle Speaker Chime'}
          </Button>
          {helperMsg && <p className="text-xs text-[var(--text-secondary)]">{helperMsg}</p>}
        </div>
      )}

      {testId === 'vibration' && (
        <div className="space-y-2.5">
          <Button
            size="sm"
            variant="primary"
            icon={<Vibrate className="h-4 w-4" />}
            onClick={triggerVibration}
          >
            {lang === 'hi' ? 'वाइब्रेशन पल्स जांचें' : 'Trigger Vibration Pulse'}
          </Button>
          {helperMsg && <p className="text-xs text-[var(--text-secondary)]">{helperMsg}</p>}
        </div>
      )}

      {/* Fullscreen Colour Inspector Overlay */}
      {colorOverlayOpen && (
        <div
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-between p-6 select-none"
          style={{ backgroundColor: DISPLAY_SWATCHES[colorIdx].hex }}
          onClick={() => setColorIdx((i) => (i + 1) % DISPLAY_SWATCHES.length)}
          role="dialog"
          aria-modal="true"
        >
          <div className="flex w-full items-center justify-between">
            <span
              className={cn(
                'rounded-full px-3 py-1 text-xs font-bold backdrop-blur-xs',
                DISPLAY_SWATCHES[colorIdx].darkText
                  ? 'bg-black/10 text-[#111827]'
                  : 'bg-white/15 text-white',
              )}
            >
              {DISPLAY_SWATCHES[colorIdx].name} ({colorIdx + 1} / {DISPLAY_SWATCHES.length})
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setColorOverlayOpen(false)
              }}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"
              aria-label="Close colour test"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p
            className={cn(
              'rounded-xl px-4 py-2 text-center text-xs font-semibold',
              DISPLAY_SWATCHES[colorIdx].darkText
                ? 'bg-black/10 text-[#111827]'
                : 'bg-black/35 text-white',
            )}
          >
            {lang === 'hi'
              ? 'अगले रंग के लिए कहीं भी टैप करें · बंद करने के लिए X दबाएं'
              : 'Tap anywhere for next colour · Press X or ESC to close'}
          </p>
        </div>
      )}
    </div>
  )
}
