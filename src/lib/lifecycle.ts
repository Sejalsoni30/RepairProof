import type {
  ActorRole,
  DamageAttachment,
  LifecycleStage,
  RecordVersionSnapshot,
  RepairRecord,
  StatusHistoryEntry,
  WarrantyInfo,
} from '../types/repair'
import { generateId } from './format'

export const LIFECYCLE_STAGES: readonly LifecycleStage[] = [
  'repair_created',
  'before_completed',
  'shop_confirmed',
  'in_progress',
  'ready_for_pickup',
  'after_completed',
  'closed',
] as const

const STAGE_LABELS: Record<LifecycleStage, { en: string; hi: string }> = {
  repair_created: { en: 'Repair created', hi: 'रिपेयर रिकॉर्ड बना' },
  before_completed: { en: 'Before inspection completed', hi: 'पहले की जांच पूर्ण' },
  shop_confirmed: { en: 'Shop confirmed', hi: 'शॉप ने पुष्टि की' },
  in_progress: { en: 'Repair in progress', hi: 'रिपेयर चल रही है' },
  ready_for_pickup: { en: 'Ready for pickup', hi: 'लेने के लिए तैयार' },
  after_completed: { en: 'After inspection completed', hi: 'बाद की जांच पूर्ण' },
  closed: { en: 'Repair closed', hi: 'रिपेयर बंद / पूर्ण' },
}

export function getStageLabel(stage: LifecycleStage, lang: 'en' | 'hi'): string {
  return lang === 'hi' ? STAGE_LABELS[stage].hi : STAGE_LABELS[stage].en
}

export function getStageIndex(stage: LifecycleStage): number {
  const idx = LIFECYCLE_STAGES.indexOf(stage)
  return idx === -1 ? 0 : idx
}

export function generateShareToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(18)
    crypto.getRandomValues(bytes)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`
}

export function inferStageFromLegacyStatus(rec: Partial<RepairRecord>): LifecycleStage {
  if (rec.lifecycleStage && LIFECYCLE_STAGES.includes(rec.lifecycleStage)) {
    return rec.lifecycleStage
  }
  if (rec.status === 'completed') return 'closed'
  if (rec.status === 'before_signed') return 'shop_confirmed'
  return 'repair_created'
}

export function deriveLegacyStatus(stage: LifecycleStage): RepairRecord['status'] {
  if (stage === 'closed' || stage === 'after_completed') return 'completed'
  if (
    stage === 'shop_confirmed' ||
    stage === 'in_progress' ||
    stage === 'ready_for_pickup'
  ) {
    return 'before_signed'
  }
  return 'draft'
}

export function buildDefaultHistory(rec: Partial<RepairRecord>): StatusHistoryEntry[] {
  const created = rec.createdAt || new Date().toISOString()
  const history: StatusHistoryEntry[] = [
    {
      id: generateId(),
      stage: 'repair_created',
      note: rec.isDemo ? 'Demo repair record created' : 'Repair record created',
      actor: 'customer',
      actorName: rec.device?.ownerName || 'Customer',
      createdAt: created,
    },
  ]

  if (rec.beforeSignedAt) {
    history.push({
      id: generateId(),
      stage: 'before_completed',
      note: 'Before-repair inspection acknowledged',
      actor: 'customer',
      actorName: rec.signatures?.owner?.name || rec.device?.ownerName || 'Customer',
      createdAt: rec.beforeSignedAt,
    })
    history.push({
      id: generateId(),
      stage: 'shop_confirmed',
      note: 'Repair shop confirmed handover condition',
      actor: 'shop',
      actorName: rec.signatures?.shop?.name || rec.repair?.shopName || 'Repair Shop',
      createdAt: rec.beforeSignedAt,
    })
  }

  if (rec.completedAt) {
    history.push({
      id: generateId(),
      stage: 'after_completed',
      note: 'After-repair inspection completed',
      actor: 'customer',
      actorName: rec.device?.ownerName || 'Customer',
      createdAt: rec.completedAt,
    })
    history.push({
      id: generateId(),
      stage: 'closed',
      note: 'Repair record closed',
      actor: 'system',
      actorName: 'RepairProof',
      createdAt: rec.completedAt,
    })
  }

  return history
}

/**
 * Ensures any older IndexedDB record or imported backup JSON seamlessly has
 * all v2 dynamic fields (lifecycleStage, shareToken, version, statusHistory, versions).
 */
export function normalizeRecord(raw: RepairRecord): RepairRecord {
  const stage = inferStageFromLegacyStatus(raw)
  const history =
    Array.isArray(raw.statusHistory) && raw.statusHistory.length > 0
      ? raw.statusHistory
      : buildDefaultHistory({ ...raw, lifecycleStage: stage })

  return {
    ...raw,
    lifecycleStage: stage,
    shareToken: raw.shareToken || generateShareToken(),
    shareEnabled: raw.shareEnabled !== false,
    version: typeof raw.version === 'number' && raw.version >= 1 ? raw.version : 1,
    statusHistory: history,
    versions: Array.isArray(raw.versions) ? raw.versions : [],
    replacementParts: Array.isArray(raw.replacementParts) ? raw.replacementParts : [],
    warranty: raw.warranty,
    feedback: raw.feedback,
    lockedAt:
      raw.lockedAt ??
      (raw.signatures?.owner && raw.signatures?.shop ? raw.beforeSignedAt : undefined),
    damage: {
      ...raw.damage,
      bodyMapMarkers: Array.isArray(raw.damage?.bodyMapMarkers) ? raw.damage.bodyMapMarkers : [],
    },
    repair: {
      ...raw.repair,
      shopPhone: raw.repair.shopPhone ?? '',
      shopEmail: raw.repair.shopEmail ?? '',
      shopAddress: raw.repair.shopAddress ?? '',
      estimateItems: Array.isArray(raw.repair.estimateItems) ? raw.repair.estimateItems : [],
      estimateApproval: raw.repair.estimateApproval ?? { status: 'pending' },
      expectedCompletionDate: raw.repair.expectedCompletionDate ?? '',
      initialInspectionNotes: raw.repair.initialInspectionNotes ?? '',
      shopDamageObservations: raw.repair.shopDamageObservations ?? '',
    },
  }
}

export function normalizeAttachment(raw: DamageAttachment): DamageAttachment {
  return {
    ...raw,
    mediaType:
      raw.mediaType === 'video' || raw.mimeType?.startsWith('video/') ? 'video' : 'image',
    phase: raw.phase === 'after' ? 'after' : 'before',
    category: raw.category ?? 'other',
    description: raw.description ?? raw.caption ?? '',
    uploadedBy: raw.uploadedBy === 'shop' ? 'shop' : 'customer',
  }
}

export function appendStatusEvent(
  record: RepairRecord,
  stage: LifecycleStage,
  note: string,
  actor: ActorRole,
  actorName: string,
): RepairRecord {
  const entry: StatusHistoryEntry = {
    id: generateId(),
    stage,
    note: note.trim(),
    actor,
    actorName: actorName.trim() || (actor === 'shop' ? 'Repair Shop' : actor === 'customer' ? 'Customer' : 'RepairProof'),
    createdAt: new Date().toISOString(),
  }

  return {
    ...record,
    lifecycleStage: stage,
    status: deriveLegacyStatus(stage),
    statusHistory: [...(record.statusHistory ?? []), entry],
    completedAt: stage === 'closed' ? entry.createdAt : record.completedAt,
    updatedAt: entry.createdAt,
  }
}

/**
 * Creates an immutable version snapshot of an acknowledged record before unlocking
 * it for corrections — ensuring acknowledged reports are never silently modified.
 */
export function createNewRecordVersion(
  record: RepairRecord,
  reason: string,
  actor: ActorRole,
  actorName: string,
): RepairRecord {
  const now = new Date().toISOString()
  const archived: RecordVersionSnapshot = {
    version: record.version,
    archivedAt: now,
    reason: reason.trim() || 'Revision requested',
    actor,
    actorName: actorName.trim() || (actor === 'shop' ? 'Repair Shop' : 'Customer'),
    snapshot: {
      device: structuredClone(record.device),
      beforeHardware: structuredClone(record.beforeHardware),
      software: structuredClone(record.software),
      damage: structuredClone(record.damage),
      repair: structuredClone(record.repair),
      signatures: structuredClone(record.signatures),
      afterHardware: structuredClone(record.afterHardware),
      afterNotes: record.afterNotes,
      afterSignatures: record.afterSignatures ? structuredClone(record.afterSignatures) : undefined,
      lifecycleStage: record.lifecycleStage,
      beforeSignedAt: record.beforeSignedAt,
      completedAt: record.completedAt,
    },
  }

  const nextVersion = record.version + 1
  const entry: StatusHistoryEntry = {
    id: generateId(),
    stage: record.lifecycleStage === 'closed' ? 'before_completed' : record.lifecycleStage,
    note: `Version v${nextVersion} created from v${record.version}: ${archived.reason}`,
    actor,
    actorName: archived.actorName,
    createdAt: now,
  }

  return {
    ...record,
    version: nextVersion,
    lockedAt: undefined,
    // Require fresh acknowledgements for the revised version while preserving v1 in versions[]
    signatures: { owner: null, shop: null },
    status: 'draft',
    lifecycleStage: 'repair_created',
    beforeSignedAt: undefined,
    versions: [...(record.versions ?? []), archived],
    statusHistory: [...(record.statusHistory ?? []), entry],
    updatedAt: now,
  }
}

export function isRecordLocked(record: RepairRecord): boolean {
  return Boolean(record.lockedAt || (record.signatures?.owner && record.signatures?.shop))
}

export function isShareLinkExpired(
  record: Pick<RepairRecord, 'shareExpiresAt'>,
): boolean {
  if (!record.shareExpiresAt) return false
  const ms = new Date(record.shareExpiresAt).getTime()
  return !Number.isNaN(ms) && ms <= Date.now()
}

export function isShareLinkActive(
  record: Pick<RepairRecord, 'shareEnabled' | 'shareExpiresAt'>,
): boolean {
  return record.shareEnabled && !isShareLinkExpired(record)
}

export function getWarrantyStatus(warranty?: WarrantyInfo): {
  state: 'none' | 'active' | 'expired'
  daysRemaining: number
} {
  if (!warranty || !warranty.enabled || warranty.durationDays <= 0 || !warranty.expiresAt) {
    return { state: 'none', daysRemaining: 0 }
  }
  const diffMs = new Date(warranty.expiresAt).getTime() - Date.now()
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { state: 'expired', daysRemaining: 0 }
  }
  return {
    state: 'active',
    daysRemaining: Math.ceil(diffMs / (1000 * 60 * 60 * 24)),
  }
}

export function isActiveRepair(record: RepairRecord): boolean {
  return record.lifecycleStage !== 'closed'
}

export function isCompletedRepair(record: RepairRecord): boolean {
  return record.lifecycleStage === 'closed'
}

export function isPendingConfirmation(record: RepairRecord): boolean {
  const missingBeforeAck = !record.signatures?.owner || !record.signatures?.shop
  const awaitingAfterAck =
    record.lifecycleStage === 'ready_for_pickup' ||
    (record.lifecycleStage === 'after_completed' &&
      (!record.afterSignatures?.owner || !record.afterSignatures?.shop))
  return missingBeforeAck || awaitingAfterAck
}
