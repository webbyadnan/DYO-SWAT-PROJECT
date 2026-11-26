import { ChevronDown } from 'lucide-react'
import './DirectoryToolbar.css'

export interface DirectoryFilterOption {
  value: string
  label: string
}

export interface DirectoryFilter {
  label: string
  value: string
  options: readonly DirectoryFilterOption[]
  onChange: (value: string) => void
}

interface DirectoryToolbarProps {
  ariaLabel?: string
  searchLabel: string
  searchPlaceholder: string
  searchValue: string
  onSearchChange: (value: string) => void
  filters: readonly DirectoryFilter[]
}

export default function DirectoryToolbar({
  ariaLabel,
  searchLabel,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  filters,
}: DirectoryToolbarProps) {
  return (
    <div
      className={`directory-toolbar${filters.length < 2 ? ' directory-toolbar--compact' : ''}`}
      aria-label={ariaLabel}
    >
      <label className="field-label">
        <span>{searchLabel}</span>
        <input
          className="field-control"
          type="search"
          placeholder={searchPlaceholder}
          style={{ fontSize: '1rem' }}
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </label>

      {filters.map((filter) => (
        <label className="field-label" key={filter.label}>
          <span>{filter.label}</span>
          <span className="filter-select">
            <select
              className="field-select"
              style={{ fontSize: '1rem' }}
              value={filter.value}
              onChange={(event) => filter.onChange(event.target.value)}
            >
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="filter-select__chevron" aria-hidden="true" />
          </span>
        </label>
      ))}
    </div>
  )
}
