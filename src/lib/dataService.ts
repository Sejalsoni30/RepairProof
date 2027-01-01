import type {
  DamageAttachment,
  EvidenceCategory,
  EvidencePhase,
  LifecycleStage,
  RepairDetails,
  RepairRecord,
  ReplacementPartEntry,
  SavedDeviceProfile,
  SignatureEntry,
  WarrantyInfo,
} from '../types/repair'
import {
  deleteAttachment as deleteAttachmentLocal,
  deleteDevice as deleteDeviceLocal,
  deleteRecordAndAttachments as deleteRecordAndAttachmentsLocal,
  getAllDevices as getAllDevicesLocal,
  getAllRecords as getAllRecordsLocal,
  getAttachmentsByRecord,
  getDeviceById as getDeviceByIdLocal,
  getRecordById as getRecordByIdLocal,
  getRecordByShareTokenLocal,
  saveAttachment,
  saveDevice as saveDeviceLocal,
  saveRecord as saveRecordLocal,
  saveRecordPreserveTimestamp,
} from './db'
import { firebaseAuth, firestoreDb, isFirebaseConfigured } from './firebase'
import {
  deleteFirestoreDevice,
  deleteFirestoreRecord,
  fetchFirestoreDevices,
  fetchFirestoreRecordById,
  fetchFirestoreRecordByToken,
  fetchFirestoreRecords,
  removeFirestoreEvidence,
  submitShopUpdateFirestore,
  subscribeFirestoreRecord,
  uploadAndSaveFirestoreEvidence,
  upsertFirestoreDevice,
  upsertFirestoreRecord,
} from './firestoreDb'
import { generateId } from './format'
import { appendStatusEvent, normalizeAttachment, normalizeRecord } from './lifecycle'
import { isSupabaseConfigured, supabase } from './supabase'

export type DataBackendMode = 'firebase' | 'supabase' | 'local'

export const isCloudConfigured = isFirebaseConfigured || isSupabaseConfigured

export function getDataBackendMode(): DataBackendMode {
  if (isFirebaseConfigured && firestoreDb) return 'firebase'
  if (isSupabaseConfigured && supabase) return 'supabase'
  return 'local'
}

export async function getAllRecords(): Promise<RepairRecord[]> {
  return getAllRecordsLocal()
}

export async function syncRecordsWithCloud(
  uid: string,
  role?: 'customer' | 'shop',
): Promise<RepairRecord[]> {
  const localRecords = await getAllRecordsLocal()
  if (!isFirebaseConfigured || !firestoreDb || !uid) {
    return localRecords
  }

  const cloudRecords = await fetchFirestoreRecords(uid, role)
  const localMap = new Map(localRecords.map((r) => [r.id, r]))
  const cloudMap = new Map(cloudRecords.map((r) => [r.id, r]))

  // Pull newer cloud records into local IndexedDB cache
  for (const remote of cloudRecords) {
    const local = localMap.get(remote.id)
    if (!local || new Date(remote.updatedAt).getTime() > new Date(local.updatedAt).getTime()) {
      await saveRecordPreserveTimestamp(remote)
    }
  }

  // Push local non-demo records that belong to this account or are missing in Firestore
  for (const local of localRecords) {
    if (local.isDemo) continue
    if (local.ownerId && local.ownerId !== uid && role !== 'shop') continue
    const remote = cloudMap.get(local.id)
    if (!remote || new Date(local.updatedAt).getTime() > new Date(remote.updatedAt).getTime()) {
      const owned = local.ownerId ? local : { ...local, ownerId: uid }
      await saveRecordPreserveTimestamp(owned)
      await upsertFirestoreRecord(owned)
    }
  }

  return getAllRecordsLocal()
}

export async function getRecordById(id: string): Promise<RepairRecord | undefined> {
  const local = await getRecordByIdLocal(id)
  if (isFirebaseConfigured && firestoreDb && firebaseAuth?.currentUser) {
    const remote = await fetchFirestoreRecordById(id)
    if (
      remote &&
      (!local || new Date(remote.updatedAt).getTime() > new Date(local.updatedAt).getTime())
    ) {
      await saveRecordPreserveTimestamp(remote)
      return remote
    }
  }
  return local
}

export async function saveRecord(record: RepairRecord): Promise<RepairRecord> {
  const uid = firebaseAuth?.currentUser?.uid
  const enriched: RepairRecord =
    uid && !record.isDemo && !record.ownerId
      ? { ...record, ownerId: uid }
      : record

  const saved = await saveRecordLocal(enriched)
  if (isFirebaseConfigured && firestoreDb && uid && !saved.isDemo) {
    void upsertFirestoreRecord(saved)
  }
  return saved
}

export async function deleteRecordAndAttachments(id: string): Promise<void> {
  await deleteRecordAndAttachmentsLocal(id)
  if (isFirebaseConfigured && firestoreDb && firebaseAuth?.currentUser) {
    void deleteFirestoreRecord(id)
  }
}

export async function getAllDevices(): Promise<SavedDeviceProfile[]> {
  const uid = firebaseAuth?.currentUser?.uid
  const local = await getAllDevicesLocal()
  if (isFirebaseConfigured && firestoreDb && uid) {
    const remote = await fetchFirestoreDevices(uid)
    const localMap = new Map(local.map((d) => [d.id, d]))
    for (const dev of remote) {
      const existing = localMap.get(dev.id)
      if (!existing || new Date(dev.updatedAt).getTime() > new Date(existing.updatedAt).getTime()) {
        await saveDeviceLocal(dev)
      }
    }
    return getAllDevicesLocal()
  }
  return local
}

export async function getDeviceById(id: string): Promise<SavedDeviceProfile | undefined> {
  return getDeviceByIdLocal(id)
}

export async function saveDevice(device: SavedDeviceProfile): Promise<SavedDeviceProfile> {
  const saved = await saveDeviceLocal(device)
  if (isFirebaseConfigured && firestoreDb && firebaseAuth?.currentUser) {
    void upsertFirestoreDevice(saved)
  }
  return saved
}

export async function deleteDevice(id: string): Promise<void> {
  await deleteDeviceLocal(id)
  if (isFirebaseConfigured && firestoreDb && firebaseAuth?.currentUser) {
    void deleteFirestoreDevice(id)
  }
}

/**
 * Fetches a repair record by its expiring invite token.
 * Checks Cloud Firestore first, then Supabase RPC if configured, then local IndexedDB.
 */
export async function fetchRepairByInviteToken(token: string): Promise<{
  record: RepairRecord | null
  attachments: DamageAttachment[]
  source: DataBackendMode
}> {
  if (isFirebaseConfigured && firestoreDb) {
    const res = await fetchFirestoreRecordByToken(token)
    if (res.record) {
      return { record: res.record, attachments: res.attachments, source: 'firebase' }
    }
  }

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
  replacementParts?: ReplacementPartEntry[]
  warranty?: WarrantyInfo
}

export async function submitShopPortalUpdate(
  token: string,
  payload: ShopUpdatePayload,
): Promise<{ success: boolean; updatedRecord?: RepairRecord }> {
  if (isFirebaseConfigured && firestoreDb) {
    const fsRes = await submitShopUpdateFirestore(token, payload)
    if (fsRes.success && fsRes.updatedRecord) {
      // Keep same-browser IndexedDB copy synchronized when present
      const existingLocal = await getRecordByIdLocal(fsRes.updatedRecord.id)
      if (existingLocal) {
        await saveRecordPreserveTimestamp(fsRes.updatedRecord)
      }
      return fsRes
    }
  }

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
    replacementParts: payload.replacementParts ?? localRec.replacementParts,
    warranty: payload.warranty ?? localRec.warranty,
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
 * Uploads evidence image/video into IndexedDB (and Firestore metadata + optional cloud storage).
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
  let att = normalizeAttachment({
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
    addedAt: new Date().toISOString(),
  })

  if (isFirebaseConfigured && firebaseAuth?.currentUser) {
    att = await uploadAndSaveFirestoreEvidence(att)
  } else if (isSupabaseConfigured && supabase) {
    const { data: sessionData } = await supabase.auth.getSession()
    if (sessionData.session) {
      const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = `${params.recordId}/${params.phase}-${id}-${safeName}`
      const { error } = await supabase.storage
        .from('repair-evidence')
        .upload(path, params.blob, { contentType: params.mimeType, upsert: false })
      if (!error) {
        att = normalizeAttachment({ ...att, storagePath: path })
      }
    }
  }

  await saveAttachment(att)
  return att
}

export async function updateEvidenceItem(att: DamageAttachment): Promise<DamageAttachment> {
  let normalized = normalizeAttachment(att)
  if (isFirebaseConfigured && firebaseAuth?.currentUser) {
    normalized = await uploadAndSaveFirestoreEvidence(normalized)
  }
  await saveAttachment(normalized)
  return normalized
}

export async function removeEvidenceItem(att: DamageAttachment): Promise<void> {
  if (isFirebaseConfigured && firebaseAuth?.currentUser) {
    await removeFirestoreEvidence(att)
  } else if (isSupabaseConfigured && supabase && att.storagePath) {
    try {
      await supabase.storage.from('repair-evidence').remove([att.storagePath])
    } catch {
      // Ignore remote deletion error so local cleanup succeeds
    }
  }
  await deleteAttachmentLocal(att.id)
}

/**
 * Real-time record listener backed by Cloud Firestore `onSnapshot` (or Supabase Realtime).
 */
export function subscribeToRecordRealtime(
  recordId: string,
  onChange: () => void,
): () => void {
  if (isFirebaseConfigured && firestoreDb && firebaseAuth?.currentUser) {
    return subscribeFirestoreRecord(recordId, (remote) => {
      void saveRecordPreserveTimestamp(remote).then(() => {
        onChange()
      })
    })
  }

  if (isSupabaseConfigured && supabase) {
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

  return () => {}
}

export { getAttachmentsByRecord }
