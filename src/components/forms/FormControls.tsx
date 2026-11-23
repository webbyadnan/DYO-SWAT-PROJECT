import type {
  InputHTMLAttributes,
  ReactNode,
  Ref,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { useId } from 'react'
import { ArrowRight } from 'lucide-react'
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

export function TextField({ label, name, hint, fullWidth, ...inputProps }: TextFieldProps) {
  const fieldId = useId()
  const hintId = `${fieldId}-hint`

  return (
    <label className={fieldLabelClassName(fullWidth)}>
      <span>{label}</span>
      <input
        {...inputProps}
        className="field-control"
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

export interface SelectFieldProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'id' | 'name' | 'children'>,
    FieldShellProps {
  options: readonly FormOption[]
  placeholder?: string
}

export function SelectField({
  label,
  name,
  hint,
  fullWidth,
  options,
  placeholder,
  ...selectProps
}: SelectFieldProps) {
  const fieldId = useId()
  const hintId = `${fieldId}-hint`

  return (
    <label className={fieldLabelClassName(fullWidth)}>
      <span>{label}</span>
      <select
        {...selectProps}
        className="field-select"
        id={fieldId}
        name={name}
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
