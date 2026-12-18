import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { YNDSEDP_PROGRAM_SLUG } from '../../../shared/yndsedp'
import { yndsedpProgram } from '../../data/yndsedpProgram'
import {
  clearPendingConfirmation,
  readPendingConfirmation,
  type YndsedpPendingConfirmation,
} from '../../lib/yndsedpAdmissionFlow'
import ProgramDetailApplyModal from './ProgramDetailApplyModal'

type ModalMode = 'detail' | 'apply' | 'admit'

interface ModalState {
  open: boolean
  mode: ModalMode
  confirmation: YndsedpPendingConfirmation | null
}

interface YndsedpModalController {
  openDetail: () => void
  openApply: () => void
  close: () => void
}

const YndsedpModalContext = createContext<YndsedpModalController | null>(null)

export function useYndsedpModal(): YndsedpModalController {
  const controller = useContext(YndsedpModalContext)
  if (!controller) {
    throw new Error('useYndsedpModal must be used inside YndsedpModalProvider.')
  }
  return controller
}

function stateFor(mode: 'detail' | 'apply'): ModalState {
  const pending = readPendingConfirmation(YNDSEDP_PROGRAM_SLUG)
  return pending
    ? { open: true, mode: 'admit', confirmation: pending }
    : { open: true, mode, confirmation: null }
}

/** Owns the single YNDSEDP dialog for the whole public site. Every card only
 *  changes this state; none of them renders its own modal instance. */
export default function YndsedpModalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ModalState>(() => {
    const pending = readPendingConfirmation(YNDSEDP_PROGRAM_SLUG)
    return pending
      ? { open: true, mode: 'admit', confirmation: pending }
      : { open: false, mode: 'detail', confirmation: null }
  })

  const openDetail = useCallback(() => setState(() => stateFor('detail')), [])
  const openApply = useCallback(() => setState(() => stateFor('apply')), [])
  const close = useCallback(() => {
    clearPendingConfirmation(YNDSEDP_PROGRAM_SLUG)
    setState((current) => ({ ...current, open: false }))
  }, [])

  const controller = useMemo(
    () => ({ openDetail, openApply, close }),
    [openDetail, openApply, close],
  )

  return (
    <YndsedpModalContext.Provider value={controller}>
      {children}
      <ProgramDetailApplyModal
        program={yndsedpProgram}
        open={state.open}
        initialMode={state.mode}
        initialConfirmation={state.confirmation}
        onClose={close}
      />
    </YndsedpModalContext.Provider>
  )
}
