import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import type {
  DamageAttachment,
  LifecycleStage,
  RepairDetails,
  RepairRecord,
  ReplacementPartEntry,
  SavedDeviceProfile,
  SignatureEntry,
  UserProfile,
  WarrantyInfo,
} from '../types/repair'
import { firebaseAuth, firestoreDb, firebaseStorage } from './firebase'
import { generateId } from './format'
import { appendStatusEvent, isShareLinkActive, normalizeAttachment, normalizeRecord } from './lifecycle'

const USERS_COL = 'users'
const RECORDS_COL = 'repair_records'
const DEVICES_COL = 'device_profiles'
const EVIDENCE_COL = 'repair_evidence'

/**
 * Recursively removes `undefined` fields because Firestore rejects `undefined`.
 */
function stripUndefined<T>(input: T): T {
  if (input === null || input === undefined) return input
  if (Array.isArray(input)) {
    return input
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T
  }
  if (typeof input === 'object') {
    if (input instanceof Date) return input.toISOString() as unknown as T
    const out: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (value === undefined) continue
      out[key] = stripUndefined(value)
    }
    return out as T
  }
  return input
}

function getCurrentUid(): string | null {
  return firebaseAuth?.currentUser?.uid ?? null
}

function toRecordDocPayload(record: RepairRecord, ownerUid: string) {
  const normalized = normalizeRecord(record)
  const expiresMs = normalized.shareExpiresAt ? Date.parse(normalized.shareExpiresAt) : NaN
  return stripUndefined({
    ...normalized,
    ownerUid,
    shareExpiresAtMs: Number.isFinite(expiresMs) ? expiresMs : null,
  })
}

function docDataToRepairRecord(raw: Record<string, unknown>): RepairRecord {
  return normalizeRecord({
    ...(raw as unknown as RepairRecord),
    isDemo: Boolean(raw.isDemo),
  })
}

// -----------------------------------------------------------------------------
// User Role Profiles (users/{uid})
// -----------------------------------------------------------------------------
export async function fetchFirestoreUserProfile(uid: string): Promise<UserProfile | null> {
  if (!firestoreDb) return null
  try {
    const snap = await getDoc(doc(firestoreDb, USERS_COL, uid))
    if (!snap.exists()) return null
    const d = snap.data() as Record<string, unknown>
    return {
      id: uid,
      fullName: String(d.fullName || ''),
      email: String(d.email || ''),
      phone: d.phone ? String(d.phone) : '',
      role: d.role === 'shop' ? 'shop' : 'customer',
      shopName: d.shopName ? String(d.shopName) : '',
      shopAddress: d.shopAddress ? String(d.shopAddress) : '',
      shopCity: d.shopCity ? String(d.shopCity) : '',
      isLocalProfile: false,
      createdAt: String(d.createdAt || new Date().toISOString()),
    }
  } catch {
    return null
  }
}

export async function upsertFirestoreUserProfile(profile: UserProfile): Promise<void> {
  if (!firestoreDb) return
  try {
    const payload = stripUndefined({
      id: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone ?? '',
      role: profile.role,
      shopName: profile.shopName ?? '',
      shopAddress: profile.shopAddress ?? '',
      shopCity: profile.shopCity ?? '',
      createdAt: profile.createdAt,
      updatedAt: new Date().toISOString(),
    })
    await setDoc(doc(firestoreDb, USERS_COL, profile.id), payload, { merge: true })
  } catch {
    // Allow auth flow to continue offline cleanly
  }
}

// -----------------------------------------------------------------------------
// Repair Records (repair_records/{recordId})
// -----------------------------------------------------------------------------
export async function fetchFirestoreRecords(uid: string, role?: 'customer' | 'shop'): Promise<RepairRecord[]> {
  if (!firestoreDb || !uid) return []
  try {
    const colRef = collection(firestoreDb, RECORDS_COL)
    const queries = [getDocs(query(colRef, where('ownerUid', '==', uid)))]
    if (role === 'shop') {
      queries.push(getDocs(query(colRef, where('assignedShopUid', '==', uid))))
    }

    const snapshots = await Promise.all(queries)
    const byId = new Map<string, RepairRecord>()
    for (const snap of snapshots) {
      for (const docSnap of snap.docs) {
        const rec = docDataToRepairRecord({
          id: docSnap.id,
          ...docSnap.data(),
        })
        byId.set(rec.id, rec)
      }
    }
    return [...byId.values()].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
  } catch {
    return []
  }
}

export async function fetchFirestoreRecordById(id: string): Promise<RepairRecord | null> {
  if (!firestoreDb || !getCurrentUid()) return null
  try {
    const snap = await getDoc(doc(firestoreDb, RECORDS_COL, id))
    if (!snap.exists()) return null
    return docDataToRepairRecord({ id: snap.id, ...snap.data() })
  } catch {
    return null
  }
}

export async function upsertFirestoreRecord(record: RepairRecord): Promise<void> {
  if (!firestoreDb || record.isDemo) return
  const uid = getCurrentUid()
  if (!uid) return
  try {
    const payload = toRecordDocPayload(record, uid)
    await setDoc(doc(firestoreDb, RECORDS_COL, record.id), payload, { merge: true })
  } catch {
    // IndexedDB retains local copy; Firestore offline queue handles reconnection when reachable
  }
}

export async function deleteFirestoreRecord(recordId: string): Promise<void> {
  if (!firestoreDb || !getCurrentUid()) return
  try {
    const evidenceSnap = await getDocs(
      query(collection(firestoreDb, EVIDENCE_COL), where('recordId', '==', recordId)),
    )
    for (const d of evidenceSnap.docs) {
      await deleteDoc(d.ref)
    }
    await deleteDoc(doc(firestoreDb, RECORDS_COL, recordId))
  } catch {
    // Local deletion still completes safely
  }
}

// -----------------------------------------------------------------------------
// Saved Device Profiles (device_profiles/{deviceId})
// -----------------------------------------------------------------------------
export async function fetchFirestoreDevices(uid: string): Promise<SavedDeviceProfile[]> {
  if (!firestoreDb || !uid) return []
  try {
    const snap = await getDocs(
      query(collection(firestoreDb, DEVICES_COL), where('ownerUid', '==', uid)),
    )
    return snap.docs
      .map((d) => d.data() as SavedDeviceProfile)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  } catch {
    return []
  }
}

export async function upsertFirestoreDevice(device: SavedDeviceProfile): Promise<void> {
  if (!firestoreDb) return
  const uid = getCurrentUid()
  if (!uid) return
  try {
    const payload = stripUndefined({
      ...device,
      ownerUid: uid,
    })
    await setDoc(doc(firestoreDb, DEVICES_COL, device.id), payload, { merge: true })
  } catch {
    // Ignore transient offline errors; IndexedDB preserves device locally
  }
}

export async function deleteFirestoreDevice(deviceId: string): Promise<void> {
  if (!firestoreDb || !getCurrentUid()) return
  try {
    await deleteDoc(doc(firestoreDb, DEVICES_COL, deviceId))
  } catch {
    // Local delete succeeds
  }
}

// -----------------------------------------------------------------------------
// Evidence Metadata & Storage (repair_evidence/{attachmentId})
// -----------------------------------------------------------------------------
export async function uploadAndSaveFirestoreEvidence(
  attachment: DamageAttachment,
): Promise<DamageAttachment> {
  const uid = getCurrentUid()
  let storagePath = attachment.storagePath
  let remoteUrl = attachment.remoteUrl

  if (firebaseStorage && uid && attachment.blob.size > 0 && !storagePath) {
    try {
      const safeName = attachment.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = `repair-evidence/${uid}/${attachment.recordId}/${attachment.phase}-${attachment.id}-${safeName}`
      const storageRef = ref(firebaseStorage, path)
      await uploadBytes(storageRef, attachment.blob, { contentType: attachment.mimeType })
      remoteUrl = await getDownloadURL(storageRef)
      storagePath = path
    } catch {
      // Storage bucket optional or offline; fall back cleanly to IndexedDB blob + metadata
    }
  }

  const enriched = normalizeAttachment({
    ...attachment,
    storagePath,
    remoteUrl,
  })

  if (firestoreDb && uid) {
    try {
      const metaPayload = stripUndefined({
        id: enriched.id,
        recordId: enriched.recordId,
        ownerUid: uid,
        fileName: enriched.fileName,
        mimeType: enriched.mimeType,
        size: enriched.size,
        phase: enriched.phase,
        category: enriched.category,
        description: enriched.description,
        uploadedBy: enriched.uploadedBy,
        storagePath: enriched.storagePath,
        remoteUrl: enriched.remoteUrl,
        addedAt: enriched.addedAt,
      })
      await setDoc(doc(firestoreDb, EVIDENCE_COL, enriched.id), metaPayload, { merge: true })
    } catch {
      // Safe offline fallback
    }
  }

  return enriched
}

export async function removeFirestoreEvidence(att: DamageAttachment): Promise<void> {
  const uid = getCurrentUid()
  if (firebaseStorage && uid && att.storagePath) {
    try {
      await deleteObject(ref(firebaseStorage, att.storagePath))
    } catch {
      // Continue cleanup
    }
  }
  if (firestoreDb && uid) {
    try {
      await deleteDoc(doc(firestoreDb, EVIDENCE_COL, att.id))
    } catch {
      // Continue cleanup
    }
  }
}

// -----------------------------------------------------------------------------
// Expiring QR / Invite Token Access & Realtime Updates for Shops
// -----------------------------------------------------------------------------
export async function fetchFirestoreRecordByToken(token: string): Promise<{
  record: RepairRecord | null
  attachments: DamageAttachment[]
}> {
  if (!firestoreDb || !token.trim()) {
    return { record: null, attachments: [] }
  }
  try {
    const snap = await getDocs(
      query(
        collection(firestoreDb, RECORDS_COL),
        where('shareToken', '==', token),
        where('shareEnabled', '==', true),
        limit(1),
      ),
    )
    if (snap.empty) return { record: null, attachments: [] }

    const docSnap = snap.docs[0]
    const record = docDataToRepairRecord({ id: docSnap.id, ...docSnap.data() })
    if (!isShareLinkActive(record)) {
      return { record: null, attachments: [] }
    }

    const evSnap = await getDocs(
      query(collection(firestoreDb, EVIDENCE_COL), where('recordId', '==', record.id)),
    )
    const attachments: DamageAttachment[] = []
    for (const d of evSnap.docs) {
      const m = d.data() as Record<string, unknown>
      let blob = new Blob([], { type: String(m.mimeType || 'image/jpeg') })
      const resolvedUrl = m.remoteUrl ?? m.downloadUrl
      if (typeof resolvedUrl === 'string' && resolvedUrl.startsWith('https://')) {
        try {
          const resp = await fetch(resolvedUrl)
          if (resp.ok) blob = await resp.blob()
        } catch {
          // Preview metadata still renders gracefully
        }
      }
      attachments.push(
        normalizeAttachment({
          id: String(m.id || d.id || generateId()),
          recordId: record.id,
          fileName: String(m.fileName || 'evidence'),
          mimeType: String(m.mimeType || 'image/jpeg'),
          size: Number(m.size ?? blob.size),
          blob,
          phase: m.phase === 'after' ? 'after' : 'before',
          category: (m.category as DamageAttachment['category']) || 'other',
          description: String(m.description || ''),
          uploadedBy: m.uploadedBy === 'shop' ? 'shop' : 'customer',
          storagePath: m.storagePath ? String(m.storagePath) : undefined,
          remoteUrl: typeof resolvedUrl === 'string' ? resolvedUrl : undefined,
          addedAt: String(m.addedAt || new Date().toISOString()),
        }),
      )
    }

    return { record, attachments }
  } catch {
    return { record: null, attachments: [] }
  }
}

export async function submitShopUpdateFirestore(
  token: string,
  payload: {
    repair: RepairDetails
    nextStage?: LifecycleStage
    stageNote?: string
    actorName: string
    shopSignature?: SignatureEntry | null
    replacementParts?: ReplacementPartEntry[]
    warranty?: WarrantyInfo
  },
): Promise<{ success: boolean; updatedRecord?: RepairRecord }> {
  if (!firestoreDb) return { success: false }
  try {
    const { record } = await fetchFirestoreRecordByToken(token)
    if (!record) return { success: false }

    let next: RepairRecord = {
      ...record,
      repair: {
        ...record.repair,
        ...payload.repair,
      },
      replacementParts: payload.replacementParts ?? record.replacementParts,
      warranty: payload.warranty ?? record.warranty,
      signatures: payload.shopSignature
        ? {
            ...record.signatures,
            shop: payload.shopSignature,
          }
        : record.signatures,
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
    next.updatedAt = new Date().toISOString()

    const docRef = doc(firestoreDb, RECORDS_COL, record.id)
    const patch = stripUndefined({
      repair: next.repair,
      lifecycleStage: next.lifecycleStage,
      status: next.status,
      statusHistory: next.statusHistory,
      signatures: next.signatures,
      replacementParts: next.replacementParts,
      warranty: next.warranty,
      lockedAt: next.lockedAt,
      beforeSignedAt: next.beforeSignedAt,
      updatedAt: next.updatedAt,
    })

    await updateDoc(docRef, patch)
    return { success: true, updatedRecord: next }
  } catch {
    return { success: false }
  }
}

export function subscribeFirestoreRecord(
  recordId: string,
  onRecord: (record: RepairRecord) => void,
): () => void {
  if (!firestoreDb || !getCurrentUid()) return () => {}
  const docRef = doc(firestoreDb, RECORDS_COL, recordId)
  const unsub: Unsubscribe = onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) return
      const rec = docDataToRepairRecord({ id: snap.id, ...snap.data() })
      onRecord(rec)
    },
    () => {
      // Permission/offline errors fail quietly so local IndexedDB remains stable
    },
  )
  return unsub
}
