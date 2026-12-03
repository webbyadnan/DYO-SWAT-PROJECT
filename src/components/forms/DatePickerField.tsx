import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

interface DatePickerFieldProps {
  label: string
  name: string
  required?: boolean
  min?: string
  max?: string
  hint?: string
}

const dateLabel = new Intl.DateTimeFormat('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function initialMonth(max?: string): Date {
  const source = max ? new Date(`${max}T12:00:00`) : new Date()
  return new Date(source.getFullYear(), source.getMonth(), 1)
}

export default function DatePickerField({ label, name, required, min, max, hint }: DatePickerFieldProps) {
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const wrapperRef = useRef<HTMLLabelElement>(null)
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [month, setMonth] = useState(() => initialMonth(max))

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear()
    const start = 1920
    const end = currentYear + 5
    return Array.from({ length: end - start + 1 }, (_, index) => start + index)
  }, [])

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  useEffect(() => {
    const form = wrapperRef.current?.closest('form')
    if (!form) return

    const resetPicker = () => {
      setValue('')
      setMonth(initialMonth(max))
      setOpen(false)
    }

    form.addEventListener('reset', resetPicker)
    return () => form.removeEventListener('reset', resetPicker)
  }, [max])

  const days = useMemo(() => {
    const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
    return Array.from({ length: 42 }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index - firstWeekday + 1))
  }, [month])

  const selectDate = (date: Date) => {
    setValue(toIsoDate(date))
    setOpen(false)
    buttonRef.current?.focus()
  }

  return (
    <label className="field-label date-picker" ref={wrapperRef}>
      <span>{label}{required ? <span className="field-required" aria-hidden="true">*</span> : null}</span>
      <input
        className="date-picker__validity"
        name={name}
        value={value}
        readOnly
        required={required}
        tabIndex={-1}
        onInvalid={(event) => {
          event.preventDefault()
          setOpen(true)
          buttonRef.current?.focus()
        }}
      />
      <button
        ref={buttonRef}
        className="field-control date-picker__trigger"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-calendar`}
        onClick={() => setOpen((current) => !current)}
      >
        <span data-placeholder={String(!value)}>{value ? dateLabel.format(new Date(`${value}T12:00:00`)) : 'Choose date'}</span>
        <CalendarDays aria-hidden="true" />
      </button>
      {open ? (
        <div className="date-picker__popover" id={`${id}-calendar`} role="dialog" aria-label={`${label} calendar`}>
          <div className="date-picker__month">
            <button type="button" aria-label="Previous month" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}><ChevronLeft /></button>
            <select
              className="date-picker__year"
              value={month.getFullYear()}
              onChange={(event) => setMonth((current) => new Date(Number(event.target.value), current.getMonth(), 1))}
              aria-label="Select year"
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            <select
              className="date-picker__year"
              value={month.getMonth()}
              onChange={(event) => setMonth((current) => new Date(current.getFullYear(), Number(event.target.value), 1))}
              aria-label="Select month"
            >
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index} value={index}>
                  {new Date(2020, index, 1).toLocaleString('en-PK', { month: 'long' })}
                </option>
              ))}
            </select>
            <button type="button" aria-label="Next month" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}><ChevronRight /></button>
          </div>
          <div className="date-picker__week" aria-hidden="true">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
          <div className="date-picker__days">
            {days.map((date) => {
              const iso = toIsoDate(date)
              const outside = date.getMonth() !== month.getMonth()
              const disabled = Boolean((min && iso < min) || (max && iso > max))
              return <button
                type="button"
                key={iso}
                disabled={disabled}
                data-outside={String(outside)}
                data-selected={String(value === iso)}
                aria-pressed={value === iso}
                onClick={() => selectDate(date)}
              >{date.getDate()}</button>
            })}
          </div>
        </div>
      ) : null}
      {hint ? <span className="field-help">{hint}</span> : null}
    </label>
  )
}
