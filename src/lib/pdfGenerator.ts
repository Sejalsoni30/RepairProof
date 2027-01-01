import { jsPDF } from 'jspdf'
import { HARDWARE_TESTS } from '../constants/hardwareTests'
import type { CheckStatus, ComparisonStatus, DamageAttachment, RepairRecord } from '../types/repair'
import { buildComparisonSummary } from './comparison'
import { formatDateTimeAscii, maskImei } from './format'
import { blobToDataUrl, isVideoMimeType, loadImage } from './imageUtils'
import { buildShopPortalUrl, generateQrDataUrl } from './qr'

const NAVY = [17, 24, 39] as const
const ELECTRIC = [5, 150, 105] as const
const CYAN = [52, 211, 153] as const
const SLATE_900 = [17, 24, 39] as const
const SLATE_600 = [75, 85, 99] as const
const SLATE_400 = [156, 163, 175] as const
const BORDER = [229, 231, 235] as const
const SURFACE = [248, 250, 252] as const
const WHITE = [255, 255, 255] as const

const GREEN_TEXT = [5, 150, 105] as const
const GREEN_BG = [236, 253, 245] as const
const AMBER_TEXT = [180, 83, 9] as const
const AMBER_BG = [255, 251, 235] as const
const ORANGE_TEXT = [194, 65, 12] as const
const ORANGE_BG = [255, 247, 237] as const
const BLUE_TEXT = [4, 120, 87] as const
const BLUE_BG = [209, 250, 229] as const
const GRAY_BG = [241, 245, 249] as const

const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 14
const CONTENT_W = PAGE_W - MARGIN * 2

function hasNonLatin1(text: string): boolean {
  // jsPDF core Helvetica covers ASCII safely (code <= 127).
  // Anything else (like Devanagari) is rendered via canvas PNG to avoid garbled glyphs.
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 127) return true
  }
  return false
}

function sanitizeAsciiCost(value: string): string {
  if (!value) return 'Not specified'
  const num = Number.parseFloat(value)
  if (Number.isNaN(num)) return value
  return `INR ${num.toLocaleString('en-IN', { maximumFractionDigits: num % 1 === 0 ? 0 : 2 })}`
}

function statusLabel(status: CheckStatus): string {
  switch (status) {
    case 'working':
      return 'Working normally'
    case 'problem':
      return 'Problem found'
    case 'unable':
      return 'Unable to check'
    case 'skipped':
      return 'Skipped'
    default:
      return 'Not recorded'
  }
}

function statusColors(status: CheckStatus): { fg: readonly [number, number, number]; bg: readonly [number, number, number] } {
  switch (status) {
    case 'working':
      return { fg: GREEN_TEXT, bg: GREEN_BG }
    case 'problem':
      return { fg: AMBER_TEXT, bg: AMBER_BG }
    case 'unable':
    case 'skipped':
    default:
      return { fg: SLATE_600, bg: GRAY_BG }
  }
}

function comparisonLabel(result: ComparisonStatus): string {
  switch (result) {
    case 'no_change':
      return 'No change'
    case 'issue_resolved':
      return 'Issue resolved'
    case 'new_issue_detected':
      return 'New issue detected'
    case 'unable_to_test':
    default:
      return 'Unable to test'
  }
}

function comparisonColors(result: ComparisonStatus): { fg: readonly [number, number, number]; bg: readonly [number, number, number] } {
  switch (result) {
    case 'no_change':
      return { fg: GREEN_TEXT, bg: GREEN_BG }
    case 'issue_resolved':
      return { fg: BLUE_TEXT, bg: BLUE_BG }
    case 'new_issue_detected':
      return { fg: ORANGE_TEXT, bg: ORANGE_BG }
    case 'unable_to_test':
    default:
      return { fg: SLATE_600, bg: GRAY_BG }
  }
}

/**
 * Renders text that includes non-ASCII characters (e.g., Devanagari Hindi)
 * onto an offscreen high-DPI canvas and returns a crisp PNG data URL + physical size in mm.
 */
function renderUnicodeTextImage(
  text: string,
  maxWidthMm: number,
  fontSizePt = 8.5,
  color = '#111827',
  bold = false,
): { dataUrl: string; widthMm: number; heightMm: number } {
  const pxPerMm = 11 // ~280 DPI
  const fontPx = fontSizePt * 0.352778 * pxPerMm * 1.15
  const canvasWidth = Math.max(40, Math.round(maxWidthMm * pxPerMm))
  const lineHeightPx = Math.round(fontPx * 1.48)

  const measureCanvas = document.createElement('canvas')
  const mctx = measureCanvas.getContext('2d')!
  const fontSpec = `${bold ? '600' : '400'} ${fontPx.toFixed(1)}px "Inter", "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`
  mctx.font = fontSpec

  const rawParagraphs = text.split('\n')
  const lines: string[] = []
  for (const para of rawParagraphs) {
    const words = para.split(/\s+/).filter(Boolean)
    if (words.length === 0) {
      lines.push('')
      continue
    }
    let current = words[0]
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`
      if (mctx.measureText(candidate).width <= canvasWidth - 4) {
        current = candidate
      } else {
        lines.push(current)
        current = words[i]
      }
    }
    lines.push(current)
  }

  const canvasHeight = Math.max(lineHeightPx + 4, lines.length * lineHeightPx + 6)
  const canvas = document.createElement('canvas')
  canvas.width = canvasWidth
  canvas.height = canvasHeight
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = color
  ctx.font = fontSpec
  ctx.textBaseline = 'top'
  lines.forEach((line, idx) => {
    ctx.fillText(line, 0, idx * lineHeightPx + 2)
  })

  return {
    dataUrl: canvas.toDataURL('image/png'),
    widthMm: canvasWidth / pxPerMm,
    heightMm: canvasHeight / pxPerMm,
  }
}

export interface GeneratedPdfResult {
  doc: jsPDF
  blob: Blob
  fileName: string
}

export async function generateRepairPdf(
  record: RepairRecord,
  attachments: DamageAttachment[] = [],
): Promise<GeneratedPdfResult> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  })

  let y = 0

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > PAGE_H - 18) {
      doc.addPage()
      y = 14
    }
  }

  const drawSmartText = (
    text: string,
    x: number,
    topY: number,
    maxW: number,
    opts?: { size?: number; color?: readonly [number, number, number]; bold?: boolean; lineH?: number },
  ): number => {
    const size = opts?.size ?? 8.5
    const color = opts?.color ?? SLATE_900
    const bold = opts?.bold ?? false
    const lineH = opts?.lineH ?? size * 0.45
    const clean = text.trim() || '-'

    if (hasNonLatin1(clean)) {
      const hex = `#${color.map((c) => c.toString(16).padStart(2, '0')).join('')}`
      const rendered = renderUnicodeTextImage(clean, maxW, size, hex, bold)
      doc.addImage(rendered.dataUrl, 'PNG', x, topY - size * 0.25, rendered.widthMm, rendered.heightMm)
      return rendered.heightMm
    }

    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(color[0], color[1], color[2])
    const wrapped = doc.splitTextToSize(clean, maxW) as string[]
    doc.text(wrapped, x, topY)
    return wrapped.length * lineH
  }

  const measureSmartTextHeight = (text: string, maxW: number, size = 8.5, lineH?: number): number => {
    const clean = text.trim() || '-'
    if (hasNonLatin1(clean)) {
      const rendered = renderUnicodeTextImage(clean, maxW, size, '#111827', false)
      return rendered.heightMm
    }
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(size)
    const wrapped = doc.splitTextToSize(clean, maxW) as string[]
    return wrapped.length * (lineH ?? size * 0.45)
  }

  const drawSectionHeader = (num: string, title: string, subtitle?: string) => {
    ensureSpace(14)
    y += 3
    doc.setFillColor(SURFACE[0], SURFACE[1], SURFACE[2])
    doc.roundedRect(MARGIN, y, CONTENT_W, 8.5, 1.5, 1.5, 'F')
    doc.setFillColor(ELECTRIC[0], ELECTRIC[1], ELECTRIC[2])
    doc.rect(MARGIN, y + 1.5, 1.3, 5.5, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2])
    doc.text(`${num}. ${title}`, MARGIN + 4, y + 5.7)

    if (subtitle) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.2)
      doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
      doc.text(subtitle, MARGIN + CONTENT_W - 3, y + 5.6, { align: 'right' })
    }
    y += 11.5
  }

  // ===== 1. HEADER BANNER =====
  doc.setFillColor(NAVY[0], NAVY[1], NAVY[2])
  doc.rect(0, 0, PAGE_W, 38, 'F')
  doc.setFillColor(ELECTRIC[0], ELECTRIC[1], ELECTRIC[2])
  doc.rect(0, 38, PAGE_W, 1.4, 'F')

  // Minimal vector shield icon
  doc.setDrawColor(CYAN[0], CYAN[1], CYAN[2])
  doc.setLineWidth(0.7)
  doc.roundedRect(MARGIN, 10, 14, 17, 3, 3, 'S')
  doc.setDrawColor(WHITE[0], WHITE[1], WHITE[2])
  doc.setLineWidth(0.55)
  doc.roundedRect(MARGIN + 3.5, 13, 7, 11, 1.1, 1.1, 'S')
  doc.setDrawColor(CYAN[0], CYAN[1], CYAN[2])
  doc.line(MARGIN + 5.2, 18.8, MARGIN + 6.7, 20.3)
  doc.line(MARGIN + 6.7, 20.3, MARGIN + 9.0, 17.3)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(WHITE[0], WHITE[1], WHITE[2])
  doc.text('RepairProof', MARGIN + 18, 17.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(203, 213, 225)
  doc.text('Digital Phone Repair Transparency Report  |  Your Phone. Your Proof. Your Peace of Mind.', MARGIN + 18, 23.2)

  doc.setFontSize(7.5)
  doc.setTextColor(CYAN[0], CYAN[1], CYAN[2])
  doc.text('Neutral Condition Record (User-Reported Prototype Report)', MARGIN + 18, 28.5)

  // Right-side Record ID badge
  const statusText =
    record.status === 'completed'
      ? 'COMPLETED'
      : record.status === 'before_signed'
        ? 'BEFORE SIGNED'
        : 'DRAFT'

  doc.setFillColor(31, 41, 55)
  doc.roundedRect(PAGE_W - MARGIN - 54, 10, 54, 19, 2, 2, 'F')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  doc.setTextColor(156, 163, 175)
  doc.text('RECORD ID', PAGE_W - MARGIN - 50, 15.2)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.setTextColor(WHITE[0], WHITE[1], WHITE[2])
  doc.text(record.recordCode, PAGE_W - MARGIN - 50, 20.8)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.8)
  doc.setTextColor(CYAN[0], CYAN[1], CYAN[2])
  doc.text(record.isDemo ? `${statusText}  •  DEMO RECORD` : statusText, PAGE_W - MARGIN - 50, 26)

  y = 46

  if (record.isDemo) {
    doc.setFillColor(BLUE_BG[0], BLUE_BG[1], BLUE_BG[2])
    doc.setDrawColor(167, 243, 208)
    doc.roundedRect(MARGIN, y, CONTENT_W, 8, 1.5, 1.5, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.6)
    doc.setTextColor(BLUE_TEXT[0], BLUE_TEXT[1], BLUE_TEXT[2])
    doc.text(
      'DEMO SAMPLE RECORD: Generated for demonstration purposes only. Not an actual repair transaction.',
      MARGIN + 3.5,
      y + 5.2,
    )
    y += 11
  }

  // Quick Timestamps Strip
  doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
  doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
  doc.roundedRect(MARGIN, y, CONTENT_W, 11, 1.5, 1.5, 'FD')
  const metaCols = [
    { label: 'Created', value: formatDateTimeAscii(record.createdAt) },
    { label: 'Before Signed', value: formatDateTimeAscii(record.beforeSignedAt) },
    { label: 'Completed', value: formatDateTimeAscii(record.completedAt) },
    { label: 'Last Updated', value: formatDateTimeAscii(record.updatedAt) },
  ]
  const colW = CONTENT_W / 4
  metaCols.forEach((col, i) => {
    const cx = MARGIN + i * colW + 3.5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.5)
    doc.setTextColor(SLATE_400[0], SLATE_400[1], SLATE_400[2])
    doc.text(col.label.toUpperCase(), cx, y + 4.3)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(SLATE_900[0], SLATE_900[1], SLATE_900[2])
    doc.text(col.value, cx, y + 8.5)
  })
  y += 14

  // ===== 2. DEVICE INFORMATION =====
  drawSectionHeader('1', 'Device Information', 'Owner-provided details')
  const devicePairs = [
    ['Brand', record.device.brand || '-'],
    ['Model', record.device.model || '-'],
    ['Android Version', record.device.androidVersion || '-'],
    ['Phone Owner', record.device.ownerName || '-'],
    [
      'IMEI (Optional)',
      record.device.imeiEnabled && record.device.imei
        ? `${maskImei(record.device.imei)} (masked)`
        : 'Not collected (disabled by default)',
    ],
    ['Record Status', statusText],
  ]

  const boxW = CONTENT_W / 2 - 2
  for (let i = 0; i < devicePairs.length; i += 2) {
    ensureSpace(12)
    const rowY = y
    for (let j = 0; j < 2; j++) {
      const pair = devicePairs[i + j]
      if (!pair) continue
      const bx = MARGIN + j * (boxW + 4)
      doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
      doc.roundedRect(bx, rowY, boxW, 10.5, 1.2, 1.2, 'FD')
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.8)
      doc.setTextColor(SLATE_400[0], SLATE_400[1], SLATE_400[2])
      doc.text(pair[0].toUpperCase(), bx + 3, rowY + 3.9)
      drawSmartText(pair[1], bx + 3, rowY + 8, boxW - 6, { size: 8.5, bold: true })
    }
    y += 12.2
  }

  // ===== 3. BEFORE-REPAIR CONDITION =====
  drawSectionHeader('2', 'Before-Repair Hardware Condition', 'User-reported manual checks')
  const drawTableHeader = (headers: Array<{ text: string; width: number }>) => {
    ensureSpace(8)
    doc.setFillColor(NAVY[0], NAVY[1], NAVY[2])
    doc.rect(MARGIN, y, CONTENT_W, 7, 'F')
    let tx = MARGIN + 2.5
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(WHITE[0], WHITE[1], WHITE[2])
    for (const h of headers) {
      doc.text(h.text, tx, y + 4.7)
      tx += h.width
    }
    y += 7
  }

  const beforeCols = [
    { text: '#', width: 8 },
    { text: 'Check Item', width: 42 },
    { text: 'Before Status', width: 32 },
    { text: 'Value', width: 22 },
    { text: 'Notes / Skip Reason', width: CONTENT_W - 104 },
  ]
  drawTableHeader(beforeCols)

  HARDWARE_TESTS.forEach((test, idx) => {
    const entry = record.beforeHardware[test.id]
    const noteText =
      entry.status === 'skipped'
        ? `Skipped: ${entry.skipReason || entry.notes || 'No reason specified'}`
        : entry.notes || '-'
    const noteH = measureSmartTextHeight(noteText, beforeCols[4].width - 4, 7.6, 3.6)
    const rowH = Math.max(8, noteH + 4.2)
    ensureSpace(rowH)

    doc.setFillColor(idx % 2 === 0 ? 255 : 249, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 253)
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
    doc.rect(MARGIN, y, CONTENT_W, rowH, 'FD')

    let cx = MARGIN + 2.5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.6)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text(String(idx + 1), cx, y + 5)
    cx += beforeCols[0].width

    doc.setFont('helvetica', 'bold')
    doc.setTextColor(SLATE_900[0], SLATE_900[1], SLATE_900[2])
    doc.text(test.en.label, cx, y + 5)
    cx += beforeCols[1].width

    const pill = statusColors(entry.status)
    doc.setFillColor(pill.bg[0], pill.bg[1], pill.bg[2])
    doc.roundedRect(cx - 0.5, y + 1.6, 28, 4.9, 1, 1, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.7)
    doc.setTextColor(pill.fg[0], pill.fg[1], pill.fg[2])
    doc.text(statusLabel(entry.status), cx + 1.2, y + 4.9)
    cx += beforeCols[2].width

    drawSmartText(entry.measuredValue || '-', cx, y + 5, beforeCols[3].width - 3, {
      size: 7.4,
      color: SLATE_600,
    })
    cx += beforeCols[3].width

    drawSmartText(noteText, cx, y + 5, beforeCols[4].width - 4, {
      size: 7.4,
      color: SLATE_600,
      lineH: 3.6,
    })

    y += rowH
  })

  // ===== 4. EXISTING PHYSICAL DAMAGE =====
  drawSectionHeader('3', 'Existing Physical Damage', 'Documented before repair')
  const damageItems = [
    { label: 'Screen cracks', data: record.damage.screenCracks },
    { label: 'Body scratches', data: record.damage.bodyScratches },
    { label: 'Camera damage', data: record.damage.cameraDamage },
    { label: 'Back panel damage', data: record.damage.backPanelDamage },
    { label: 'Other existing defects', data: { ...record.damage.otherDefects, severity: undefined } },
  ]
  for (const item of damageItems) {
    const desc = item.data.present
      ? `${item.data.severity ? `[${item.data.severity.toUpperCase()}] ` : ''}${item.data.notes || 'Reported present'}`
      : 'None reported'
    const textH = measureSmartTextHeight(desc, CONTENT_W - 64, 7.8, 3.8)
    const rowH = Math.max(7.6, textH + 3.8)
    ensureSpace(rowH)

    doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
    doc.rect(MARGIN, y, CONTENT_W, rowH, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.8)
    doc.setTextColor(SLATE_900[0], SLATE_900[1], SLATE_900[2])
    doc.text(item.label, MARGIN + 3, y + 5)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.1)
    if (item.data.present) {
      doc.setTextColor(AMBER_TEXT[0], AMBER_TEXT[1], AMBER_TEXT[2])
      doc.text('PRESENT', MARGIN + 43, y + 5)
    } else {
      doc.setTextColor(GREEN_TEXT[0], GREEN_TEXT[1], GREEN_TEXT[2])
      doc.text('NO', MARGIN + 43, y + 5)
    }

    drawSmartText(desc, MARGIN + 60, y + 5, CONTENT_W - 64, {
      size: 7.6,
      color: SLATE_600,
      lineH: 3.8,
    })
    y += rowH
  }
  if (record.damage.additionalNotes.trim()) {
    const h = measureSmartTextHeight(record.damage.additionalNotes, CONTENT_W - 8, 7.8, 3.8) + 6
    ensureSpace(h)
    doc.setFillColor(SURFACE[0], SURFACE[1], SURFACE[2])
    doc.roundedRect(MARGIN, y + 1.5, CONTENT_W, h, 1.2, 1.2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text('ADDITIONAL DAMAGE NOTES', MARGIN + 3, y + 5)
    drawSmartText(record.damage.additionalNotes, MARGIN + 3, y + 9, CONTENT_W - 8, { size: 7.8 })
    y += h + 3
  }

  const mapMarkers = record.damage.bodyMapMarkers ?? []
  if (mapMarkers.length > 0) {
    ensureSpace(14)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text(`PHYSICAL DAMAGE MAP PINS (${mapMarkers.length})`, MARGIN, y + 5)
    y += 7
    mapMarkers.forEach((m, idx) => {
      const text = `#${idx + 1} [${m.face.toUpperCase()} • ${m.severity.toUpperCase()}] ${m.zone}: ${m.note}`
      const h = Math.max(6.8, measureSmartTextHeight(text, CONTENT_W - 8, 7.4, 3.5) + 3)
      ensureSpace(h)
      doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
      doc.rect(MARGIN, y, CONTENT_W, h, 'FD')
      drawSmartText(text, MARGIN + 3, y + 4.4, CONTENT_W - 6, { size: 7.4 })
      y += h
    })
    y += 3
  }

  const imageAttachments = attachments.filter((a) => !isVideoMimeType(a.mimeType))
  const videoAttachments = attachments.filter((a) => isVideoMimeType(a.mimeType))

  // Embed damage photos (up to 6 thumbnails neatly in 3-column grid)
  if (imageAttachments.length > 0) {
    ensureSpace(44)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.6)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text(`ATTACHED EVIDENCE PHOTOS (${imageAttachments.length})`, MARGIN, y + 5)
    y += 7

    const thumbW = (CONTENT_W - 8) / 3
    const thumbH = 34
    for (let i = 0; i < imageAttachments.length; i += 3) {
      ensureSpace(thumbH + 8)
      for (let j = 0; j < 3; j++) {
        const att = imageAttachments[i + j]
        if (!att) continue
        const tx = MARGIN + j * (thumbW + 4)
        try {
          const dataUrl = await blobToDataUrl(att.blob)
          const img = await loadImage(dataUrl)
          const ratio = Math.min((thumbW - 2) / img.width, (thumbH - 2) / img.height)
          const dw = img.width * ratio
          const dh = img.height * ratio
          doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
          doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
          doc.roundedRect(tx, y, thumbW, thumbH, 1.5, 1.5, 'FD')
          doc.addImage(
            dataUrl,
            att.mimeType === 'image/png' ? 'PNG' : 'JPEG',
            tx + (thumbW - dw) / 2,
            y + (thumbH - dh) / 2,
            dw,
            dh,
          )
          doc.setFont('helvetica', 'normal')
          doc.setFontSize(6.5)
          doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
          const shortName = att.fileName.length > 26 ? `${att.fileName.slice(0, 23)}...` : att.fileName
          doc.text(shortName, tx + 1, y + thumbH + 3.6)
        } catch {
          doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
          doc.roundedRect(tx, y, thumbW, thumbH, 1.5, 1.5, 'S')
          doc.setFontSize(7)
          doc.setTextColor(SLATE_400[0], SLATE_400[1], SLATE_400[2])
          doc.text('Photo preview unavailable', tx + 4, y + thumbH / 2)
        }
      }
      y += thumbH + 7
    }
  }

  if (videoAttachments.length > 0) {
    ensureSpace(14)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text(`ATTACHED EVIDENCE VIDEOS (${videoAttachments.length} recorded locally / in portal)`, MARGIN, y + 5)
    y += 7
    for (const vid of videoAttachments) {
      const text = `[${vid.phase.toUpperCase()} • ${vid.category}] ${vid.fileName}${vid.description ? ` — ${vid.description}` : ''}`
      const h = Math.max(6.8, measureSmartTextHeight(text, CONTENT_W - 8, 7.3, 3.4) + 3)
      ensureSpace(h)
      doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
      doc.rect(MARGIN, y, CONTENT_W, h, 'FD')
      drawSmartText(text, MARGIN + 3, y + 4.4, CONTENT_W - 6, { size: 7.3 })
      y += h
    }
    y += 3
  }

  // ===== 5. SOFTWARE SNAPSHOT =====
  drawSectionHeader('4', 'Software Configuration Snapshot', 'Self-declared (browser cannot read settings)')
  const softwareRows = [
    ['Android Version', record.software.androidVersion || record.device.androidVersion || '-'],
    ['Storage Available', record.software.storageAvailable || 'Not reported'],
    ['Accessibility Services', record.software.accessibilityServices || 'Not reported'],
    ['Device Administrators', record.software.deviceAdministrators || 'Not reported'],
    ['Notification Access', record.software.notificationAccess || 'Not reported'],
    ['Installed Apps (User-declared)', record.software.installedAppsNote || 'Not reported'],
  ]
  for (const [label, value] of softwareRows) {
    const h = Math.max(7.2, measureSmartTextHeight(value, CONTENT_W - 56, 7.6, 3.6) + 3.4)
    ensureSpace(h)
    doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
    doc.rect(MARGIN, y, CONTENT_W, h, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text(label, MARGIN + 3, y + 4.7)
    drawSmartText(value, MARGIN + 54, y + 4.7, CONTENT_W - 58, { size: 7.6 })
    y += h
  }

  // ===== 6. REPAIR ESTIMATE & DETAILS =====
  drawSectionHeader('5', 'Repair Estimate & Shop Details')
  const approvalStatus = record.repair.estimateApproval?.status ?? 'pending'
  const approvalSummary = record.repair.estimateApproval?.respondedAt
    ? `${approvalStatus.toUpperCase()} (${formatDateTimeAscii(record.repair.estimateApproval.respondedAt)})${record.repair.estimateApproval.customerNote ? ` — ${record.repair.estimateApproval.customerNote}` : ''}`
    : approvalStatus.toUpperCase()
  const repairRows = [
    ['Shop Name', record.repair.shopName || '-'],
    ['Technician Name', record.repair.technicianName || '-'],
    ['Reported Issue', record.repair.reportedIssue || '-'],
    ['Proposed Repair', record.repair.proposedRepair || '-'],
    ['Estimated Cost', sanitizeAsciiCost(record.repair.estimatedCost)],
    ['Customer Estimate Approval', approvalSummary],
    ['Customer-Approved Work', record.repair.customerApprovedWork || '-'],
    ['Additional Notes', record.repair.additionalNotes || '-'],
  ]
  for (const [label, value] of repairRows) {
    const h = Math.max(7.5, measureSmartTextHeight(value, CONTENT_W - 56, 7.8, 3.8) + 3.6)
    ensureSpace(h)
    doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
    doc.rect(MARGIN, y, CONTENT_W, h, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text(label, MARGIN + 3, y + 4.9)
    drawSmartText(value, MARGIN + 54, y + 4.9, CONTENT_W - 58, { size: 7.8 })
    y += h
  }

  const estimateItems = record.repair.estimateItems ?? []
  if (estimateItems.length > 0) {
    ensureSpace(14)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text(`ITEMIZED QUOTE BREAKDOWN (${estimateItems.length} items)`, MARGIN, y + 5)
    y += 7
    for (const item of estimateItems) {
      const lineText = `${item.description} [${item.category}] — Qty ${item.qty} x INR ${item.unitCost} = INR ${item.qty * item.unitCost}`
      const h = Math.max(6.8, measureSmartTextHeight(lineText, CONTENT_W - 8, 7.3, 3.4) + 3)
      ensureSpace(h)
      doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
      doc.rect(MARGIN, y, CONTENT_W, h, 'FD')
      drawSmartText(lineText, MARGIN + 3, y + 4.4, CONTENT_W - 6, { size: 7.3 })
      y += h
    }
    y += 3
  }

  const parts = record.replacementParts ?? []
  if (parts.length > 0) {
    ensureSpace(14)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text(`REPLACEMENT PARTS DOCUMENTED (${parts.length})`, MARGIN, y + 5)
    y += 7
    for (const p of parts) {
      const partText = `${p.partName} [${p.origin}]${p.serialOrBatch ? ` · SN/Batch: ${p.serialOrBatch}` : ''}${p.cost ? ` · Cost: INR ${p.cost}` : ''}${p.warrantyMonths > 0 ? ` · ${p.warrantyMonths} mo part warranty` : ''}${p.notes ? ` — ${p.notes}` : ''}`
      const h = Math.max(6.8, measureSmartTextHeight(partText, CONTENT_W - 8, 7.3, 3.4) + 3)
      ensureSpace(h)
      doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
      doc.rect(MARGIN, y, CONTENT_W, h, 'FD')
      drawSmartText(partText, MARGIN + 3, y + 4.4, CONTENT_W - 6, { size: 7.3 })
      y += h
    }
    y += 3
  }

  if (record.warranty?.enabled) {
    const wLine = `Duration: ${record.warranty.durationDays} days · Provider: ${record.warranty.providerName}${record.warranty.expiresAt ? ` · Valid until ${formatDateTimeAscii(record.warranty.expiresAt)}` : ''}${record.warranty.coveredScope ? ` · Covered: ${record.warranty.coveredScope}` : ''}${record.warranty.exclusions ? ` · Exclusions: ${record.warranty.exclusions}` : ''}`
    const h = Math.max(11, measureSmartTextHeight(wLine, CONTENT_W - 8, 7.4, 3.5) + 7)
    ensureSpace(h)
    doc.setFillColor(GREEN_BG[0], GREEN_BG[1], GREEN_BG[2])
    doc.setDrawColor(167, 243, 208)
    doc.roundedRect(MARGIN, y + 1, CONTENT_W, h - 1, 1.5, 1.5, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.2)
    doc.setTextColor(GREEN_TEXT[0], GREEN_TEXT[1], GREEN_TEXT[2])
    doc.text('REPAIR WARRANTY COVERAGE TERMS', MARGIN + 3, y + 5.2)
    drawSmartText(wLine, MARGIN + 3, y + 9.2, CONTENT_W - 8, { size: 7.4 })
    y += h + 3
  }

  // ===== 7. DUAL SIGNATURES =====
  drawSectionHeader('6', 'Dual Signatures (Before Repair)', 'Signed on owner device')
  ensureSpace(44)
  const sigBoxW = CONTENT_W / 2 - 3
  const sigBoxH = 38
  const sigEntries = [
    { title: 'Phone Owner Signature', sig: record.signatures.owner },
    { title: 'Repair Shop Signature', sig: record.signatures.shop },
  ]
  sigEntries.forEach((item, idx) => {
    const sx = MARGIN + idx * (sigBoxW + 6)
    doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
    doc.roundedRect(sx, y, sigBoxW, sigBoxH, 1.8, 1.8, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2])
    doc.text(item.title.toUpperCase(), sx + 3.5, y + 5.5)

    if (item.sig?.dataUrl) {
      doc.setFillColor(SURFACE[0], SURFACE[1], SURFACE[2])
      doc.roundedRect(sx + 3.5, y + 7.5, sigBoxW - 7, 17, 1, 1, 'F')
      try {
        doc.addImage(item.sig.dataUrl, 'PNG', sx + 4.5, y + 8.5, sigBoxW - 9, 15)
      } catch {
        doc.setFontSize(7)
        doc.text('[Signature image recorded]', sx + 8, y + 17)
      }
      drawSmartText(`Name: ${item.sig.name}`, sx + 3.5, y + 29, sigBoxW - 7, { size: 7.6, bold: true })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.8)
      doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
      doc.text(`Signed: ${formatDateTimeAscii(item.sig.signedAt)}`, sx + 3.5, y + 33)
      doc.setTextColor(GREEN_TEXT[0], GREEN_TEXT[1], GREEN_TEXT[2])
      doc.text(item.sig.confirmed ? 'Confirmed accuracy of shared record' : 'Confirmation pending', sx + 3.5, y + 36.2)
    } else {
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(8)
      doc.setTextColor(SLATE_400[0], SLATE_400[1], SLATE_400[2])
      doc.text('Not signed yet', sx + 3.5, y + 20)
    }
  })
  y += sigBoxH + 5

  // ===== 8. AFTER-REPAIR RESULTS & COMPARISON SUMMARY =====
  drawSectionHeader('7', 'After-Repair Results & Comparison Summary', 'Neutral side-by-side record')
  const hasAfter = Object.values(record.afterHardware).some((e) => e.status !== null)
  if (!hasAfter) {
    ensureSpace(12)
    doc.setFillColor(SURFACE[0], SURFACE[1], SURFACE[2])
    doc.roundedRect(MARGIN, y, CONTENT_W, 11, 1.5, 1.5, 'F')
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(8)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text('After-repair inspection has not been completed yet. Reopen this record after repair to compare.', MARGIN + 4, y + 6.8)
    y += 14
  } else {
    const summary = buildComparisonSummary(record.beforeHardware, record.afterHardware)
    ensureSpace(18)
    const cards = [
      { label: 'No Change', value: summary.noChange, fg: GREEN_TEXT, bg: GREEN_BG },
      { label: 'Issue Resolved', value: summary.issueResolved, fg: BLUE_TEXT, bg: BLUE_BG },
      { label: 'New Issue Detected', value: summary.newIssueDetected, fg: ORANGE_TEXT, bg: ORANGE_BG },
      { label: 'Unable to Test', value: summary.unableToTest, fg: SLATE_600, bg: GRAY_BG },
    ]
    const cw = (CONTENT_W - 9) / 4
    cards.forEach((c, i) => {
      const cx = MARGIN + i * (cw + 3)
      doc.setFillColor(c.bg[0], c.bg[1], c.bg[2])
      doc.roundedRect(cx, y, cw, 13.5, 1.5, 1.5, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(12)
      doc.setTextColor(c.fg[0], c.fg[1], c.fg[2])
      doc.text(String(c.value), cx + 3.5, y + 7.2)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(6.6)
      doc.text(c.label.toUpperCase(), cx + 3.5, y + 11.4)
    })
    y += 16.5

    const cmpCols = [
      { text: 'Check Item', width: 38 },
      { text: 'Before', width: 28 },
      { text: 'After', width: 28 },
      { text: 'Comparison', width: 34 },
      { text: 'After Notes', width: CONTENT_W - 128 },
    ]
    drawTableHeader(cmpCols)

    summary.rows.forEach((row, idx) => {
      const meta = HARDWARE_TESTS.find((t) => t.id === row.testId)!
      const noteText =
        row.after.status === 'skipped'
          ? `Skipped: ${row.after.skipReason || row.after.notes || '-'}`
          : [row.after.measuredValue ? `Val: ${row.after.measuredValue}` : '', row.after.notes]
              .filter(Boolean)
              .join(' | ') || '-'
      const noteH = measureSmartTextHeight(noteText, cmpCols[4].width - 4, 7.2, 3.4)
      const rowH = Math.max(7.8, noteH + 3.8)
      ensureSpace(rowH)

      doc.setFillColor(idx % 2 === 0 ? 255 : 249, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 253)
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
      doc.rect(MARGIN, y, CONTENT_W, rowH, 'FD')

      let cx = MARGIN + 2.5
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.4)
      doc.setTextColor(SLATE_900[0], SLATE_900[1], SLATE_900[2])
      doc.text(meta.en.label, cx, y + 4.9)
      cx += cmpCols[0].width

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7)
      doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
      doc.text(statusLabel(row.before.status), cx, y + 4.9)
      cx += cmpCols[1].width

      doc.text(statusLabel(row.after.status), cx, y + 4.9)
      cx += cmpCols[2].width

      const pill = comparisonColors(row.result)
      doc.setFillColor(pill.bg[0], pill.bg[1], pill.bg[2])
      doc.roundedRect(cx - 0.5, y + 1.5, 30.5, 4.7, 1, 1, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(6.5)
      doc.setTextColor(pill.fg[0], pill.fg[1], pill.fg[2])
      doc.text(comparisonLabel(row.result), cx + 1, y + 4.7)
      cx += cmpCols[3].width

      drawSmartText(noteText, cx, y + 4.9, cmpCols[4].width - 4, {
        size: 7.2,
        color: SLATE_600,
        lineH: 3.4,
      })

      y += rowH
    })

    if (record.afterNotes.trim()) {
      const h = measureSmartTextHeight(record.afterNotes, CONTENT_W - 8, 7.6, 3.6) + 6
      ensureSpace(h + 2)
      doc.setFillColor(SURFACE[0], SURFACE[1], SURFACE[2])
      doc.roundedRect(MARGIN, y + 2, CONTENT_W, h, 1.2, 1.2, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(6.8)
      doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
      doc.text('AFTER-REPAIR SUMMARY NOTES', MARGIN + 3, y + 5.6)
      drawSmartText(record.afterNotes, MARGIN + 3, y + 9.4, CONTENT_W - 8, { size: 7.6 })
      y += h + 4
    }

    if (record.afterSignatures?.owner || record.afterSignatures?.shop) {
      ensureSpace(44)
      y += 2
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.4)
      doc.setTextColor(NAVY[0], NAVY[1], NAVY[2])
      doc.text('POST-REPAIR PICKUP DUAL ACKNOWLEDGEMENTS', MARGIN, y + 4)
      y += 6
      const afterSigEntries = [
        { title: 'Customer Pickup Signature', sig: record.afterSignatures?.owner ?? null },
        { title: 'Shop Handover Signature', sig: record.afterSignatures?.shop ?? null },
      ]
      afterSigEntries.forEach((item, idx) => {
        const sx = MARGIN + idx * (sigBoxW + 6)
        doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
        doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
        doc.roundedRect(sx, y, sigBoxW, sigBoxH, 1.8, 1.8, 'FD')
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.2)
        doc.setTextColor(NAVY[0], NAVY[1], NAVY[2])
        doc.text(item.title.toUpperCase(), sx + 3.5, y + 5.5)
        if (item.sig?.dataUrl) {
          doc.setFillColor(SURFACE[0], SURFACE[1], SURFACE[2])
          doc.roundedRect(sx + 3.5, y + 7.5, sigBoxW - 7, 17, 1, 1, 'F')
          try {
            doc.addImage(item.sig.dataUrl, 'PNG', sx + 4.5, y + 8.5, sigBoxW - 9, 15)
          } catch {
            doc.setFontSize(7)
            doc.text('[Signature image recorded]', sx + 8, y + 17)
          }
          drawSmartText(`Name: ${item.sig.name}`, sx + 3.5, y + 29, sigBoxW - 7, { size: 7.6, bold: true })
          doc.setFont('helvetica', 'normal')
          doc.setFontSize(6.8)
          doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
          doc.text(`Signed: ${formatDateTimeAscii(item.sig.signedAt)}`, sx + 3.5, y + 33)
        } else {
          doc.setFont('helvetica', 'italic')
          doc.setFontSize(8)
          doc.setTextColor(SLATE_400[0], SLATE_400[1], SLATE_400[2])
          doc.text('Not signed yet', sx + 3.5, y + 20)
        }
      })
      y += sigBoxH + 4
    }
    if (record.feedback) {
      ensureSpace(16)
      const fbLine = `Rating: ${record.feedback.rating}/5 · Clear pricing: ${record.feedback.pricingTransparent ? 'Yes' : 'No'} · Condition matched: ${record.feedback.conditionMatched ? 'Yes' : 'No'}${record.feedback.comment ? ` — ${record.feedback.comment}` : ''}`
      const fh = Math.max(10, measureSmartTextHeight(fbLine, CONTENT_W - 8, 7.4, 3.5) + 6.5)
      doc.setFillColor(SURFACE[0], SURFACE[1], SURFACE[2])
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
      doc.roundedRect(MARGIN, y + 1, CONTENT_W, fh, 1.5, 1.5, 'FD')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.1)
      doc.setTextColor(NAVY[0], NAVY[1], NAVY[2])
      doc.text(`CUSTOMER FEEDBACK (${formatDateTimeAscii(record.feedback.submittedAt)})`, MARGIN + 3, y + 5)
      drawSmartText(fbLine, MARGIN + 3, y + 9, CONTENT_W - 8, { size: 7.4 })
      y += fh + 3
    }
  }

  // ===== 9. QR CODE & SECURE ACCESS + TIMELINE SUMMARY =====
  ensureSpace(34)
  drawSectionHeader('8', `Version v${record.version} & Secure QR Record Access`, 'Scan to open Shop Portal')
  try {
    const qrUrl = buildShopPortalUrl(record.shareToken)
    const qrImg = await generateQrDataUrl(qrUrl, 220)
    doc.setFillColor(WHITE[0], WHITE[1], WHITE[2])
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
    doc.roundedRect(MARGIN, y, CONTENT_W, 27, 1.5, 1.5, 'FD')
    doc.addImage(qrImg, 'PNG', MARGIN + 3, y + 2, 23, 23)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.2)
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2])
    doc.text(`Record ${record.recordCode}  |  Version v${record.version}`, MARGIN + 29, y + 8)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.1)
    doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
    doc.text('Scan this QR code to open the RepairProof Shop Portal link:', MARGIN + 29, y + 13)
    doc.setFontSize(6.5)
    doc.text(doc.splitTextToSize(qrUrl, CONTENT_W - 34) as string[], MARGIN + 29, y + 17.5)
    doc.setFontSize(6.5)
    doc.text(
      `Timeline events logged: ${record.statusHistory?.length ?? 0}  |  Archived versions: ${record.versions?.length ?? 0}`,
      MARGIN + 29,
      y + 23.5,
    )
    y += 30
  } catch {
    // Non-fatal if QR generation fails in constrained environments
  }

  // ===== NEUTRALITY DISCLAIMER =====
  ensureSpace(16)
  y += 3
  doc.setFillColor(SURFACE[0], SURFACE[1], SURFACE[2])
  doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
  doc.roundedRect(MARGIN, y, CONTENT_W, 13, 1.5, 1.5, 'FD')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.8)
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2])
  doc.text('NEUTRAL DOCUMENTATION NOTICE', MARGIN + 3.5, y + 4.5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.6)
  doc.setTextColor(SLATE_600[0], SLATE_600[1], SLATE_600[2])
  const disclaimer =
    'This report records user-reported observations and shared signatures stored locally on the user device. It does not perform automated Android hardware diagnostics, verify legal identity, or establish fault/wrongdoing. Both parties should review any recorded differences calmly and neutrally.'
  doc.text(doc.splitTextToSize(disclaimer, CONTENT_W - 7) as string[], MARGIN + 3.5, y + 8)

  // ===== FOOTER ON ALL PAGES =====
  const pageCount = doc.getNumberOfPages()
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p)
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2])
    doc.line(MARGIN, PAGE_H - 12, PAGE_W - MARGIN, PAGE_H - 12)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.8)
    doc.setTextColor(SLATE_400[0], SLATE_400[1], SLATE_400[2])
    doc.text(`RepairProof  •  ${record.recordCode}  •  Generated ${formatDateTimeAscii(new Date().toISOString())}`, MARGIN, PAGE_H - 7.5)
    doc.text(`Page ${p} of ${pageCount}`, PAGE_W - MARGIN, PAGE_H - 7.5, { align: 'right' })
  }

  const blob = doc.output('blob')
  const fileName = `RepairProof-${record.recordCode}.pdf`
  return { doc, blob, fileName }
}

export async function downloadRepairPdf(
  record: RepairRecord,
  attachments: DamageAttachment[] = [],
): Promise<{ fileName: string }> {
  const { blob, fileName } = await generateRepairPdf(record, attachments)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  return { fileName }
}

export type SharePdfStatus = 'shared' | 'cancelled' | 'unsupported' | 'error'

export async function shareRepairPdf(
  record: RepairRecord,
  attachments: DamageAttachment[] = [],
): Promise<{ status: SharePdfStatus; fileName?: string }> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return { status: 'unsupported' }
  }

  try {
    const { blob, fileName } = await generateRepairPdf(record, attachments)
    const file = new File([blob], fileName, { type: 'application/pdf' })

    if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
      return { status: 'unsupported', fileName }
    }

    await navigator.share({
      title: `RepairProof Record ${record.recordCode}`,
      text: `Repair condition record ${record.recordCode} for ${record.device.brand} ${record.device.model}`.trim(),
      files: [file],
    })
    return { status: 'shared', fileName }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' }
    }
    return { status: 'error' }
  }
}
