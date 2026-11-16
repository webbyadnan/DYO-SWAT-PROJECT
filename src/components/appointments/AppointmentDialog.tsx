import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AppointmentRequestType } from '../../data/servicesData'
import ModalDialog from '../ui/ModalDialog'
import AppointmentForm from './AppointmentForm'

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
  const [preset, setPreset] = useState<AppointmentPreset>({})
  const [isOpen, setIsOpen] = useState(false)

  const openAppointment = useCallback((nextPreset: AppointmentPreset = {}) => {
    setPreset(nextPreset)
    setIsOpen(true)
  }, [])

  const closeAppointment = useCallback(() => {
    setIsOpen(false)
  }, [])

  const contextValue = useMemo(() => ({ openAppointment }), [openAppointment])
  const mode = preset.mentorId ? 'mentor' : 'service'

  return (
    <AppointmentDialogContext.Provider value={contextValue}>
      {children}
      <ModalDialog
        open={isOpen}
        onClose={closeAppointment}
        eyebrow={preset.eyebrow ?? defaultEyebrow}
        title={preset.title ?? defaultTitle}
        lead={preset.lead ?? defaultLead}
        titleId="appointment-modal-title"
      >
        <AppointmentForm
          key={`${preset.mentorId ?? ''}-${preset.requestType ?? ''}-${isOpen ? 'open' : 'closed'}`}
          mode={mode}
          defaultMentorId={preset.mentorId}
          defaultRequestType={preset.requestType}
        />
      </ModalDialog>
    </AppointmentDialogContext.Provider>
  )
}
