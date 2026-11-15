import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { X } from 'lucide-react'
import type { AppointmentRequestType } from '../../data/servicesData'
import AppointmentForm from './AppointmentForm'
import './AppointmentDialog.css'

export interface AppointmentPreset {
  mentorId?: string
  requestType?: AppointmentRequestType
  eyebrow?: string
  title?: string
  lead?: string
}

interface AppointmentDialogContextValue {
  openAppointment: (preset?: AppointmentPreset) => void
}

const AppointmentDialogContext = createContext<AppointmentDialogContextValue | null>(null)

export function useAppointmentDialog(): AppointmentDialogContextValue {
  const context = useContext(AppointmentDialogContext)

  if (!context) {
    throw new Error('useAppointmentDialog must be used inside AppointmentDialogProvider')
  }

  return context
}

const defaultEyebrow = 'Online service'
const defaultTitle = 'Request an appointment'
const defaultLead =
  'No account is required. DYO staff will respond using the contact details you provide.'

export function AppointmentDialogProvider({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const [preset, setPreset] = useState<AppointmentPreset>({})
  const [isOpen, setIsOpen] = useState(false)

  const openAppointment = useCallback((nextPreset: AppointmentPreset = {}) => {
    triggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setPreset(nextPreset)
    setIsOpen(true)
  }, [])

  const closeAppointment = useCallback(() => {
    setIsOpen(false)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (isOpen && !dialog.open) {
      dialog.showModal()
      document.body.classList.add('modal-open')
    } else if (!isOpen && dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    const handleClose = () => {
      setIsOpen(false)
      document.body.classList.remove('modal-open')
      const trigger = triggerRef.current

      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true })
      }
    }

    dialog.addEventListener('close', handleClose)

    return () => {
      dialog.removeEventListener('close', handleClose)
      document.body.classList.remove('modal-open')
    }
  }, [])

  const contextValue = useMemo(() => ({ openAppointment }), [openAppointment])
  const mode = preset.mentorId ? 'mentor' : 'service'

  return (
    <AppointmentDialogContext.Provider value={contextValue}>
      {children}
      <dialog
        ref={dialogRef}
        className="action-modal"
        aria-labelledby="appointment-modal-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeAppointment()
          }
        }}
      >
        <div className="action-modal__header">
          <div>
            <p className="action-modal__eyebrow">{preset.eyebrow ?? defaultEyebrow}</p>
            <h2 className="action-modal__title" id="appointment-modal-title">
              {preset.title ?? defaultTitle}
            </h2>
            <p className="action-modal__lead">{preset.lead ?? defaultLead}</p>
          </div>
          <button
            className="action-modal__close"
            type="button"
            aria-label="Close form"
            onClick={closeAppointment}
          >
            <X className="ui-icon" aria-hidden="true" />
          </button>
        </div>
        <div className="action-modal__body">
          <AppointmentForm
            key={`${preset.mentorId ?? ''}-${preset.requestType ?? ''}-${isOpen ? 'open' : 'closed'}`}
            mode={mode}
            defaultMentorId={preset.mentorId}
            defaultRequestType={preset.requestType}
          />
        </div>
      </dialog>
    </AppointmentDialogContext.Provider>
  )
}
