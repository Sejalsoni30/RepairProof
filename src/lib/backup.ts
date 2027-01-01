import { backupPayloadSchema } from '../schemas/repairSchemas'
import type { BackupPayload, DamageAttachment, RepairRecord, SerializedAttachment } from '../types/repair'
import { getAllAttachments, getAllRecords, saveAttachment, saveRecordPreserveTimestamp } from './db'
import { blobToDataUrl, dataUrlToBlob } from './imageUtils'
import { normalizeAttachment, normalizeRecord } from './lifecycle'

export async function buildBackupPayload(singleRecord?: RepairRecord): Promise<BackupPayload> {
  const allRecords = singleRecord ? [singleRecord] : await getAllRecords()
  const allAttachments = await getAllAttachments()
  const recordIds = new Set(allRecords.map((r) => r.id))
  const relevantAttachments = allAttachments.filter((a) => recordIds.has(a.recordId))

  const serializedAttachments: SerializedAttachment[] = await Promise.all(
    relevantAttachments.map(async (att) => ({
      id: att.id,
      recordId: att.recordId,
      fileName: att.fileName,
      mimeType: att.mimeType,
      size: att.size,
      dataUrl: await blobToDataUrl(att.blob),
      phase: att.phase,
      category: att.category,
      description: att.description,
      uploadedBy: att.uploadedBy,
      caption: att.caption,
      addedAt: att.addedAt,
    })),
  )

  return {
    format: 'repairproof-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    records: allRecords,
    attachments: serializedAttachments,
  }
}

export async function downloadBackupJson(singleRecord?: RepairRecord): Promise<{
  recordCount: number
  attachmentCount: number
  fileName: string
}> {
  const payload = await buildBackupPayload(singleRecord)
  const json = JSON.stringify(payload, null, 2)
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const dateStamp = new Date().toISOString().slice(0, 10)
  const fileName = singleRecord
    ? `repairproof-${singleRecord.recordCode}-${dateStamp}.json`
    : `repairproof-backup-${dateStamp}.json`

  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)

  return {
    recordCount: payload.records.length,
    attachmentCount: payload.attachments.length,
    fileName,
  }
}

export interface ImportResult {
  importedRecords: number
  importedAttachments: number
  skippedInvalid: boolean
}

export async function importBackupFromFile(file: File): Promise<ImportResult> {
  if (file.size > 50 * 1024 * 1024) {
    throw new Error('BACKUP_TOO_LARGE')
  }

  let parsed: unknown
  try {
    const text = await file.text()
    parsed = JSON.parse(text)
  } catch {
    throw new Error('INVALID_JSON')
  }

  const result = backupPayloadSchema.safeParse(parsed)
  if (!result.success) {
    throw new Error('INVALID_BACKUP_SCHEMA')
  }

  const payload = result.data
  let importedRecords = 0
  let importedAttachments = 0

  for (const record of payload.records) {
    await saveRecordPreserveTimestamp(normalizeRecord(record as RepairRecord))
    importedRecords += 1
  }

  for (const att of payload.attachments) {
    try {
      const blob = await dataUrlToBlob(att.dataUrl)
      const hydrated: DamageAttachment = normalizeAttachment({
        id: att.id,
        recordId: att.recordId,
        fileName: att.fileName,
        mimeType: att.mimeType,
        size: att.size,
        blob,
        phase: att.phase ?? 'before',
        category: att.category ?? 'other',
        description: att.description ?? att.caption ?? '',
        uploadedBy: att.uploadedBy ?? 'customer',
        caption: att.caption,
        addedAt: att.addedAt,
      })
      await saveAttachment(hydrated)
      importedAttachments += 1
    } catch {
      // Skip corrupted attachment cleanly while keeping valid records
    }
  }

  return {
    importedRecords,
    importedAttachments,
    skippedInvalid: false,
  }
}
