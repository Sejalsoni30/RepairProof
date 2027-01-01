import { useCallback, useEffect, useState } from 'react'
import { buildDemoRecords, createNewDraftRecord } from '../constants/demoRecords'
import { useAuth } from '../context/AuthContext'
import {
  deleteRecordAndAttachments,
  getAllRecords,
  saveRecord,
  syncRecordsWithCloud,
} from '../lib/dataService'
import {
  clearAllLocalData,
  getMeta,
  saveRecordPreserveTimestamp,
  setMeta,
} from '../lib/db'
import { generateRecordCode } from '../lib/format'
import type { DeviceInfo, RepairRecord } from '../types/repair'

async function loadAndSyncRecords(
  uid?: string,
  role?: 'customer' | 'shop',
): Promise<RepairRecord[]> {
  const initialized = await getMeta('demoInitialized')
  let list = await getAllRecords()

  if (!initialized && list.length === 0) {
    const demos = buildDemoRecords()
    for (const d of demos) {
      await saveRecordPreserveTimestamp(d)
    }
    await setMeta('demoInitialized', true)
    list = await getAllRecords()
  }

  if (uid) {
    list = await syncRecordsWithCloud(uid, role)
  }

  return list
}

export function useRecords() {
  const { user, profile } = useAuth()
  const [records, setRecords] = useState<RepairRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const uid = user?.id
  const role = profile?.role

  const refresh = useCallback(async () => {
    try {
      setError(null)
      const list = await loadAndSyncRecords(uid, role)
      setRecords(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load records')
    } finally {
      setLoading(false)
    }
  }, [uid, role])

  useEffect(() => {
    let cancelled = false
    loadAndSyncRecords(uid, role)
      .then((list) => {
        if (!cancelled) {
          setError(null)
          setRecords(list)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load records')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [uid, role])

  const createDraft = useCallback(
    async (initialDevice?: Partial<DeviceInfo>): Promise<RepairRecord> => {
      const existing = await getAllRecords()
      const code = generateRecordCode(existing.map((r) => r.recordCode))
      const baseDraft = createNewDraftRecord(code)
      const draft: RepairRecord = {
        ...baseDraft,
        ownerId: uid,
        device: initialDevice
          ? {
              ...baseDraft.device,
              ...initialDevice,
            }
          : baseDraft.device,
      }
      await saveRecordPreserveTimestamp(draft)
      if (uid) {
        await saveRecord(draft)
      }
      await refresh()
      return draft
    },
    [refresh, uid],
  )

  const updateRecord = useCallback(async (record: RepairRecord): Promise<RepairRecord> => {
    const saved = await saveRecord(record)
    setRecords((prev) => {
      const others = prev.filter((r) => r.id !== saved.id)
      return [saved, ...others].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
    })
    return saved
  }, [])

  const removeRecord = useCallback(async (id: string): Promise<void> => {
    await deleteRecordAndAttachments(id)
    setRecords((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const loadDemoSamples = useCallback(async (): Promise<void> => {
    const demos = buildDemoRecords()
    for (const d of demos) {
      await saveRecordPreserveTimestamp(d)
    }
    await setMeta('demoInitialized', true)
    await refresh()
  }, [refresh])

  const clearEverything = useCallback(async (): Promise<void> => {
    await clearAllLocalData()
    await setMeta('demoInitialized', true)
    setRecords([])
  }, [])

  return {
    records,
    loading,
    error,
    refresh,
    createDraft,
    updateRecord,
    removeRecord,
    loadDemoSamples,
    clearEverything,
  }
}
