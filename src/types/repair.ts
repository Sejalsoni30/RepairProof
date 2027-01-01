export type Language = 'hi' | 'en'

export type ThemeMode = 'light' | 'dark' | 'system'

export type ResolvedTheme = 'light' | 'dark'

export type RecordStatus = 'draft' | 'before_signed' | 'completed'

export type LifecycleStage =
  | 'repair_created'
  | 'before_completed'
  | 'shop_confirmed'
  | 'in_progress'
  | 'ready_for_pickup'
  | 'after_completed'
  | 'closed'

export type CheckStatus = 'working' | 'problem' | 'unable' | 'skipped' | null

export type ComparisonStatus =
  | 'no_change'
  | 'issue_resolved'
  | 'new_issue_detected'
  | 'unable_to_test'

export type EvidencePhase = 'before' | 'after'

export type EvidenceCategory = 'screen' | 'body' | 'camera' | 'back_panel' | 'port' | 'other'

export type ActorRole = 'customer' | 'shop' | 'system'

export type AccountRole = 'customer' | 'shop'

export interface UserProfile {
  id: string
  fullName: string
  email: string
  phone?: string
  role: AccountRole
  shopName?: string
  shopAddress?: string
  shopCity?: string
  isLocalProfile?: boolean
  createdAt: string
}

export interface SavedDeviceProfile {
  id: string
  nickname: string
  brand: string
  model: string
  androidVersion: string
  ownerName: string
  color?: string
  storageCapacity?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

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

export type DeviceFace = 'front' | 'back'

export interface DamageMarker {
  id: string
  face: DeviceFace
  xPct: number
  yPct: number
  zone: string
  severity: DamageSeverity
  note: string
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
  bodyMapMarkers?: DamageMarker[]
}

export type EstimateItemCategory = 'part' | 'labour' | 'diagnostic' | 'other'

export interface RepairEstimateItem {
  id: string
  description: string
  category: EstimateItemCategory
  qty: number
  unitCost: number
}

export type EstimateApprovalStatus = 'pending' | 'approved' | 'changes_requested' | 'declined'

export type PartOrigin =
  | 'oem_genuine'
  | 'compatible_aftermarket'
  | 'refurbished'
  | 'customer_supplied'

export interface CustomerFeedback {
  rating: number
  pricingTransparent: boolean
  conditionMatched: boolean
  timelyUpdates: boolean
  comment: string
  submittedAt: string
}

export interface WarrantyInfo {
  enabled: boolean
  durationDays: number
  coveredScope: string
  exclusions: string
  providerName: string
  startsAt?: string
  expiresAt?: string
}

export interface ReplacementPartEntry {
  id: string
  partName: string
  origin: PartOrigin
  serialOrBatch: string
  cost: string
  warrantyMonths: number
  installedAt: string
  installedBy: string
  notes: string
}

export interface EstimateApproval {
  status: EstimateApprovalStatus
  respondedAt?: string
  customerNote?: string
}

export interface RepairDetails {
  shopName: string
  technicianName: string
  shopPhone?: string
  shopEmail?: string
  shopAddress?: string
  reportedIssue: string
  proposedRepair: string
  estimatedCost: string
  estimateItems?: RepairEstimateItem[]
  estimateApproval?: EstimateApproval
  expectedCompletionDate?: string
  initialInspectionNotes?: string
  shopDamageObservations?: string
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

export interface StatusHistoryEntry {
  id: string
  stage: LifecycleStage
  note: string
  actor: ActorRole
  actorName: string
  createdAt: string
}

export interface RecordVersionData {
  device: DeviceInfo
  beforeHardware: HardwareChecklistMap
  software: SoftwareSnapshot
  damage: ExistingDamage
  repair: RepairDetails
  signatures: DualSignatures
  afterHardware: HardwareChecklistMap
  afterNotes: string
  afterSignatures?: DualSignatures
  lifecycleStage: LifecycleStage
  beforeSignedAt?: string
  completedAt?: string
}

export interface RecordVersionSnapshot {
  version: number
  archivedAt: string
  reason: string
  actor: ActorRole
  actorName: string
  snapshot: RecordVersionData
}

export interface RepairRecord {
  id: string
  recordCode: string
  isDemo: boolean
  status: RecordStatus
  lifecycleStage: LifecycleStage
  shareToken: string
  shareEnabled: boolean
  shareExpiresAt?: string
  version: number
  lockedAt?: string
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
  statusHistory: StatusHistoryEntry[]
  versions: RecordVersionSnapshot[]
  replacementParts?: ReplacementPartEntry[]
  warranty?: WarrantyInfo
  feedback?: CustomerFeedback
  ownerId?: string
  shopId?: string
}

export interface DamageAttachment {
  id: string
  recordId: string
  fileName: string
  mimeType: string
  mediaType?: 'image' | 'video'
  size: number
  blob: Blob
  phase: EvidencePhase
  category: EvidenceCategory
  description: string
  uploadedBy: 'customer' | 'shop'
  caption?: string
  storagePath?: string
  remoteUrl?: string
  addedAt: string
}

export interface SerializedAttachment {
  id: string
  recordId: string
  fileName: string
  mimeType: string
  size: number
  dataUrl: string
  phase?: EvidencePhase
  category?: EvidenceCategory
  description?: string
  uploadedBy?: 'customer' | 'shop'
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
  issueResolved: number
  newIssueDetected: number
  unableToTest: number
  rows: ComparisonRow[]
}
