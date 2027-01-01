export type Language = 'hi' | 'en'

export type RecordStatus = 'draft' | 'before_signed' | 'completed'

export type CheckStatus = 'working' | 'problem' | 'unable' | 'skipped' | null

export type ComparisonStatus =
  | 'no_change'
  | 'changed'
  | 'was_ok_now_problem'
  | 'unable_to_check'

export type HardwareTestId =
  | 'screen_touch'
  | 'display_colors'
  | 'front_camera'
  | 'rear_camera'
  | 'microphone'
  | 'speaker'
  | 'vibration'
  | 'volume_buttons'
  | 'power_button'
  | 'charging'
  | 'battery_level'
  | 'battery_temperature'

export type DamageSeverity = 'minor' | 'moderate' | 'severe'

export interface DeviceInfo {
  brand: string
  model: string
  androidVersion: string
  imeiEnabled: boolean
  imei: string
  ownerName: string
}

export interface HardwareCheckEntry {
  status: CheckStatus
  notes: string
  skipReason: string
  measuredValue: string
  checkedAt?: string
}

export type HardwareChecklistMap = Record<HardwareTestId, HardwareCheckEntry>

export interface SoftwareSnapshot {
  androidVersion: string
  storageAvailable: string
  accessibilityServices: string
  deviceAdministrators: string
  notificationAccess: string
  installedAppsNote: string
  selfReportedConfirmed: boolean
}

export interface DamageItem {
  present: boolean
  severity?: DamageSeverity
  notes: string
}

export interface ExistingDamage {
  screenCracks: DamageItem
  bodyScratches: DamageItem
  cameraDamage: DamageItem
  backPanelDamage: DamageItem
  otherDefects: {
    present: boolean
    notes: string
  }
  additionalNotes: string
  photoIds: string[]
}

export interface RepairDetails {
  shopName: string
  technicianName: string
  reportedIssue: string
  proposedRepair: string
  estimatedCost: string
  customerApprovedWork: string
  additionalNotes: string
}

export interface SignatureEntry {
  name: string
  dataUrl: string
  confirmed: boolean
  signedAt: string
}

export interface DualSignatures {
  owner: SignatureEntry | null
  shop: SignatureEntry | null
}

export interface RepairRecord {
  id: string
  recordCode: string
  isDemo: boolean
  status: RecordStatus
  createdAt: string
  updatedAt: string
  beforeSignedAt?: string
  completedAt?: string
  lastStep: number
  device: DeviceInfo
  beforeHardware: HardwareChecklistMap
  software: SoftwareSnapshot
  damage: ExistingDamage
  repair: RepairDetails
  signatures: DualSignatures
  afterHardware: HardwareChecklistMap
  afterNotes: string
  afterSignatures?: DualSignatures
}

export interface DamageAttachment {
  id: string
  recordId: string
  fileName: string
  mimeType: string
  size: number
  blob: Blob
  caption?: string
  addedAt: string
}

export interface SerializedAttachment {
  id: string
  recordId: string
  fileName: string
  mimeType: string
  size: number
  dataUrl: string
  caption?: string
  addedAt: string
}

export interface BackupPayload {
  format: 'repairproof-backup'
  version: 1
  exportedAt: string
  records: RepairRecord[]
  attachments: SerializedAttachment[]
}

export interface ComparisonRow {
  testId: HardwareTestId
  before: HardwareCheckEntry
  after: HardwareCheckEntry
  result: ComparisonStatus
}

export interface ComparisonSummary {
  total: number
  noChange: number
  changed: number
  wasOkNowProblem: number
  unableToCheck: number
  rows: ComparisonRow[]
}
