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

function FieldLabelText({ label, required }: { label: string; required?: boolean }) {
  return <span>{label}{required ? <span className="field-required" aria-hidden="true">*</span> : null}</span>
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
      <FieldLabelText label={label} required={inputProps.required} />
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
  const triggerRef = useRef<HTMLButtonElement>(null)
  const isControlled = value !== undefined
  const [open, setOpen] = useState(false)
  const portalContainer = open ? triggerRef.current?.closest('dialog') ?? undefined : undefined

  return (
    <label className={fieldLabelClassName(fullWidth)}>
      <FieldLabelText label={label} required={required} />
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
          ref={triggerRef}
          id={fieldId}
          className="field-select branded-select__trigger"
          aria-describedby={hint ? hintId : undefined}
        >
          <SelectPrimitive.Value placeholder={placeholder ?? 'Select an option'} />
          <SelectPrimitive.Icon className="branded-select__icon">
            <ChevronDown aria-hidden="true" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal container={portalContainer}>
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
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="branded-select__indicator">
                    <Check aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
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
    FieldShellProps {
  showCharacterCount?: boolean
}

export function TextareaField({
  label,
  name,
  hint,
  fullWidth,
  showCharacterCount = false,
  onChange,
  defaultValue,
  ...textareaProps
}: TextareaFieldProps) {
  const fieldId = useId()
  const hintId = `${fieldId}-hint`
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [characterCount, setCharacterCount] = useState(() => String(defaultValue ?? '').length)

  useEffect(() => {
    const form = textareaRef.current?.closest('form')
    if (!form) return
    const resetCount = () => setCharacterCount(0)
    form.addEventListener('reset', resetCount)
    return () => form.removeEventListener('reset', resetCount)
  }, [])

  return (
    <label className={fieldLabelClassName(fullWidth)}>
      <FieldLabelText label={label} required={textareaProps.required} />
      <textarea
        {...textareaProps}
        ref={textareaRef}
        defaultValue={defaultValue}
        onChange={(event) => {
          setCharacterCount(event.target.value.length)
          onChange?.(event)
        }}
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
      {showCharacterCount && textareaProps.maxLength ? (
        <span className="field-character-count" aria-live="polite">{characterCount} / {textareaProps.maxLength} characters</span>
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
      <span>{children}{inputProps.required ? <span className="field-required" aria-hidden="true">*</span> : null}</span>
    </label>
  )
}

export interface CheckboxGroupProps {
  name: string
  options: readonly FormOption[]
  ariaLabel: string
  required?: boolean
  minimumOne?: boolean
}

export function CheckboxGroup({ name, options, ariaLabel, required, minimumOne }: CheckboxGroupProps) {
  const groupId = useId()
  const groupRef = useRef<HTMLDivElement>(null)
  const [selectedCount, setSelectedCount] = useState(0)

  useEffect(() => {
    const form = groupRef.current?.closest('form')
    if (!form) return
    const resetGroup = () => setSelectedCount(0)
    form.addEventListener('reset', resetGroup)
    return () => form.removeEventListener('reset', resetGroup)
  }, [])

  const updateSelectedCount = () => {
    setSelectedCount(groupRef.current?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked').length ?? 0)
  }

  return (
    <div className="choice-grid" role="group" aria-label={ariaLabel} ref={groupRef}>
      {required || minimumOne ? <strong className="choice-group-label">{ariaLabel}<span className="field-required" aria-hidden="true">*</span></strong> : null}
      {options.map((option, index) => (
        <label className="choice-item" key={option.value}>
          <input
            type="checkbox"
            id={`${groupId}-${option.value}`}
            name={name}
            value={option.value}
            required={required || Boolean(minimumOne && selectedCount === 0 && index === 0)}
            onChange={updateSelectedCount}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  )
}

export function CheckboxDropdownGroup({ name, options, ariaLabel, required, minimumOne }: CheckboxGroupProps) {
  const groupId = useId()
  const groupRef = useRef<HTMLDivElement>(null)
  const [selectedCount, setSelectedCount] = useState(0)

  useEffect(() => {
    const form = groupRef.current?.closest('form')
    if (!form) return
    const resetGroup = () => setSelectedCount(0)
    form.addEventListener('reset', resetGroup)
    return () => form.removeEventListener('reset', resetGroup)
  }, [])

  const updateSelectedCount = () => {
    setSelectedCount(groupRef.current?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked').length ?? 0)
  }

  return (
    <details className="choice-dropdown">
      <summary>
        <span>{ariaLabel}<span className="field-required" aria-hidden="true">*</span></span>
        <strong>{selectedCount > 0 ? `${selectedCount} selected` : 'Choose categories'}</strong>
        <ChevronDown aria-hidden="true" />
      </summary>
      <div className="choice-dropdown__menu choice-grid" role="group" aria-label={ariaLabel} ref={groupRef}>
        {options.map((option, index) => (
          <label className="choice-item" key={option.value}>
            <input
              type="checkbox"
              id={`${groupId}-${option.value}`}
              name={name}
              value={option.value}
              required={required || Boolean(minimumOne && selectedCount === 0 && index === 0)}
              onChange={updateSelectedCount}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </details>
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
