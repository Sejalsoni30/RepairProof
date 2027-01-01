import { generateId } from '../lib/format'
import { generateShareToken } from '../lib/lifecycle'
import type { RepairRecord } from '../types/repair'
import { createEmptyHardwareMap } from './hardwareTests'

function createCanvasSignaturePng(labelText: string, variant: 'owner' | 'shop'): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 140
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = variant === 'owner' ? '#111827' : '#059669'
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  ctx.beginPath()
  if (variant === 'owner') {
    ctx.moveTo(42, 92)
    ctx.bezierCurveTo(60, 32, 85, 36, 92, 84)
    ctx.bezierCurveTo(100, 108, 128, 48, 148, 72)
    ctx.bezierCurveTo(162, 90, 185, 58, 212, 74)
    ctx.bezierCurveTo(234, 86, 260, 62, 290, 76)
    ctx.moveTo(56, 108)
    ctx.bezierCurveTo(130, 96, 220, 92, 316, 102)
  } else {
    ctx.moveTo(48, 86)
    ctx.bezierCurveTo(72, 28, 102, 108, 132, 56)
    ctx.bezierCurveTo(156, 20, 172, 98, 214, 72)
    ctx.bezierCurveTo(240, 56, 268, 92, 304, 68)
    ctx.moveTo(320, 82)
    ctx.lineTo(395, 74)
  }
  ctx.stroke()

  ctx.fillStyle = '#64748B'
  ctx.font = '14px Inter, sans-serif'
  ctx.fillText(`Demo sample: ${labelText}`, 24, 128)

  return canvas.toDataURL('image/png')
}

export function createNewDraftRecord(recordCode: string): RepairRecord {
  const now = new Date().toISOString()
  const id = generateId()

  return {
    id,
    recordCode,
    isDemo: false,
    status: 'draft',
    lifecycleStage: 'repair_created',
    shareToken: generateShareToken(),
    shareEnabled: true,
    version: 1,
    createdAt: now,
    updatedAt: now,
    lastStep: 1,
    device: {
      brand: '',
      model: '',
      androidVersion: '',
      imeiEnabled: false,
      imei: '',
      ownerName: '',
    },
    beforeHardware: createEmptyHardwareMap(),
    software: {
      androidVersion: '',
      storageAvailable: '',
      accessibilityServices: '',
      deviceAdministrators: '',
      notificationAccess: '',
      installedAppsNote: '',
      selfReportedConfirmed: false,
    },
    damage: {
      screenCracks: { present: false, severity: 'minor', notes: '' },
      bodyScratches: { present: false, severity: 'minor', notes: '' },
      cameraDamage: { present: false, severity: 'minor', notes: '' },
      backPanelDamage: { present: false, severity: 'minor', notes: '' },
      otherDefects: { present: false, notes: '' },
      additionalNotes: '',
      photoIds: [],
    },
    repair: {
      shopName: '',
      technicianName: '',
      shopPhone: '',
      shopEmail: '',
      shopAddress: '',
      reportedIssue: '',
      proposedRepair: '',
      estimatedCost: '',
      expectedCompletionDate: '',
      initialInspectionNotes: '',
      shopDamageObservations: '',
      customerApprovedWork: '',
      additionalNotes: '',
    },
    signatures: {
      owner: null,
      shop: null,
    },
    afterHardware: createEmptyHardwareMap(),
    afterNotes: '',
    statusHistory: [
      {
        id: generateId(),
        stage: 'repair_created',
        note: 'Repair record created',
        actor: 'customer',
        actorName: 'Customer',
        createdAt: now,
      },
    ],
    versions: [],
  }
}

export function buildDemoRecords(): RepairRecord[] {
  const now = Date.now()
  const fourHoursAgo = new Date(now - 4 * 60 * 60 * 1000).toISOString()
  const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000).toISOString()
  const oneHourAgo = new Date(now - 1 * 60 * 60 * 1000).toISOString()
  const threeDaysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString()
  const twoDaysAgo = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString()
  const tomorrow = new Date(now + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  const ownerSig1 = createCanvasSignaturePng('Aarav Mehta', 'owner')
  const shopSig1 = createCanvasSignaturePng('Bharat Mobile Care', 'shop')
  const ownerSig2 = createCanvasSignaturePng('Priya Sharma', 'owner')
  const shopSig2 = createCanvasSignaturePng('Metro Phone Clinic', 'shop')

  const demo1Before = createEmptyHardwareMap()
  demo1Before.screen_touch = { status: 'working', notes: 'All corners responsive', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.display_colors = { status: 'working', notes: 'No lines or tint visible', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.front_camera = { status: 'working', notes: 'Clear preview', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.rear_camera = { status: 'working', notes: 'Auto-focus working', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.microphone = { status: 'working', notes: 'Voice recording clear', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.speaker = { status: 'working', notes: 'Ringtone clear', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.vibration = { status: 'working', notes: 'Normal haptic tap', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.volume_buttons = { status: 'working', notes: 'Both buttons click smoothly', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.power_button = { status: 'working', notes: 'Lock/wake normal', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.charging = { status: 'problem', notes: 'Cable needs tilting to start charging', skipReason: '', measuredValue: '', checkedAt: fourHoursAgo }
  demo1Before.battery_level = { status: 'working', notes: 'Checked on status bar', skipReason: '', measuredValue: '54%', checkedAt: fourHoursAgo }
  demo1Before.battery_temperature = { status: 'working', notes: 'Feels normal to touch', skipReason: '', measuredValue: 'Normal', checkedAt: fourHoursAgo }

  const demo2Before = createEmptyHardwareMap()
  demo2Before.screen_touch = { status: 'problem', notes: 'Right edge touch intermittently unresponsive', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.display_colors = { status: 'problem', notes: 'Small green line near bottom edge', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.front_camera = { status: 'working', notes: 'Clear', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.rear_camera = { status: 'working', notes: 'Focus OK', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.microphone = { status: 'working', notes: 'Clear voice memo', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.speaker = { status: 'working', notes: 'Normal volume', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.vibration = { status: 'working', notes: 'OK', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.volume_buttons = { status: 'working', notes: 'OK', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.power_button = { status: 'working', notes: 'OK', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.charging = { status: 'working', notes: 'Fast charging icon visible', skipReason: '', measuredValue: '', checkedAt: threeDaysAgo }
  demo2Before.battery_level = { status: 'working', notes: 'Observed on screen', skipReason: '', measuredValue: '71%', checkedAt: threeDaysAgo }
  demo2Before.battery_temperature = { status: 'unable', notes: 'Not assessed before handover', skipReason: 'Customer in a hurry', measuredValue: '', checkedAt: threeDaysAgo }

  const demo2After = createEmptyHardwareMap()
  demo2After.screen_touch = { status: 'working', notes: 'Full screen responsive after replacement', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.display_colors = { status: 'working', notes: 'Uniform colors, no lines', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.front_camera = { status: 'working', notes: 'Clear', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.rear_camera = { status: 'working', notes: 'Focus OK', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.microphone = { status: 'working', notes: 'Clear', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.speaker = { status: 'working', notes: 'Normal volume', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.vibration = { status: 'working', notes: 'OK', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.volume_buttons = { status: 'working', notes: 'OK', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.power_button = { status: 'working', notes: 'OK', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.charging = { status: 'working', notes: 'Charging icon visible', skipReason: '', measuredValue: '', checkedAt: twoDaysAgo }
  demo2After.battery_level = { status: 'working', notes: 'Observed after handover', skipReason: '', measuredValue: '64%', checkedAt: twoDaysAgo }
  demo2After.battery_temperature = { status: 'working', notes: 'Feels normal to touch', skipReason: '', measuredValue: 'Normal', checkedAt: twoDaysAgo }

  return [
    {
      id: 'demo-record-1001',
      recordCode: 'RP-DEMO-1001',
      isDemo: true,
      status: 'before_signed',
      lifecycleStage: 'in_progress',
      shareToken: 'demo-shop-invite-1001',
      shareEnabled: true,
      version: 1,
      lockedAt: twoHoursAgo,
      createdAt: fourHoursAgo,
      updatedAt: oneHourAgo,
      beforeSignedAt: twoHoursAgo,
      lastStep: 6,
      device: {
        brand: 'Redmi',
        model: 'Note 12 Pro 5G',
        androidVersion: 'Android 14',
        imeiEnabled: false,
        imei: '',
        ownerName: 'Aarav Mehta (Demo)',
      },
      beforeHardware: demo1Before,
      software: {
        androidVersion: 'Android 14 (HyperOS)',
        storageAvailable: '46 GB / 128 GB',
        accessibilityServices: 'None reported',
        deviceAdministrators: 'Find My Device only (user-declared)',
        notificationAccess: 'Not checked',
        installedAppsNote: 'Customer chose not to list apps',
        selfReportedConfirmed: true,
      },
      damage: {
        screenCracks: { present: false, severity: 'minor', notes: '' },
        bodyScratches: { present: true, severity: 'minor', notes: 'Light frame scuffs near charging port' },
        cameraDamage: { present: false, severity: 'minor', notes: '' },
        backPanelDamage: { present: false, severity: 'minor', notes: '' },
        otherDefects: { present: false, notes: '' },
        additionalNotes: 'Sample demo record ready for Shop Portal updates and After Repair comparison.',
        photoIds: [],
      },
      repair: {
        shopName: 'Bharat Mobile Care (Demo Shop)',
        technicianName: 'Ramesh Verma',
        shopPhone: '+91 98000 00001 (Demo)',
        shopEmail: 'demo-shop@example.invalid',
        shopAddress: 'MG Road, Sector 14 (Demo)',
        reportedIssue: 'Charging port loose — intermittent charging',
        proposedRepair: 'Inspect and replace USB-C charging sub-board',
        estimatedCost: '850',
        expectedCompletionDate: tomorrow,
        initialInspectionNotes: 'USB-C pin wobbles slightly; display and cameras verified normal.',
        shopDamageObservations: 'Minor scuff near bottom frame matches customer note.',
        customerApprovedWork: 'USB-C port replacement only',
        additionalNotes: 'Demo record only. Confirm final price before replacing extra parts.',
      },
      signatures: {
        owner: {
          name: 'Aarav Mehta (Demo)',
          dataUrl: ownerSig1,
          confirmed: true,
          signedAt: twoHoursAgo,
        },
        shop: {
          name: 'Bharat Mobile Care (Demo Shop)',
          dataUrl: shopSig1,
          confirmed: true,
          signedAt: twoHoursAgo,
        },
      },
      afterHardware: createEmptyHardwareMap(),
      afterNotes: '',
      statusHistory: [
        { id: 'dh-1', stage: 'repair_created', note: 'Demo repair record created', actor: 'customer', actorName: 'Aarav Mehta (Demo)', createdAt: fourHoursAgo },
        { id: 'dh-2', stage: 'before_completed', note: '12-point before-repair inspection logged', actor: 'customer', actorName: 'Aarav Mehta (Demo)', createdAt: fourHoursAgo },
        { id: 'dh-3', stage: 'shop_confirmed', note: 'Shop confirmed handover & estimate (INR 850)', actor: 'shop', actorName: 'Ramesh Verma', createdAt: twoHoursAgo },
        { id: 'dh-4', stage: 'in_progress', note: 'Replacement USB-C sub-board inspection in progress', actor: 'shop', actorName: 'Ramesh Verma', createdAt: oneHourAgo },
      ],
      versions: [],
    },
    {
      id: 'demo-record-1002',
      recordCode: 'RP-DEMO-1002',
      isDemo: true,
      status: 'completed',
      lifecycleStage: 'closed',
      shareToken: 'demo-shop-invite-1002',
      shareEnabled: true,
      version: 1,
      lockedAt: threeDaysAgo,
      createdAt: threeDaysAgo,
      updatedAt: twoDaysAgo,
      beforeSignedAt: threeDaysAgo,
      completedAt: twoDaysAgo,
      lastStep: 6,
      device: {
        brand: 'Samsung',
        model: 'Galaxy A54 5G',
        androidVersion: 'Android 14',
        imeiEnabled: false,
        imei: '',
        ownerName: 'Priya Sharma (Demo)',
      },
      beforeHardware: demo2Before,
      software: {
        androidVersion: 'Android 14 (One UI 6.1)',
        storageAvailable: '62 GB / 128 GB',
        accessibilityServices: 'None reported',
        deviceAdministrators: 'None reported',
        notificationAccess: 'Not checked',
        installedAppsNote: 'Standard personal apps (not listed)',
        selfReportedConfirmed: true,
      },
      damage: {
        screenCracks: { present: true, severity: 'moderate', notes: 'Hairline crack from bottom-right corner' },
        bodyScratches: { present: false, severity: 'minor', notes: '' },
        cameraDamage: { present: false, severity: 'minor', notes: '' },
        backPanelDamage: { present: false, severity: 'minor', notes: '' },
        otherDefects: { present: false, notes: '' },
        additionalNotes: 'Sample completed demo record showing neutral before/after comparison.',
        photoIds: [],
      },
      repair: {
        shopName: 'Metro Phone Clinic (Demo Shop)',
        technicianName: 'Vikram Patel',
        shopPhone: '+91 98000 00002 (Demo)',
        shopEmail: '',
        shopAddress: 'Station Road (Demo)',
        reportedIssue: 'Cracked screen with green line and touch gap',
        proposedRepair: 'Display assembly replacement',
        estimatedCost: '4200',
        expectedCompletionDate: twoDaysAgo.slice(0, 10),
        initialInspectionNotes: 'Right-edge touch intermittent; green line confirmed.',
        shopDamageObservations: 'Hairline crack bottom-right; frame clean.',
        customerApprovedWork: 'Replace display assembly only',
        additionalNotes: 'Demo sample record — no real repair transaction.',
      },
      signatures: {
        owner: {
          name: 'Priya Sharma (Demo)',
          dataUrl: ownerSig2,
          confirmed: true,
          signedAt: threeDaysAgo,
        },
        shop: {
          name: 'Metro Phone Clinic (Demo Shop)',
          dataUrl: shopSig2,
          confirmed: true,
          signedAt: threeDaysAgo,
        },
      },
      afterHardware: demo2After,
      afterNotes: 'Sample note: Display and touch checks changed from problem to working normally after replacement. Battery temperature was not checked before handover, so it is marked unable to test.',
      afterSignatures: {
        owner: {
          name: 'Priya Sharma (Demo)',
          dataUrl: ownerSig2,
          confirmed: true,
          signedAt: twoDaysAgo,
        },
        shop: {
          name: 'Metro Phone Clinic (Demo Shop)',
          dataUrl: shopSig2,
          confirmed: true,
          signedAt: twoDaysAgo,
        },
      },
      statusHistory: [
        { id: 'dh-21', stage: 'repair_created', note: 'Demo repair record created', actor: 'customer', actorName: 'Priya Sharma (Demo)', createdAt: threeDaysAgo },
        { id: 'dh-22', stage: 'before_completed', note: 'Before-repair inspection completed', actor: 'customer', actorName: 'Priya Sharma (Demo)', createdAt: threeDaysAgo },
        { id: 'dh-23', stage: 'shop_confirmed', note: 'Shop acknowledged condition and estimate', actor: 'shop', actorName: 'Vikram Patel', createdAt: threeDaysAgo },
        { id: 'dh-24', stage: 'ready_for_pickup', note: 'Display replacement completed, ready for check', actor: 'shop', actorName: 'Vikram Patel', createdAt: twoDaysAgo },
        { id: 'dh-25', stage: 'after_completed', note: 'After-repair checks compared neutrally', actor: 'customer', actorName: 'Priya Sharma (Demo)', createdAt: twoDaysAgo },
        { id: 'dh-26', stage: 'closed', note: 'Both parties acknowledged and closed record', actor: 'system', actorName: 'RepairProof', createdAt: twoDaysAgo },
      ],
      versions: [],
    },
  ]
}
