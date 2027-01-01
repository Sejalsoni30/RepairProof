import type {
  DamageAttachment,
  EvidenceCategory,
  EvidencePhase,
  LifecycleStage,
  RepairDetails,
  RepairRecord,
  SignatureEntry,
} from '../types/repair'
import {
  deleteAttachment,
  getAllRecords,
  getAttachmentsByRecord,
  getRecordById,
  getRecordByShareTokenLocal,
  saveAttachment,
  saveRecord,
} from './db'
import { generateId } from './format'
import { appendStatusEvent, normalizeAttachment, normalizeRecord } from './lifecycle'
import { isSupabaseConfigured, supabase } from './supabase'

export function getDataBackendMode(): 'supabase' | 'local' {
  return isSupabaseConfigured && supabase ? 'supabase' : 'local'
}

/**
 * Fetches a repair record by its secure share invite token.
 * In Supabase mode, calls the SECURITY DEFINER RPC `get_repair_by_invite_token`
 * so the shop never needs to install an app or hold broad table access.
 * In Local mode, resolves against IndexedDB records on this browser.
 */
export async function fetchRepairByInviteToken(token: string): Promise<{
  record: RepairRecord | null
  attachments: DamageAttachment[]
  source: 'supabase' | 'local'
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('get_repair_by_invite_token', { p_token: token })
    if (!error && data && data.record) {
      const r = data.record as Record<string, unknown>
      const hydrated = normalizeRecord({
        id: String(r.id),
        recordCode: String(r.record_code),
        isDemo: Boolean(r.is_demo),
        status: (r.status as RepairRecord['status']) || 'draft',
        lifecycleStage: r.lifecycle_stage as LifecycleStage,
        shareToken: String(r.share_token),
        shareEnabled: Boolean(r.share_enabled),
        shareExpiresAt: r.share_expires_at ? String(r.share_expires_at) : undefined,
        version: Number(r.version ?? 1),
        lockedAt: r.locked_at ? String(r.locked_at) : undefined,
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
        beforeSignedAt: r.before_signed_at ? String(r.before_signed_at) : undefined,
        completedAt: r.completed_at ? String(r.completed_at) : undefined,
        lastStep: Number(r.last_step ?? 6),
        device: (r.device as RepairRecord['device']) || {
          brand: '',
          model: '',
          androidVersion: '',
          imeiEnabled: false,
          imei: '',
          ownerName: '',
        },
        beforeHardware: {} as RepairRecord['beforeHardware'],
        software: (r.software as RepairRecord['software']) || {
          androidVersion: '',
          storageAvailable: '',
          accessibilityServices: '',
          deviceAdministrators: '',
          notificationAccess: '',
          installedAppsNote: '',
          selfReportedConfirmed: false,
        },
        damage: (r.damage as RepairRecord['damage']) || {
          screenCracks: { present: false, notes: '' },
          bodyScratches: { present: false, notes: '' },
          cameraDamage: { present: false, notes: '' },
          backPanelDamage: { present: false, notes: '' },
          otherDefects: { present: false, notes: '' },
          additionalNotes: '',
          photoIds: [],
        },
        repair: (r.repair_details as RepairRecord['repair']) || {
          shopName: '',
          technicianName: '',
          reportedIssue: '',
          proposedRepair: '',
          estimatedCost: '',
          customerApprovedWork: '',
          additionalNotes: '',
        },
        signatures: { owner: null, shop: null },
        afterHardware: {} as RepairRecord['afterHardware'],
        afterNotes: String(r.after_notes ?? ''),
        statusHistory: Array.isArray(data.status_history) ? data.status_history : [],
        versions: [],
      })
      return { record: hydrated, attachments: [], source: 'supabase' }
    }
  }

  const localRec = await getRecordByShareTokenLocal(token)
  if (!localRec) {
    return { record: null, attachments: [], source: getDataBackendMode() }
  }
  const atts = await getAttachmentsByRecord(localRec.id)
  return { record: localRec, attachments: atts, source: 'local' }
}

export interface ShopUpdatePayload {
  repair: RepairDetails
  nextStage?: LifecycleStage
  stageNote?: string
  actorName: string
  shopSignature?: SignatureEntry | null
}

export async function submitShopPortalUpdate(
  token: string,
  payload: ShopUpdatePayload,
): Promise<{ success: boolean; updatedRecord?: RepairRecord }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('submit_shop_update_by_token', {
      p_token: token,
      p_repair_details: payload.repair,
      p_next_stage: payload.nextStage ?? null,
      p_stage_note: payload.stageNote ?? '',
      p_actor_name: payload.actorName || payload.repair.shopName || 'Repair Shop',
      p_signature_name: payload.shopSignature?.name ?? null,
      p_signature_data_url: payload.shopSignature?.dataUrl ?? null,
    })
    if (!error && data === true) {
      const refetched = await fetchRepairByInviteToken(token)
      return { success: true, updatedRecord: refetched.record ?? undefined }
    }
  }

  const localRec = await getRecordByShareTokenLocal(token)
  if (!localRec) return { success: false }

  let next: RepairRecord = {
    ...localRec,
    repair: {
      ...localRec.repair,
      ...payload.repair,
    },
    signatures: payload.shopSignature
      ? {
          ...localRec.signatures,
          shop: payload.shopSignature,
        }
      : localRec.signatures,
  }

  if (payload.nextStage) {
    next = appendStatusEvent(
      next,
      payload.nextStage,
      payload.stageNote || `Status updated to ${payload.nextStage}`,
      'shop',
      payload.actorName || payload.repair.technicianName || payload.repair.shopName || 'Repair Shop',
    )
  }

  if (next.signatures.owner && next.signatures.shop && !next.lockedAt) {
    next.lockedAt = new Date().toISOString()
    next.beforeSignedAt = next.beforeSignedAt ?? next.lockedAt
  }

  const saved = await saveRecord(next)
  return { success: true, updatedRecord: saved }
}

/**
 * Uploads evidence image into IndexedDB (and Supabase Storage if authenticated & configured).
 */
export async function saveEvidenceItem(params: {
  recordId: string
  fileName: string
  mimeType: string
  size: number
  blob: Blob
  phase: EvidencePhase
  category: EvidenceCategory
  description: string
  uploadedBy: 'customer' | 'shop'
}): Promise<DamageAttachment> {
  const id = generateId()
  let storagePath: string | undefined

  if (isSupabaseConfigured && supabase) {
    const { data: sessionData } = await supabase.auth.getSession()
    if (sessionData.session) {
      const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = `${params.recordId}/${params.phase}-${id}-${safeName}`
      const { error } = await supabase.storage
        .from('repair-evidence')
        .upload(path, params.blob, { contentType: params.mimeType, upsert: false })
      if (!error) {
        storagePath = path
      }
    }
  }

  const att = normalizeAttachment({
    id,
    recordId: params.recordId,
    fileName: params.fileName,
    mimeType: params.mimeType,
    size: params.size,
    blob: params.blob,
    phase: params.phase,
    category: params.category,
    description: params.description,
    uploadedBy: params.uploadedBy,
    storagePath,
    addedAt: new Date().toISOString(),
  })

  await saveAttachment(att)
  return att
}

export async function updateEvidenceItem(att: DamageAttachment): Promise<DamageAttachment> {
  const normalized = normalizeAttachment(att)
  await saveAttachment(normalized)
  return normalized
}

export async function removeEvidenceItem(att: DamageAttachment): Promise<void> {
  if (isSupabaseConfigured && supabase && att.storagePath) {
    try {
      await supabase.storage.from('repair-evidence').remove([att.storagePath])
    } catch {
      // Ignore remote deletion error so local cleanup succeeds
    }
  }
  await deleteAttachment(att.id)
}

/**
 * Best-effort Supabase Realtime subscription for live timeline updates.
 * Safe no-op in Local-First Mode.
 */
export function subscribeToRecordRealtime(
  recordId: string,
  onChange: () => void,
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {}
  }

  const channel = supabase
    .channel(`repairproof-record-${recordId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'repair_records', filter: `id=eq.${recordId}` },
      onChange,
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'status_history',
        filter: `repair_record_id=eq.${recordId}`,
      },
      onChange,
    )
    .subscribe()

  return () => {
    void supabase?.removeChannel(channel)
  }
}

export { getAllRecords, getRecordById, getAttachmentsByRecord, saveRecord }
