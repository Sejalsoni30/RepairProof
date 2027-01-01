import { z } from 'zod'
import { HARDWARE_TEST_IDS } from '../constants/hardwareTests'

export const deviceInfoSchema = z
  .object({
    brand: z.string().trim().min(1, 'REQUIRED_BRAND').max(60),
    model: z.string().trim().min(1, 'REQUIRED_MODEL').max(80),
    androidVersion: z.string().trim().min(1, 'REQUIRED_ANDROID').max(40),
    imeiEnabled: z.boolean(),
    imei: z.string().trim().max(20),
    ownerName: z.string().trim().min(1, 'REQUIRED_OWNER').max(80),
  })
  .superRefine((val, ctx) => {
    if (
      val.imeiEnabled &&
      val.imei.length > 0 &&
      !/^[0-9]{14,17}$/.test(val.imei.replace(/\s+/g, ''))
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['imei'],
        message: 'INVALID_IMEI',
      })
    }
  })

export const checkStatusSchema = z.enum(['working', 'problem', 'unable', 'skipped']).nullable()

export const hardwareCheckEntrySchema = z.object({
  status: checkStatusSchema,
  notes: z.string().max(500),
  skipReason: z.string().max(300),
  measuredValue: z.string().max(80),
  checkedAt: z.string().optional(),
})

const hardwareMapShape = Object.fromEntries(
  HARDWARE_TEST_IDS.map((id) => [id, hardwareCheckEntrySchema]),
) as Record<(typeof HARDWARE_TEST_IDS)[number], typeof hardwareCheckEntrySchema>

export const hardwareChecklistMapSchema = z.object(hardwareMapShape)

export const softwareSnapshotSchema = z.object({
  androidVersion: z.string().trim().max(60),
  storageAvailable: z.string().trim().max(80),
  accessibilityServices: z.string().trim().max(400),
  deviceAdministrators: z.string().trim().max(400),
  notificationAccess: z.string().trim().max(400),
  installedAppsNote: z.string().trim().max(600),
  selfReportedConfirmed: z.boolean(),
})

export const damageItemSchema = z.object({
  present: z.boolean(),
  severity: z.enum(['minor', 'moderate', 'severe']).optional(),
  notes: z.string().max(400),
})

export const damageMarkerSchema = z.object({
  id: z.string(),
  face: z.enum(['front', 'back']),
  xPct: z.number().min(0).max(100),
  yPct: z.number().min(0).max(100),
  zone: z.string().max(80),
  severity: z.enum(['minor', 'moderate', 'severe']),
  note: z.string().max(240),
})

export const existingDamageSchema = z.object({
  screenCracks: damageItemSchema,
  bodyScratches: damageItemSchema,
  cameraDamage: damageItemSchema,
  backPanelDamage: damageItemSchema,
  otherDefects: z.object({
    present: z.boolean(),
    notes: z.string().max(400),
  }),
  additionalNotes: z.string().max(800),
  photoIds: z.array(z.string()),
  bodyMapMarkers: z.array(damageMarkerSchema).optional(),
})

export const repairEstimateItemSchema = z.object({
  id: z.string(),
  description: z.string().max(160),
  category: z.enum(['part', 'labour', 'diagnostic', 'other']),
  qty: z.number().min(1).max(99),
  unitCost: z.number().min(0).max(500000),
})

export const estimateApprovalSchema = z.object({
  status: z.enum(['pending', 'approved', 'changes_requested', 'declined']),
  respondedAt: z.string().optional(),
  customerNote: z.string().max(400).optional(),
})

export const repairDetailsSchema = z.object({
  shopName: z.string().trim().min(1, 'REQUIRED_SHOP').max(100),
  technicianName: z.string().trim().max(80),
  shopPhone: z.string().trim().max(30).optional(),
  shopEmail: z.string().trim().max(120).optional(),
  shopAddress: z.string().trim().max(240).optional(),
  reportedIssue: z.string().trim().min(1, 'REQUIRED_ISSUE').max(500),
  proposedRepair: z.string().trim().min(1, 'REQUIRED_PROPOSED').max(500),
  estimatedCost: z
    .string()
    .trim()
    .max(20)
    .refine((val) => val === '' || /^[0-9]+(\.[0-9]{1,2})?$/.test(val), 'INVALID_COST'),
  estimateItems: z.array(repairEstimateItemSchema).optional(),
  estimateApproval: estimateApprovalSchema.optional(),
  expectedCompletionDate: z.string().trim().max(40).optional(),
  initialInspectionNotes: z.string().trim().max(600).optional(),
  shopDamageObservations: z.string().trim().max(600).optional(),
  customerApprovedWork: z.string().trim().max(500),
  additionalNotes: z.string().trim().max(800),
})

export const signatureEntrySchema = z.object({
  name: z.string().trim().min(1).max(100),
  dataUrl: z.string().min(20),
  confirmed: z.boolean(),
  signedAt: z.string(),
})

export const dualSignaturesSchema = z.object({
  owner: signatureEntrySchema.nullable(),
  shop: signatureEntrySchema.nullable(),
})

export const lifecycleStageSchema = z.enum([
  'repair_created',
  'before_completed',
  'shop_confirmed',
  'in_progress',
  'ready_for_pickup',
  'after_completed',
  'closed',
])

export const customerFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  pricingTransparent: z.boolean(),
  conditionMatched: z.boolean(),
  timelyUpdates: z.boolean(),
  comment: z.string().max(600),
  submittedAt: z.string(),
})

export const warrantyInfoSchema = z.object({
  enabled: z.boolean(),
  durationDays: z.number().int().min(0).max(1825),
  coveredScope: z.string().max(400),
  exclusions: z.string().max(400),
  providerName: z.string().max(120),
  startsAt: z.string().optional(),
  expiresAt: z.string().optional(),
})

export const replacementPartSchema = z.object({
  id: z.string(),
  partName: z.string().max(140),
  origin: z.enum(['oem_genuine', 'compatible_aftermarket', 'refurbished', 'customer_supplied']),
  serialOrBatch: z.string().max(80),
  cost: z.string().max(20),
  warrantyMonths: z.number().int().min(0).max(120),
  installedAt: z.string(),
  installedBy: z.string().max(100),
  notes: z.string().max(300),
})

export const statusHistoryEntrySchema = z.object({
  id: z.string(),
  stage: lifecycleStageSchema,
  note: z.string(),
  actor: z.enum(['customer', 'shop', 'system']),
  actorName: z.string(),
  createdAt: z.string(),
})

// Accepts both legacy v1 backups and upgraded v2 backups cleanly
export const repairRecordSchema = z.object({
  id: z.string().min(1),
  recordCode: z.string().min(1),
  isDemo: z.boolean(),
  status: z.enum(['draft', 'before_signed', 'completed']),
  lifecycleStage: lifecycleStageSchema.optional(),
  shareToken: z.string().optional(),
  shareEnabled: z.boolean().optional(),
  shareExpiresAt: z.string().optional(),
  version: z.number().int().min(1).optional(),
  lockedAt: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  beforeSignedAt: z.string().optional(),
  completedAt: z.string().optional(),
  lastStep: z.number().int().min(1).max(6),
  device: z.object({
    brand: z.string(),
    model: z.string(),
    androidVersion: z.string(),
    imeiEnabled: z.boolean(),
    imei: z.string(),
    ownerName: z.string(),
  }),
  beforeHardware: hardwareChecklistMapSchema,
  software: softwareSnapshotSchema,
  damage: existingDamageSchema,
  repair: z.object({
    shopName: z.string(),
    technicianName: z.string(),
    shopPhone: z.string().optional(),
    shopEmail: z.string().optional(),
    shopAddress: z.string().optional(),
    reportedIssue: z.string(),
    proposedRepair: z.string(),
    estimatedCost: z.string(),
    estimateItems: z.array(repairEstimateItemSchema).optional(),
    estimateApproval: estimateApprovalSchema.optional(),
    expectedCompletionDate: z.string().optional(),
    initialInspectionNotes: z.string().optional(),
    shopDamageObservations: z.string().optional(),
    customerApprovedWork: z.string(),
    additionalNotes: z.string(),
  }),
  signatures: dualSignaturesSchema,
  afterHardware: hardwareChecklistMapSchema,
  afterNotes: z.string(),
  afterSignatures: dualSignaturesSchema.optional(),
  statusHistory: z.array(statusHistoryEntrySchema).optional(),
  versions: z.array(z.any()).optional(),
  replacementParts: z.array(replacementPartSchema).optional(),
  warranty: warrantyInfoSchema.optional(),
  feedback: customerFeedbackSchema.optional(),
})

export const serializedAttachmentSchema = z.object({
  id: z.string().min(1),
  recordId: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  size: z.number().nonnegative(),
  dataUrl: z.string().startsWith('data:'),
  phase: z.enum(['before', 'after']).optional(),
  category: z.enum(['screen', 'body', 'camera', 'back_panel', 'port', 'other']).optional(),
  description: z.string().optional(),
  uploadedBy: z.enum(['customer', 'shop']).optional(),
  caption: z.string().optional(),
  addedAt: z.string(),
})

export const backupPayloadSchema = z.object({
  format: z.literal('repairproof-backup'),
  version: z.literal(1),
  exportedAt: z.string(),
  records: z.array(repairRecordSchema),
  attachments: z.array(serializedAttachmentSchema),
})
