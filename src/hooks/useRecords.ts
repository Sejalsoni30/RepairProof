import { useCallback, useEffect, useState } from 'react'
import { buildDemoRecords, createNewDraftRecord } from '../constants/demoRecords'
import {
  clearAllLocalData,
  deleteRecordAndAttachments,
  getAllRecords,
  getMeta,
  saveRecord,
  saveRecordPreserveTimestamp,
  setMeta,
} from '../lib/db'
import { generateRecordCode } from '../lib/format'
import type { DeviceInfo, RepairRecord } from '../types/repair'

async function loadLocalRecordsFromDb(): Promise<RepairRecord[]> {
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

  return list
}

export function useRecords() {
  const [records, setRecords] = useState<RepairRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setError(null)
      const list = await loadLocalRecordsFromDb()
      setRecords(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load local records')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    loadLocalRecordsFromDb()
      .then((list) => {
        if (!cancelled) {
          setError(null)
          setRecords(list)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load local records')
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
  }, [])

  const createDraft = useCallback(
    async (initialDevice?: Partial<DeviceInfo>): Promise<RepairRecord> => {
      const existing = await getAllRecords()
      const code = generateRecordCode(existing.map((r) => r.recordCode))
      const baseDraft = createNewDraftRecord(code)
      const draft: RepairRecord = initialDevice
        ? {
            ...baseDraft,
            device: {
              ...baseDraft.device,
              ...initialDevice,
            },
          }
        : baseDraft
      await saveRecordPreserveTimestamp(draft)
      await refresh()
      return draft
    },
    [refresh],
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
