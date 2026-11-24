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
}

function validatePanel(panel: HTMLElement): boolean {
  const controls = Array.from(panel.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
  ))
  const invalid = controls.find((control) => !control.checkValidity())
  if (!invalid) return true
  invalid.reportValidity()
  return false
}

export default function FormStepper({ steps, finalActions }: FormStepperProps) {
  const [current, setCurrent] = useState(0)
  const id = useId()

  const moveNext = (event: React.MouseEvent<HTMLButtonElement>) => {
    const form = event.currentTarget.closest('form')
    const panel = form?.querySelector<HTMLElement>(`[data-form-step="${current}"]`)
    if (!panel || !validatePanel(panel)) return
    setCurrent((value) => Math.min(value + 1, steps.length - 1))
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
          <button className="button form-stepper__back" type="button" onClick={() => setCurrent((value) => value - 1)}>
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
