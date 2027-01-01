import { useState } from 'react'
import { OTHER_OPTION } from '../../constants/deviceCatalog'
import { SelectField, TextField } from './Input'

export interface SelectOption {
  value: string
  label: string
}

interface SelectWithOtherProps {
  id?: string
  label: string
  options: readonly SelectOption[]
  value: string
  onChange: (nextValue: string) => void
  selectPlaceholder?: string
  customLabel?: string
  customPlaceholder?: string
  otherLabel?: string
  required?: boolean
  error?: string
  disabled?: boolean
  helper?: string
}

function deriveChoice(value: string, options: readonly SelectOption[]): string {
  if (!value) return ''
  return options.some((opt) => opt.value === value) ? value : OTHER_OPTION
}

export function SelectWithOther({
  id,
  label,
  options,
  value,
  onChange,
  selectPlaceholder = 'Select an option...',
  customLabel = 'Specify details',
  customPlaceholder = 'Type manually...',
  otherLabel = 'Other (type manually)',
  required = false,
  error,
  disabled = false,
  helper,
}: SelectWithOtherProps) {
  const [explicitOther, setExplicitOther] = useState<boolean>(
    () => Boolean(value) && !options.some((opt) => opt.value === value),
  )

  const choice = explicitOther ? OTHER_OPTION : deriveChoice(value, options)

  const handleSelectChange = (next: string) => {
    if (next === OTHER_OPTION) {
      setExplicitOther(true)
      // Clear preset value if switching from preset so user starts fresh typing
      if (options.some((opt) => opt.value === value)) {
        onChange('')
      }
    } else {
      setExplicitOther(false)
      onChange(next)
    }
  }

  return (
    <div className="space-y-2.5">
      <SelectField
        id={id}
        label={label}
        required={required}
        disabled={disabled}
        helper={choice !== OTHER_OPTION ? helper : undefined}
        error={choice !== OTHER_OPTION ? error : undefined}
        value={choice}
        onChange={(e) => handleSelectChange(e.target.value)}
      >
        <option value="">{selectPlaceholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        <option value={OTHER_OPTION}>{otherLabel}</option>
      </SelectField>

      {choice === OTHER_OPTION && (
        <TextField
          id={id ? `${id}-custom` : undefined}
          label={customLabel}
          placeholder={customPlaceholder}
          required={required}
          disabled={disabled}
          value={value}
          helper={helper}
          error={error}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  )
}
