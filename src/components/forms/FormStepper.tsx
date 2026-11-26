import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import './FormStepper.css'

export interface FormStep {
  title: string
  shortTitle: string
  description?: string
  content: ReactNode
}

interface FormStepperProps {
  steps: readonly FormStep[]
  finalActions: ReactNode
  step?: number
  onStepChange?: (step: number) => void
}

function validatePanel(panel: HTMLElement): boolean {
  const controls = Array.from(panel.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
  ))
  const invalid = controls.find((control) => !control.checkValidity())
  if (invalid) {
    invalid.focus({ preventScroll: true })
    invalid.reportValidity()
    return false
  }
  const comboboxes = Array.from(panel.querySelectorAll<HTMLElement>('[role="combobox"][aria-required="true"]'))
  const invalidCombobox = comboboxes.find((control) => control.hasAttribute('data-placeholder') || control.querySelector('[data-placeholder]'))
  if (invalidCombobox) {
    invalidCombobox.focus({ preventScroll: true })
    return false
  }
  return true
}

export default function FormStepper({ steps, finalActions, step, onStepChange }: FormStepperProps) {
  const [internal, setInternal] = useState(0)
  const controlled = step !== undefined
  const current = controlled ? (step as number) : internal
  const setCurrent = (value: number | ((prev: number) => number)) => {
    const next = typeof value === 'function' ? (value as (prev: number) => number)(current) : value
    if (controlled) onStepChange?.(next)
    else setInternal(next)
  }
  const id = useId()

  const moveNext = (event: React.MouseEvent<HTMLButtonElement>) => {
    const form = event.currentTarget.closest('form')
    const panel = form?.querySelector<HTMLElement>(`[data-form-step="${current}"]`)
    if (!panel || !validatePanel(panel)) return
    setCurrent(Math.min(current + 1, steps.length - 1))
  }

  return (
    <div className="form-stepper">
      <ol className="form-stepper__progress" aria-label="Form progress">
        {steps.map((step, index) => (
          <li key={step.shortTitle} data-state={index < current ? 'complete' : index === current ? 'current' : 'upcoming'}>
            <span aria-hidden="true">{index < current ? <Check /> : index + 1}</span>
            <strong>{step.shortTitle}</strong>
          </li>
        ))}
      </ol>

      {steps.map((step, index) => (
        <section
          className="form-stepper__panel"
          data-form-step={index}
          hidden={index !== current}
          key={step.title}
          aria-labelledby={`${id}-step-${index}`}
        >
          <header>
            <p>Step {index + 1} of {steps.length}</p>
            <h2 id={`${id}-step-${index}`}>{step.title}</h2>
            {step.description ? <span>{step.description}</span> : null}
          </header>
          {step.content}
        </section>
      ))}

      <div className="form-stepper__actions">
        {current > 0 ? (
          <button className="button form-stepper__back" type="button" onClick={() => setCurrent(Math.max(current - 1, 0))}>
            <ArrowLeft className="ui-icon" aria-hidden="true" /> Back
          </button>
        ) : <span />}
        {current < steps.length - 1 ? (
          <button className="button button--dark" type="button" onClick={moveNext}>
            Continue <ArrowRight className="ui-icon" aria-hidden="true" />
          </button>
        ) : finalActions}
      </div>
    </div>
  )
}
