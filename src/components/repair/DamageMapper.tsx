import { MapPin, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState, type MouseEvent } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import { generateId } from '../../lib/format'
import type { DamageMarker, DamageSeverity, DeviceFace } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { TextField } from '../ui/Input'

interface DamageMapperProps {
  markers: DamageMarker[]
  readOnly?: boolean
  onChange?: (next: DamageMarker[]) => void
}

function detectZone(face: DeviceFace, xPct: number, yPct: number, lang: 'en' | 'hi'): string {
  if (xPct < 16) return lang === 'hi' ? 'बायाँ फ्रेम / बटन' : 'Left Frame / Side Key'
  if (xPct > 84) return lang === 'hi' ? 'दायाँ फ्रेम / पावर बटन' : 'Right Frame / Side Key'
  if (yPct > 88) return lang === 'hi' ? 'निचला किनारा / चार्जिंग पोर्ट' : 'Bottom Edge / Charging Port'
  if (yPct < 13) return lang === 'hi' ? 'ऊपरी किनारा / ईयरपीस' : 'Top Edge / Frame'

  if (face === 'front') {
    if (yPct < 30) return lang === 'hi' ? 'ऊपरी स्क्रीन व फ्रंट कैमरा' : 'Upper Screen / Selfie Area'
    if (yPct > 70) return lang === 'hi' ? 'निचली स्क्रीन (नेविगेशन)' : 'Lower Screen / Chin'
    return lang === 'hi' ? 'मध्य डिस्प्ले स्क्रीन' : 'Center Display Glass'
  }

  if (xPct < 55 && yPct < 42) {
    return lang === 'hi' ? 'रियर कैमरा मॉड्यूल' : 'Rear Camera Module / Lens'
  }
  if (yPct < 52) return lang === 'hi' ? 'ऊपरी बैक पैनल' : 'Upper Back Panel'
  return lang === 'hi' ? 'निचला बैक पैनल' : 'Lower Back Panel'
}

function severityColor(sev: DamageSeverity): string {
  if (sev === 'severe') return '#DC2626'
  if (sev === 'moderate') return '#EA580C'
  return '#059669'
}

function severityBadgeTone(sev: DamageSeverity): 'emerald' | 'amber' | 'orange' {
  if (sev === 'severe') return 'orange'
  if (sev === 'moderate') return 'amber'
  return 'emerald'
}

export function DamageMapper({ markers, readOnly = false, onChange }: DamageMapperProps) {
  const { lang, t } = useLanguage()
  const [pendingPoint, setPendingPoint] = useState<{
    face: DeviceFace
    xPct: number
    yPct: number
    zone: string
  } | null>(null)
  const [severity, setSeverity] = useState<DamageSeverity>('minor')
  const [note, setNote] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const handleSvgClick = (face: DeviceFace, e: MouseEvent<SVGSVGElement>) => {
    if (readOnly) return
    const rect = e.currentTarget.getBoundingClientRect()
    const xPct = Math.round(Math.min(96, Math.max(4, ((e.clientX - rect.left) / rect.width) * 100)))
    const yPct = Math.round(Math.min(96, Math.max(4, ((e.clientY - rect.top) / rect.height) * 100)))
    setPendingPoint({
      face,
      xPct,
      yPct,
      zone: detectZone(face, xPct, yPct, lang),
    })
    setSeverity('minor')
    setNote('')
  }

  const handleConfirmPin = () => {
    if (!pendingPoint || !onChange) return
    const created: DamageMarker = {
      id: generateId(),
      face: pendingPoint.face,
      xPct: pendingPoint.xPct,
      yPct: pendingPoint.yPct,
      zone: pendingPoint.zone,
      severity,
      note: note.trim() || pendingPoint.zone,
    }
    onChange([...markers, created])
    setPendingPoint(null)
    setNote('')
    setSelectedId(created.id)
  }

  const handleRemovePin = (id: string) => {
    if (!onChange) return
    onChange(markers.filter((m) => m.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const renderFaceSvg = (face: DeviceFace) => {
    const faceMarkers = markers
      .map((m, idx) => ({ ...m, num: idx + 1 }))
      .filter((m) => m.face === face)

    return (
      <div className="flex flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
        <div className="mb-2.5 flex w-full items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
          <span>
            {face === 'front'
              ? lang === 'hi'
                ? 'सामने (Front Screen)'
                : 'Front Screen View'
              : lang === 'hi'
                ? 'पीछे (Back & Camera)'
                : 'Back Panel & Camera View'}
          </span>
          <Badge tone="slate">{faceMarkers.length}</Badge>
        </div>

        <svg
          viewBox="0 0 180 320"
          onClick={(e) => handleSvgClick(face, e)}
          className={cn(
            'h-[250px] w-auto select-none sm:h-[280px]',
            !readOnly && 'cursor-crosshair',
          )}
          role={readOnly ? 'img' : 'button'}
          aria-label={
            face === 'front'
              ? 'Front smartphone damage map'
              : 'Back smartphone damage map'
          }
        >
          {/* Phone chassis */}
          <rect
            x="16"
            y="8"
            width="148"
            height="304"
            rx="26"
            fill="var(--surface)"
            stroke="var(--border-strong)"
            strokeWidth="2.2"
          />

          {/* Side hardware buttons */}
          <rect x="12" y="72" width="4" height="28" rx="2" fill="var(--text-muted)" />
          <rect x="12" y="108" width="4" height="28" rx="2" fill="var(--text-muted)" />
          <rect x="164" y="88" width="4" height="38" rx="2" fill="var(--text-muted)" />

          {face === 'front' ? (
            <>
              <rect
                x="24"
                y="18"
                width="132"
                height="284"
                rx="18"
                fill="var(--background)"
                stroke="var(--border)"
                strokeWidth="1.2"
              />
              {/* Front camera & speaker */}
              <rect x="72" y="24" width="36" height="5" rx="2.5" fill="var(--border-strong)" />
              <circle cx="90" cy="34" r="4" fill="var(--text-muted)" fillOpacity="0.45" />
              {/* Subtle touch zones */}
              <g stroke="var(--border)" strokeWidth="0.9" strokeDasharray="4 4">
                <line x1="24" y1="112" x2="156" y2="112" />
                <line x1="24" y1="212" x2="156" y2="212" />
              </g>
              <text
                x="90"
                y="165"
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fill="var(--text-muted)"
              >
                {readOnly ? 'DISPLAY' : lang === 'hi' ? 'निशान लगाने हेतु क्लिक करें' : 'CLICK TO MARK'}
              </text>
            </>
          ) : (
            <>
              {/* Rear Panel */}
              <rect
                x="22"
                y="15"
                width="136"
                height="290"
                rx="20"
                fill="var(--background)"
                stroke="var(--border)"
                strokeWidth="1.2"
              />
              {/* Camera Module */}
              <rect
                x="30"
                y="24"
                width="52"
                height="64"
                rx="12"
                fill="var(--surface)"
                stroke="var(--border-strong)"
                strokeWidth="1.5"
              />
              <circle cx="46" cy="42" r="9" fill="var(--text-primary)" fillOpacity="0.82" />
              <circle cx="46" cy="42" r="4" fill="var(--primary)" fillOpacity="0.6" />
              <circle cx="67" cy="42" r="6" fill="var(--text-muted)" fillOpacity="0.45" />
              <circle cx="46" cy="68" r="9" fill="var(--text-primary)" fillOpacity="0.82" />
              <circle cx="46" cy="68" r="4" fill="var(--primary)" fillOpacity="0.6" />
              <circle cx="67" cy="68" r="4" fill="#FBBF24" fillOpacity="0.65" />
              <text
                x="90"
                y="175"
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fill="var(--text-muted)"
              >
                {readOnly ? 'BACK PANEL' : lang === 'hi' ? 'निशान लगाने हेतु क्लिक करें' : 'CLICK TO MARK'}
              </text>
            </>
          )}

          {/* Charging port bottom indicator */}
          <rect x="76" y="307" width="28" height="4" rx="2" fill="var(--text-muted)" />

          {/* Existing markers */}
          {faceMarkers.map((marker) => {
            const cx = (marker.xPct / 100) * 180
            const cy = (marker.yPct / 100) * 320
            const color = severityColor(marker.severity)
            const selected = selectedId === marker.id
            return (
              <g
                key={marker.id}
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedId(marker.id)
                }}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={selected ? 14 : 11}
                  fill={color}
                  fillOpacity="0.22"
                  stroke={color}
                  strokeWidth={selected ? 2.2 : 1.5}
                />
                <circle cx={cx} cy={cy} r="7.5" fill={color} />
                <text
                  x={cx}
                  y={cy + 3}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  {marker.num}
                </text>
              </g>
            )
          })}

          {/* Draft pending pin */}
          {pendingPoint && pendingPoint.face === face && (
            <g>
              <circle
                cx={(pendingPoint.xPct / 100) * 180}
                cy={(pendingPoint.yPct / 100) * 320}
                r="12"
                fill="#059669"
                fillOpacity="0.25"
                stroke="#059669"
                strokeWidth="2"
                strokeDasharray="3 2"
              />
              <circle
                cx={(pendingPoint.xPct / 100) * 180}
                cy={(pendingPoint.yPct / 100) * 320}
                r="5"
                fill="#059669"
              />
            </g>
          )}
        </svg>
      </div>
    )
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--primary-ink)]" />
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
              {lang === 'hi' ? 'विज़ुअल डैमेज मैप (Interactive Mapper)' : 'Interactive Physical Damage Mapper'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {readOnly
                ? lang === 'hi'
                  ? 'पहले से दर्ज खरोंच और नुकसान के पिन।'
                  : 'Pinpointed pre-existing scratches, cracks, and marks recorded on the device.'
                : lang === 'hi'
                  ? 'खरोंच, दरार या डेंट की सटीक जगह पिन करने के लिए सामने या पीछे के फोन चित्र पर क्लिक करें।'
                  : 'Tap anywhere on the front screen or back panel diagram to pin exact crack, dent, or scratch spots.'}
            </p>
          </div>
        </div>
        {!readOnly && markers.length > 0 && onChange && (
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => {
              onChange([])
              setSelectedId(null)
              setPendingPoint(null)
            }}
          >
            {lang === 'hi' ? 'सभी पिन हटाएं' : 'Clear Pins'}
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {renderFaceSvg('front')}
        {renderFaceSvg('back')}
      </div>

      {/* Pending Marker Form */}
      {!readOnly && pendingPoint && (
        <div className="space-y-3 rounded-2xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[var(--text-primary)]">
              {lang === 'hi' ? 'नया निशान:' : 'New pin at:'} {pendingPoint.zone} (
              {pendingPoint.face === 'front' ? 'Front' : 'Back'})
            </p>
            <div className="flex gap-1.5">
              {(['minor', 'moderate', 'severe'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverity(sev)}
                  className={cn(
                    'cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                    severity === sev
                      ? 'bg-[#111827] text-white'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]',
                  )}
                >
                  {t.common[sev]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <TextField
                label={lang === 'hi' ? 'हिस्सा' : 'Zone'}
                value={pendingPoint.zone}
                onChange={(e) => setPendingPoint((p) => (p ? { ...p, zone: e.target.value } : p))}
              />
            </div>
            <div className="sm:col-span-5">
              <TextField
                label={lang === 'hi' ? 'नुकसान का विवरण' : 'Damage note'}
                placeholder={lang === 'hi' ? 'जैसे: कोने पर हल्की खरोंच' : 'e.g. Hairline crack near bezel'}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="flex gap-2 sm:col-span-3">
              <Button size="md" variant="primary" icon={<Plus className="h-4 w-4" />} onClick={handleConfirmPin}>
                {lang === 'hi' ? 'जोड़ें' : 'Add Pin'}
              </Button>
              <Button size="md" variant="ghost" onClick={() => setPendingPoint(null)}>
                {t.common.cancel}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Marked Points List */}
      {markers.length > 0 && (
        <ul className="space-y-2">
          {markers.map((m, idx) => (
            <li
              key={m.id}
              onClick={() => setSelectedId(m.id)}
              className={cn(
                'flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs transition',
                selectedId === m.id
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                  : 'border-[var(--border)] bg-[var(--surface-secondary)]',
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: severityColor(m.severity) }}
                >
                  {idx + 1}
                </span>
                <span className="font-bold text-[var(--text-primary)]">{m.zone}</span>
                <Badge tone={severityBadgeTone(m.severity)}>{t.common[m.severity]}</Badge>
                <span className="text-[var(--text-secondary)]">— {m.note}</span>
              </div>
              {!readOnly && onChange && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemovePin(m.id)
                  }}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                  aria-label="Remove pin"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
