import { Eraser, PenTool } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'

interface SignaturePadProps {
  label: string
  strokeColor?: string
  value: string
  onChange: (dataUrl: string) => void
  onClear?: () => void
}

export function SignaturePad({
  label,
  strokeColor = '#17233C',
  value,
  onChange,
  onClear,
}: SignaturePadProps) {
  const { t } = useLanguage()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const hasDrawnRef = useRef(Boolean(value))
  const lastEmittedRef = useRef(value)
  const isEmpty = !value

  useEffect(() => {
    // Avoid redrawing our own freshly emitted strokes to prevent flicker
    if (value && value === lastEmittedRef.current && hasDrawnRef.current) {
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    if (value) {
      const img = new Image()
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        hasDrawnRef.current = true
        lastEmittedRef.current = value
      }
      img.src = value
    } else {
      hasDrawnRef.current = false
      lastEmittedRef.current = ''
    }
  }, [value])

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.setPointerCapture(e.pointerId)
    drawingRef.current = true
    const pt = getPoint(e)
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(pt.x, pt.y)
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1)
    ctx.stroke()
    hasDrawnRef.current = true
  }

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const pt = getPoint(e)
    ctx.lineTo(pt.x, pt.y)
    ctx.stroke()
  }

  const endDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    drawingRef.current = false
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      canvas.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore if pointer already released
    }
    if (hasDrawnRef.current) {
      const dataUrl = canvas.toDataURL('image/png')
      lastEmittedRef.current = dataUrl
      onChange(dataUrl)
    }
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    hasDrawnRef.current = false
    lastEmittedRef.current = ''
    onChange('')
    onClear?.()
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <PenTool className="h-3.5 w-3.5 text-[var(--primary)]" />
          {label}
        </span>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
        >
          <Eraser className="h-3.5 w-3.5" />
          {t.sign.clearSig}
        </button>
      </div>

      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border-2 border-dashed bg-white transition',
          isEmpty ? 'border-[var(--border-strong)]' : 'border-[var(--primary)]/50',
        )}
      >
        <canvas
          ref={canvasRef}
          width={640}
          height={210}
          onPointerDown={startDraw}
          onPointerMove={moveDraw}
          onPointerUp={endDraw}
          onPointerCancel={endDraw}
          className="signature-canvas block h-44 w-full cursor-crosshair touch-none bg-white"
          aria-label={label}
        />
        {isEmpty && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {t.sign.drawHint}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 bottom-6 left-6 border-b border-slate-200"
        />
      </div>
    </div>
  )
}
