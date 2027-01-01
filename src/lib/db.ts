import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { DamageAttachment, RepairRecord, SavedDeviceProfile } from '../types/repair'
import { isShareLinkActive, normalizeAttachment, normalizeRecord } from './lifecycle'

interface RepairProofDB extends DBSchema {
  records: {
    key: string
    value: RepairRecord
    indexes: {
      'by-updated': string
      'by-status': string
      'by-code': string
    }
  }
  attachments: {
    key: string
    value: DamageAttachment
    indexes: {
      'by-record': string
    }
  }
  devices: {
    key: string
    value: SavedDeviceProfile
    indexes: {
      'by-updated': string
    }
  }
  meta: {
    key: string
    value: { key: string; value: string | boolean }
  }
}

const DB_NAME = 'repairproof-db'
const DB_VERSION = 2

let dbPromise: Promise<IDBPDatabase<RepairProofDB>> | null = null

export function getDB(): Promise<IDBPDatabase<RepairProofDB>> {
  if (!dbPromise) {
    dbPromise = openDB<RepairProofDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('records')) {
          const store = db.createObjectStore('records', { keyPath: 'id' })
          store.createIndex('by-updated', 'updatedAt')
          store.createIndex('by-status', 'status')
          store.createIndex('by-code', 'recordCode')
        }
        if (!db.objectStoreNames.contains('attachments')) {
          const attachStore = db.createObjectStore('attachments', { keyPath: 'id' })
          attachStore.createIndex('by-record', 'recordId')
        }
        if (!db.objectStoreNames.contains('devices')) {
          const deviceStore = db.createObjectStore('devices', { keyPath: 'id' })
          deviceStore.createIndex('by-updated', 'updatedAt')
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' })
        }
      },
    })
  }
  return dbPromise
}

export async function getAllRecords(): Promise<RepairRecord[]> {
  const db = await getDB()
  const records = await db.getAll('records')
  return records
    .map(normalizeRecord)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}

export async function getRecordById(id: string): Promise<RepairRecord | undefined> {
  const db = await getDB()
  const rec = await db.get('records', id)
  return rec ? normalizeRecord(rec) : undefined
}

export async function getRecordByShareTokenLocal(
  token: string,
): Promise<RepairRecord | undefined> {
  const all = await getAllRecords()
  return all.find((r) => r.shareToken === token && isShareLinkActive(r))
}

function notifyRecordsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('repairproof-records-changed'))
  }
}

export async function saveRecord(record: RepairRecord): Promise<RepairRecord> {
  const db = await getDB()
  const updated = normalizeRecord({
    ...record,
    updatedAt: new Date().toISOString(),
  })
  await db.put('records', updated)
  notifyRecordsChanged()
  return updated
}

export async function saveRecordPreserveTimestamp(record: RepairRecord): Promise<RepairRecord> {
  const db = await getDB()
  const normalized = normalizeRecord(record)
  await db.put('records', normalized)
  notifyRecordsChanged()
  return normalized
}

export async function deleteRecordAndAttachments(id: string): Promise<void> {
  const db = await getDB()
  const tx = db.transaction(['records', 'attachments'], 'readwrite')
  const attachIndex = tx.objectStore('attachments').index('by-record')
  const keys = await attachIndex.getAllKeys(id)
  for (const key of keys) {
    await tx.objectStore('attachments').delete(key)
  }
  await tx.objectStore('records').delete(id)
  await tx.done
  notifyRecordsChanged()
}

export async function getAttachmentsByRecord(recordId: string): Promise<DamageAttachment[]> {
  const db = await getDB()
  const items = await db.getAllFromIndex('attachments', 'by-record', recordId)
  return items
    .map(normalizeAttachment)
    .sort((a, b) => new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime())
}

export async function getAllAttachments(): Promise<DamageAttachment[]> {
  const db = await getDB()
  const items = await db.getAll('attachments')
  return items.map(normalizeAttachment)
}

export async function saveAttachment(attachment: DamageAttachment): Promise<void> {
  const db = await getDB()
  await db.put('attachments', normalizeAttachment(attachment))
}

export async function deleteAttachment(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('attachments', id)
}

export async function getAllDevices(): Promise<SavedDeviceProfile[]> {
  const db = await getDB()
  const devices = await db.getAll('devices')
  return devices.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}

export async function getDeviceById(id: string): Promise<SavedDeviceProfile | undefined> {
  const db = await getDB()
  return db.get('devices', id)
}

export async function saveDevice(device: SavedDeviceProfile): Promise<SavedDeviceProfile> {
  const db = await getDB()
  const updated: SavedDeviceProfile = {
    ...device,
    updatedAt: new Date().toISOString(),
  }
  await db.put('devices', updated)
  return updated
}

export async function deleteDevice(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('devices', id)
}

export async function getMeta(key: string): Promise<string | boolean | undefined> {
  const db = await getDB()
  const row = await db.get('meta', key)
  return row?.value
}

export async function setMeta(key: string, value: string | boolean): Promise<void> {
  const db = await getDB()
  await db.put('meta', { key, value })
}

export async function getStorageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return null
  }
  try {
    const est = await navigator.storage.estimate()
    return { usage: est.usage ?? 0, quota: est.quota ?? 0 }
  } catch {
    return null
  }
}

export async function clearAllLocalData(): Promise<void> {
  const db = await getDB()
  const tx = db.transaction(['records', 'attachments', 'devices', 'meta'], 'readwrite')
  await tx.objectStore('records').clear()
  await tx.objectStore('attachments').clear()
  await tx.objectStore('devices').clear()
  await tx.objectStore('meta').clear()
  await tx.done
  notifyRecordsChanged()
}
