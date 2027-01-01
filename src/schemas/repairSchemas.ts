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
    if (val.imeiEnabled && val.imei.length > 0 && !/^[0-9]{14,17}$/.test(val.imei.replace(/\s+/g, ''))) {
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
})

export const repairDetailsSchema = z.object({
  shopName: z.string().trim().min(1, 'REQUIRED_SHOP').max(100),
  technicianName: z.string().trim().max(80),
  reportedIssue: z.string().trim().min(1, 'REQUIRED_ISSUE').max(500),
  proposedRepair: z.string().trim().min(1, 'REQUIRED_PROPOSED').max(500),
  estimatedCost: z
    .string()
    .trim()
    .max(20)
    .refine((val) => val === '' || /^[0-9]+(\.[0-9]{1,2})?$/.test(val), 'INVALID_COST'),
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

export const repairRecordSchema = z.object({
  id: z.string().min(1),
  recordCode: z.string().min(1),
  isDemo: z.boolean(),
  status: z.enum(['draft', 'before_signed', 'completed']),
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
    reportedIssue: z.string(),
    proposedRepair: z.string(),
    estimatedCost: z.string(),
    customerApprovedWork: z.string(),
    additionalNotes: z.string(),
  }),
  signatures: dualSignaturesSchema,
  afterHardware: hardwareChecklistMapSchema,
  afterNotes: z.string(),
  afterSignatures: dualSignaturesSchema.optional(),
})

export const serializedAttachmentSchema = z.object({
  id: z.string().min(1),
  recordId: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  size: z.number().nonnegative(),
  dataUrl: z.string().startsWith('data:'),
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
