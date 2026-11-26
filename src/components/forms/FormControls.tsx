import type {
  ChangeEvent,
  InputHTMLAttributes,
  ReactNode,
  Ref,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, X } from 'lucide-react'
import * as SelectPrimitive from '@radix-ui/react-select'
import type { FormOption } from '../../data/formsData'
import './FormReadability.css'
import './FormControls.css'

interface FieldShellProps {
  label: string
  name: string
  hint?: string
  fullWidth?: boolean
}

function fieldLabelClassName(fullWidth?: boolean): string {
  return fullWidth ? 'field-label field-label--full' : 'field-label'
}

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'id' | 'name'>,
    FieldShellProps {}

const clearableInputTypes = new Set(['text', 'email', 'tel', 'url', 'search'])

export function TextField({
  label,
  name,
  hint,
  fullWidth,
  type = 'text',
  value,
  defaultValue,
  onChange,
  disabled,
  readOnly,
  ...inputProps
}: TextFieldProps) {
  const fieldId = useId()
  const hintId = `${fieldId}-hint`
  const inputRef = useRef<HTMLInputElement>(null)
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(() =>
    defaultValue === undefined || defaultValue === null ? '' : String(defaultValue),
  )
  const currentValue = isControlled ? String(value ?? '') : internalValue
  const showClear =
    clearableInputTypes.has(type) && !disabled && !readOnly && currentValue.length > 0

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setInternalValue(event.target.value)
    onChange?.(event)
  }

  const handleClear = () => {
    const input = inputRef.current
    if (!input || disabled || readOnly) return

    const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    nativeSetter?.call(input, '')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    setInternalValue('')
    input.focus({ preventScroll: true })
  }

  return (
    <label className={fieldLabelClassName(fullWidth)}>
      <span>{label}</span>
      <span className="field-control-wrap">
        <input
          {...inputProps}
          ref={inputRef}
          type={type}
          value={isControlled ? value : undefined}
          defaultValue={isControlled ? undefined : defaultValue}
          disabled={disabled}
          readOnly={readOnly}
          onChange={handleChange}
          className={`field-control${showClear ? ' field-control--clearable' : ''}`}
          id={fieldId}
          name={name}
          aria-describedby={hint ? hintId : undefined}
        />
        {showClear ? (
          <button
            type="button"
            className="field-clear"
            aria-label={`Clear ${label}`}
            title={`Clear ${label}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={handleClear}
          >
            <X aria-hidden="true" />
          </button>
        ) : null}
      </span>
      {hint ? (
        <span className="field-help" id={hintId}>
          {hint}
        </span>
      ) : null}
    </label>
  )
}

export interface SelectFieldProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'id' | 'name' | 'children' | 'onChange' | 'value' | 'defaultValue'>,
    FieldShellProps {
  options: readonly FormOption[]
  placeholder?: string
  value?: string
  defaultValue?: string
  onChange?: (event: { target: { value: string } }) => void
}

export function SelectField({
  label,
  name,
  hint,
  fullWidth,
  options,
  placeholder,
  value,
  defaultValue,
  onChange,
  disabled,
  required,
}: SelectFieldProps) {
  const fieldId = useId()
  const hintId = `${fieldId}-hint`
  const isControlled = value !== undefined
  const [open, setOpen] = useState(false)
  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse)')
    const update = () => setIsTouch(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  if (isTouch) {
    return (
      <label className={fieldLabelClassName(fullWidth)}>
        <span>{label}</span>
        <select
          className="field-control"
          id={fieldId}
          name={name}
          value={isControlled ? value : undefined}
          defaultValue={isControlled ? undefined : defaultValue}
          onChange={(event) => onChange?.({ target: { value: event.target.value } })}
          disabled={disabled}
          required={required}
          aria-describedby={hint ? hintId : undefined}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {hint ? (
          <span className="field-help" id={hintId}>
            {hint}
          </span>
        ) : null}
      </label>
    )
  }

  return (
    <label className={fieldLabelClassName(fullWidth)}>
      <span>{label}</span>
      <SelectPrimitive.Root
        name={name}
        value={isControlled ? value : undefined}
        defaultValue={isControlled ? undefined : defaultValue}
        open={open}
        onOpenChange={setOpen}
        onValueChange={(next) => {
          onChange?.({ target: { value: next } })
          setOpen(false)
        }}
        disabled={disabled}
        required={required}
      >
        <SelectPrimitive.Trigger
          id={fieldId}
          className="field-select branded-select__trigger"
          aria-describedby={hint ? hintId : undefined}
        >
          <SelectPrimitive.Value placeholder={placeholder ?? 'Select an option'} />
          <SelectPrimitive.Icon className="branded-select__icon">
            <ChevronDown aria-hidden="true" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Content
          className="branded-select__content"
          position="popper"
          sideOffset={6}
        >
          <SelectPrimitive.Viewport className="branded-select__viewport">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className="branded-select__item"
                  onSelect={() => setOpen(false)}
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="branded-select__indicator">
                  <Check aria-hidden="true" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Root>
      {hint ? (
        <span className="field-help" id={hintId}>
          {hint}
        </span>
      ) : null}
    </label>
  )
}

export interface TextareaFieldProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className' | 'id' | 'name'>,
    FieldShellProps {}

export function TextareaField({
  label,
  name,
  hint,
  fullWidth,
  ...textareaProps
}: TextareaFieldProps) {
  const fieldId = useId()
  const hintId = `${fieldId}-hint`

  return (
    <label className={fieldLabelClassName(fullWidth)}>
      <span>{label}</span>
      <textarea
        {...textareaProps}
        className="field-textarea"
        id={fieldId}
        name={name}
        aria-describedby={hint ? hintId : undefined}
      />
      {hint ? (
        <span className="field-help" id={hintId}>
          {hint}
        </span>
      ) : null}
    </label>
  )
}

export interface CheckboxFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'id' | 'name' | 'type'> {
  name: string
  children: ReactNode
}

export function CheckboxField({ name, children, ...inputProps }: CheckboxFieldProps) {
  const fieldId = useId()

  return (
    <label className="choice-item">
      <input {...inputProps} type="checkbox" id={fieldId} name={name} />
      <span>{children}</span>
    </label>
  )
}

export interface CheckboxGroupProps {
  name: string
  options: readonly FormOption[]
  ariaLabel: string
  required?: boolean
}

export function CheckboxGroup({ name, options, ariaLabel, required }: CheckboxGroupProps) {
  const groupId = useId()

  return (
    <div className="choice-grid" role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <label className="choice-item" key={option.value}>
          <input
            type="checkbox"
            id={`${groupId}-${option.value}`}
            name={name}
            value={option.value}
            required={required}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  )
}

interface FormSectionProps {
  title: string
  description?: string
  children: ReactNode
}

export function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <section className="form-section">
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
      {children}
    </section>
  )
}

interface PrototypeNoteProps {
  title: string
  children: ReactNode
}

export function PrototypeNote({ title, children }: PrototypeNoteProps) {
  return (
    <div className="prototype-note">
      <strong>{title}</strong>
      <span>{children}</span>
    </div>
  )
}

export function FormActions({ children }: { children: ReactNode }) {
  return <div className="form-actions">{children}</div>
}

export function FormSubmitButton({ children, disabled = false }: { children: ReactNode; disabled?: boolean }) {
  return (
    <button className="button button--dark" type="submit" disabled={disabled}>
      {children}
      <ArrowRight className="ui-icon" aria-hidden="true" />
    </button>
  )
}

interface FormMessageProps {
  visible: boolean
  messageRef?: Ref<HTMLDivElement>
  children: ReactNode
}

export function FormMessage({ visible, messageRef, children }: FormMessageProps) {
  return (
    <div
      ref={messageRef}
      className="form-message"
      data-visible={visible ? 'true' : 'false'}
      role="status"
      aria-live="polite"
    >
      {children}
    </div>
  )
}

interface SubmissionMessageProps {
  visible: boolean
  title: string
  reference: string | null
  note?: ReactNode
  messageRef?: Ref<HTMLDivElement>
  children?: ReactNode
}

export function SubmissionMessage({
  visible,
  title,
  reference,
  note,
  messageRef,
  children,
}: SubmissionMessageProps) {
  return (
    <FormMessage visible={visible} messageRef={messageRef}>
      <strong>{title}</strong>
      {reference ? <span className="reference-number">{reference}</span> : null}
      {note ? <p>{note}</p> : null}
      {children}
    </FormMessage>
  )
}
