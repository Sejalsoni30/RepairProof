import { Plus, Receipt, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatINR, generateId } from '../../lib/format'
import type { EstimateItemCategory, RepairEstimateItem } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { SelectField, TextField } from '../ui/Input'

interface EstimateBuilderProps {
  items: RepairEstimateItem[]
  onChange: (nextItems: RepairEstimateItem[], computedTotal: number) => void
}

const PRESETS: Array<{ description: string; category: EstimateItemCategory; unitCost: number }> = [
  { description: 'Screen / Display Replacement Part', category: 'part', unitCost: 2800 },
  { description: 'Original / Compatible Battery Cell', category: 'part', unitCost: 1100 },
  { description: 'Charging Flex / Sub-board', category: 'part', unitCost: 550 },
  { description: 'Technician Labour & Calibration', category: 'labour', unitCost: 400 },
  { description: 'Inspection / Liquid Cleaning Service', category: 'diagnostic', unitCost: 250 },
]

export function EstimateBuilder({ items, onChange }: EstimateBuilderProps) {
  const { lang } = useLanguage()
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<EstimateItemCategory>('part')
  const [qty, setQty] = useState('1')
  const [unitCost, setUnitCost] = useState('')

  const computeTotal = (list: RepairEstimateItem[]) =>
    list.reduce((sum, item) => sum + item.qty * item.unitCost, 0)

  const handleAdd = () => {
    const cleanDesc = description.trim()
    const parsedQty = Math.max(1, Number.parseInt(qty, 10) || 1)
    const parsedCost = Math.max(0, Number.parseFloat(unitCost) || 0)
    if (!cleanDesc) return
    const next: RepairEstimateItem[] = [
      ...items,
      {
        id: generateId(),
        description: cleanDesc,
        category,
        qty: parsedQty,
        unitCost: parsedCost,
      },
    ]
    onChange(next, computeTotal(next))
    setDescription('')
    setQty('1')
    setUnitCost('')
  }

  const handleAddPreset = (presetIndex: number) => {
    const p = PRESETS[presetIndex]
    if (!p) return
    const next: RepairEstimateItem[] = [
      ...items,
      {
        id: generateId(),
        description: p.description,
        category: p.category,
        qty: 1,
        unitCost: p.unitCost,
      },
    ]
    onChange(next, computeTotal(next))
  }

  const handleRemove = (id: string) => {
    const next = items.filter((i) => i.id !== id)
    onChange(next, computeTotal(next))
  }

  const subtotal = computeTotal(items)

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Receipt className="h-4.5 w-4.5 text-[var(--primary-ink)]" />
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {lang === 'hi'
                ? 'विस्तृत अनुमान बिल (Itemized Estimate Breakdown)'
                : 'Itemized Repair Estimate Breakdown'}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {lang === 'hi'
                ? 'पुर्ज़े, लेबर और जांच शुल्क अलग-अलग जोड़ें — कुल राशि अपने आप अपडेट होगी।'
                : 'Break down parts, labour, and service fees clearly. Total syncs to Estimated Cost.'}
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <Badge tone="emerald">
            Total: {formatINR(String(subtotal))}
          </Badge>
        )}
      </div>

      {/* Quick Preset Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-[var(--text-muted)]">
          {lang === 'hi' ? 'त्वरित जोड़ें:' : 'Quick add:'}
        </span>
        {PRESETS.map((p, idx) => (
          <button
            key={p.description}
            type="button"
            onClick={() => handleAddPreset(idx)}
            className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-hover)] hover:text-[var(--primary-ink-hover)]"
          >
            + {p.description.split(' ')[0]} ({formatINR(String(p.unitCost))})
          </button>
        ))}
      </div>

      {/* Line Item Input Row */}
      <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-5">
          <TextField
            label={lang === 'hi' ? 'मद विवरण' : 'Line item'}
            placeholder={lang === 'hi' ? 'जैसे: नया डिस्प्ले असेंबली' : 'e.g. OLED Display Assembly'}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <SelectField
            label={lang === 'hi' ? 'श्रेणी' : 'Type'}
            value={category}
            onChange={(e) => setCategory(e.target.value as EstimateItemCategory)}
          >
            <option value="part">Part</option>
            <option value="labour">Labour</option>
            <option value="diagnostic">Inspection</option>
            <option value="other">Other</option>
          </SelectField>
        </div>
        <div className="sm:col-span-2">
          <TextField
            label={lang === 'hi' ? 'मात्रा' : 'Qty'}
            type="number"
            min={1}
            max={99}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>
        <div className="sm:col-span-3">
          <TextField
            label={lang === 'hi' ? 'दर (₹)' : 'Unit Cost (₹)'}
            inputMode="decimal"
            placeholder="0"
            value={unitCost}
            onChange={(e) => setUnitCost(e.target.value)}
          />
        </div>
        <div className="sm:col-span-12">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!description.trim()}
            icon={<Plus className="h-3.5 w-3.5" />}
            onClick={handleAdd}
          >
            {lang === 'hi' ? 'अनुमान पंक्ति जोड़ें' : 'Add Estimate Item'}
          </Button>
        </div>
      </div>

      {/* Existing Line Items */}
      {items.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-secondary)] font-bold text-[var(--text-secondary)] uppercase">
              <tr>
                <th className="px-3 py-2">{lang === 'hi' ? 'विवरण' : 'Description'}</th>
                <th className="px-3 py-2">{lang === 'hi' ? 'प्रकार' : 'Type'}</th>
                <th className="px-3 py-2 text-right">{lang === 'hi' ? 'मात्रा' : 'Qty'}</th>
                <th className="px-3 py-2 text-right">{lang === 'hi' ? 'राशि' : 'Amount'}</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2 font-semibold text-[var(--text-primary)]">
                    {item.description}
                  </td>
                  <td className="px-3 py-2 uppercase text-[var(--text-muted)]">{item.category}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-[var(--text-secondary)]">
                    {item.qty} × {formatINR(String(item.unitCost))}
                  </td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums text-[var(--text-primary)]">
                    {formatINR(String(item.qty * item.unitCost))}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
