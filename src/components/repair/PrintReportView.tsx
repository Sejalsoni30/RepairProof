import { HARDWARE_TESTS } from '../../constants/hardwareTests'
import { useLanguage } from '../../i18n/LanguageContext'
import { buildComparisonSummary } from '../../lib/comparison'
import { formatBytes, formatDateTime, formatINR, maskImei } from '../../lib/format'
import type { DamageAttachment, RepairRecord } from '../../types/repair'

interface PrintReportViewProps {
  record: RepairRecord
  photoPreviews: Record<string, string>
  videoAttachments?: DamageAttachment[]
}

export function PrintReportView({ record, photoPreviews, videoAttachments = [] }: PrintReportViewProps) {
  const { lang, t } = useLanguage()
  const hasAfter = Object.values(record.afterHardware).some((e) => e.status !== null)
  const summary = buildComparisonSummary(record.beforeHardware, record.afterHardware)
  const photoEntries = Object.entries(photoPreviews)

  return (
    <div className="print-only mx-auto max-w-[210mm] bg-white p-2 text-[#111827]">
      {/* Header */}
      <div className="flex items-start justify-between rounded-xl bg-[#111827] p-5 text-white">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">RepairProof</h1>
          <p className="mt-0.5 text-xs text-gray-300">{t.brand.tagline}</p>
          <p className="mt-1 text-[11px] font-semibold text-[#34D399]">
            {t.common.userReportedBadge}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] tracking-wider text-gray-400 uppercase">{t.common.recordId}</p>
          <p className="font-mono text-lg font-bold">{record.recordCode}</p>
          <p className="text-[11px] font-semibold text-[#34D399]">
            {t.status[record.status]} {record.isDemo ? `• ${t.common.demoBadge}` : ''}
          </p>
        </div>
      </div>

      {/* Timestamps */}
      <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg border border-slate-200 p-2.5 text-[11px]">
        <div>
          <span className="block text-[9px] text-slate-500 uppercase">{t.common.createdAt}</span>
          <strong>{formatDateTime(record.createdAt, lang)}</strong>
        </div>
        <div>
          <span className="block text-[9px] text-slate-500 uppercase">{t.common.beforeSignedAt}</span>
          <strong>{formatDateTime(record.beforeSignedAt, lang)}</strong>
        </div>
        <div>
          <span className="block text-[9px] text-slate-500 uppercase">{t.common.completedAt}</span>
          <strong>{formatDateTime(record.completedAt, lang)}</strong>
        </div>
        <div>
          <span className="block text-[9px] text-slate-500 uppercase">{t.common.updatedAt}</span>
          <strong>{formatDateTime(record.updatedAt, lang)}</strong>
        </div>
      </div>

      {/* Device Info */}
      <section className="print-avoid-break mt-4">
        <h2 className="mb-1.5 border-b border-gray-300 pb-1 text-xs font-bold text-[#111827] uppercase">
          1. {t.wizard.review.deviceSummary}
        </h2>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <span className="text-slate-500">{t.wizard.device.brand}: </span>
            <strong>{record.device.brand || '—'}</strong>
          </div>
          <div>
            <span className="text-slate-500">{t.wizard.device.model}: </span>
            <strong>{record.device.model || '—'}</strong>
          </div>
          <div>
            <span className="text-slate-500">{t.wizard.device.androidVersion}: </span>
            <strong>{record.device.androidVersion || '—'}</strong>
          </div>
          <div>
            <span className="text-slate-500">{t.wizard.device.ownerName}: </span>
            <strong>{record.device.ownerName || '—'}</strong>
          </div>
          <div className="col-span-2">
            <span className="text-slate-500">IMEI: </span>
            <strong>
              {record.device.imeiEnabled && record.device.imei
                ? maskImei(record.device.imei)
                : t.common.noneReported}
            </strong>
          </div>
        </div>
      </section>

      {/* Hardware Table */}
      <section className="mt-4">
        <h2 className="mb-1.5 border-b border-gray-300 pb-1 text-xs font-bold text-[#111827] uppercase">
          2. {t.detail.beforeSectionTitle} {hasAfter ? `/ ${t.detail.comparisonSectionTitle}` : ''}
        </h2>
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-[#F8FAFC] text-left text-[#111827]">
              <th className="border border-slate-300 px-2 py-1">{t.after.colCheck}</th>
              <th className="border border-slate-300 px-2 py-1">{t.after.colBefore}</th>
              {hasAfter && <th className="border border-slate-300 px-2 py-1">{t.after.colAfter}</th>}
              {hasAfter && <th className="border border-slate-300 px-2 py-1">{t.after.colDiff}</th>}
              <th className="border border-slate-300 px-2 py-1">{t.after.colNotes}</th>
            </tr>
          </thead>
          <tbody>
            {HARDWARE_TESTS.map((test, idx) => {
              const row = summary.rows[idx]
              return (
                <tr key={test.id}>
                  <td className="border border-slate-300 px-2 py-1 font-semibold">
                    {lang === 'hi' ? test.hi.label : test.en.label}
                  </td>
                  <td className="border border-slate-300 px-2 py-1">
                    {row.before.status ? t.checkStatus[row.before.status] : t.checkStatus.pending}
                    {row.before.measuredValue ? ` (${row.before.measuredValue})` : ''}
                  </td>
                  {hasAfter && (
                    <td className="border border-slate-300 px-2 py-1">
                      {row.after.status ? t.checkStatus[row.after.status] : t.checkStatus.pending}
                      {row.after.measuredValue ? ` (${row.after.measuredValue})` : ''}
                    </td>
                  )}
                  {hasAfter && (
                    <td className="border border-slate-300 px-2 py-1 font-semibold">
                      {t.comparison[row.result]}
                    </td>
                  )}
                  <td className="border border-slate-300 px-2 py-1">
                    {[row.before.notes || row.before.skipReason, row.after.notes || row.after.skipReason]
                      .filter(Boolean)
                      .join(' | ') || '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      {/* Damage & Repair Details */}
      <section className="print-avoid-break mt-4 grid grid-cols-2 gap-4 text-[11px]">
        <div>
          <h2 className="mb-1.5 border-b border-gray-300 pb-1 text-xs font-bold text-[#111827] uppercase">
            3. {t.detail.damageSectionTitle}
          </h2>
          <ul className="space-y-1">
            <li>
              <strong>{t.wizard.damage.screenCracks}:</strong>{' '}
              {record.damage.screenCracks.present
                ? `${t.common.present} — ${record.damage.screenCracks.notes}`
                : t.common.no}
            </li>
            <li>
              <strong>{t.wizard.damage.bodyScratches}:</strong>{' '}
              {record.damage.bodyScratches.present
                ? `${t.common.present} — ${record.damage.bodyScratches.notes}`
                : t.common.no}
            </li>
            <li>
              <strong>{t.wizard.damage.cameraDamage}:</strong>{' '}
              {record.damage.cameraDamage.present
                ? `${t.common.present} — ${record.damage.cameraDamage.notes}`
                : t.common.no}
            </li>
            <li>
              <strong>{t.wizard.damage.backPanelDamage}:</strong>{' '}
              {record.damage.backPanelDamage.present
                ? `${t.common.present} — ${record.damage.backPanelDamage.notes}`
                : t.common.no}
            </li>
            {record.damage.otherDefects.present && (
              <li>
                <strong>{t.wizard.damage.otherDefects}:</strong> {record.damage.otherDefects.notes}
              </li>
            )}
            {(record.damage.bodyMapMarkers?.length ?? 0) > 0 && (
              <li className="pt-1">
                <strong>Damage Map Pins ({record.damage.bodyMapMarkers?.length}):</strong>{' '}
                {record.damage.bodyMapMarkers
                  ?.map(
                    (m, i) =>
                      `#${i + 1} [${m.face}/${m.severity}] ${m.zone}: ${m.note}`,
                  )
                  .join('; ')}
              </li>
            )}
          </ul>
        </div>
        <div>
          <h2 className="mb-1.5 border-b border-gray-300 pb-1 text-xs font-bold text-[#111827] uppercase">
            4. {t.detail.repairSectionTitle}
          </h2>
          <ul className="space-y-1">
            <li>
              <strong>{t.wizard.shop.shopName}:</strong> {record.repair.shopName || '—'}
            </li>
            <li>
              <strong>{t.wizard.shop.technicianName}:</strong> {record.repair.technicianName || '—'}
            </li>
            <li>
              <strong>{t.wizard.shop.reportedIssue}:</strong> {record.repair.reportedIssue || '—'}
            </li>
            <li>
              <strong>{t.wizard.shop.proposedRepair}:</strong> {record.repair.proposedRepair || '—'}
            </li>
            <li>
              <strong>{t.wizard.shop.estimatedCost}:</strong> {formatINR(record.repair.estimatedCost)}
            </li>
            {record.repair.estimateApproval?.status && (
              <li>
                <strong>Estimate Approval:</strong>{' '}
                {record.repair.estimateApproval.status.toUpperCase()}
                {record.repair.estimateApproval.respondedAt
                  ? ` (${formatDateTime(record.repair.estimateApproval.respondedAt, lang)})`
                  : ''}
              </li>
            )}
            {(record.repair.estimateItems?.length ?? 0) > 0 && (
              <li className="pt-1">
                <strong>Itemized Quote:</strong>{' '}
                {record.repair.estimateItems
                  ?.map((i) => `${i.description} (${i.qty}×₹${i.unitCost})`)
                  .join(', ')}
              </li>
            )}
            {(record.replacementParts?.length ?? 0) > 0 && (
              <li className="pt-1">
                <strong>Replacement Parts:</strong>{' '}
                {record.replacementParts
                  ?.map(
                    (p) =>
                      `${p.partName} [${p.origin}${p.serialOrBatch ? `, SN:${p.serialOrBatch}` : ''}${p.warrantyMonths > 0 ? `, ${p.warrantyMonths}mo warranty` : ''}]`,
                  )
                  .join('; ')}
              </li>
            )}
            {record.warranty?.enabled && (
              <li className="pt-1">
                <strong>Warranty:</strong> {record.warranty.durationDays} days by{' '}
                {record.warranty.providerName}
                {record.warranty.expiresAt
                  ? ` (until ${formatDateTime(record.warranty.expiresAt, lang)})`
                  : ''}
                {record.warranty.coveredScope ? ` — ${record.warranty.coveredScope}` : ''}
              </li>
            )}
          </ul>
        </div>
      </section>

      {/* Photos & Video Evidence */}
      {(photoEntries.length > 0 || videoAttachments.length > 0) && (
        <section className="print-avoid-break mt-4">
          <h2 className="mb-1.5 border-b border-gray-300 pb-1 text-xs font-bold text-[#111827] uppercase">
            {t.detail.photosTitle}
          </h2>
          {photoEntries.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {photoEntries.map(([id, src]) => (
                <img
                  key={id}
                  src={src}
                  alt="Attached damage"
                  className="h-32 w-full rounded border border-slate-300 object-cover"
                />
              ))}
            </div>
          )}
          {videoAttachments.length > 0 && (
            <ul className="mt-2 space-y-1 text-[11px]">
              {videoAttachments.map((vid) => (
                <li key={vid.id}>
                  <strong>[VIDEO • {vid.phase.toUpperCase()}]</strong> {vid.fileName} ({formatBytes(vid.size)})
                  {vid.description ? ` — ${vid.description}` : ''}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Dual Signatures */}
      <section className="print-avoid-break mt-4">
        <h2 className="mb-1.5 border-b border-gray-300 pb-1 text-xs font-bold text-[#111827] uppercase">
          5. {t.detail.signaturesTitle}
        </h2>
        <div className="grid grid-cols-2 gap-4 text-[11px]">
          <div className="rounded border border-slate-300 p-2.5">
            <p className="font-bold">{t.sign.ownerSection}</p>
            {record.signatures.owner ? (
              <>
                <img
                  src={record.signatures.owner.dataUrl}
                  alt="Owner signature"
                  className="my-1.5 h-16 w-full object-contain"
                />
                <p>
                  <strong>{record.signatures.owner.name}</strong>
                </p>
                <p className="text-slate-600">
                  {formatDateTime(record.signatures.owner.signedAt, lang)}
                </p>
              </>
            ) : (
              <p className="py-6 text-slate-400">{t.sign.unsignedStatus}</p>
            )}
          </div>
          <div className="rounded border border-slate-300 p-2.5">
            <p className="font-bold">{t.sign.shopSection}</p>
            {record.signatures.shop ? (
              <>
                <img
                  src={record.signatures.shop.dataUrl}
                  alt="Shop signature"
                  className="my-1.5 h-16 w-full object-contain"
                />
                <p>
                  <strong>{record.signatures.shop.name}</strong>
                </p>
                <p className="text-slate-600">
                  {formatDateTime(record.signatures.shop.signedAt, lang)}
                </p>
              </>
            ) : (
              <p className="py-6 text-slate-400">{t.sign.unsignedStatus}</p>
            )}
          </div>
        </div>
        {(record.afterSignatures?.owner || record.afterSignatures?.shop) && (
          <div className="mt-3 grid grid-cols-2 gap-4 text-[11px]">
            <div className="rounded border border-slate-300 p-2.5">
              <p className="font-bold">After-Repair Customer Pickup Signature</p>
              {record.afterSignatures?.owner ? (
                <>
                  <img
                    src={record.afterSignatures.owner.dataUrl}
                    alt="After customer signature"
                    className="my-1.5 h-16 w-full object-contain"
                  />
                  <p>
                    <strong>{record.afterSignatures.owner.name}</strong>
                  </p>
                  <p className="text-slate-600">
                    {formatDateTime(record.afterSignatures.owner.signedAt, lang)}
                  </p>
                </>
              ) : (
                <p className="py-4 text-slate-400">{t.sign.unsignedStatus}</p>
              )}
            </div>
            <div className="rounded border border-slate-300 p-2.5">
              <p className="font-bold">After-Repair Shop Handover Signature</p>
              {record.afterSignatures?.shop ? (
                <>
                  <img
                    src={record.afterSignatures.shop.dataUrl}
                    alt="After shop signature"
                    className="my-1.5 h-16 w-full object-contain"
                  />
                  <p>
                    <strong>{record.afterSignatures.shop.name}</strong>
                  </p>
                  <p className="text-slate-600">
                    {formatDateTime(record.afterSignatures.shop.signedAt, lang)}
                  </p>
                </>
              ) : (
                <p className="py-4 text-slate-400">{t.sign.unsignedStatus}</p>
              )}
            </div>
          </div>
        )}
      </section>

      <p className="mt-4 rounded border border-slate-300 bg-slate-50 p-2 text-[10px] leading-relaxed text-slate-700">
        {t.common.neutralNotice}
      </p>

      {record.feedback && (
        <section className="print-avoid-break mt-3 rounded border border-slate-300 p-2.5 text-[11px]">
          <p className="font-bold text-[#111827]">
            Customer Feedback: {record.feedback.rating} / 5 ({formatDateTime(record.feedback.submittedAt, lang)})
          </p>
          {record.feedback.comment && <p className="mt-1 text-slate-700">{record.feedback.comment}</p>}
        </section>
      )}
    </div>
  )
}
