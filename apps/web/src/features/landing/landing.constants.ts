import { ChatCircleIcon } from '@phosphor-icons/react/dist/csr/ChatCircle'
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { MopedIcon } from '@phosphor-icons/react/dist/csr/Moped'

// What Chowder does, as the welcome lists it.
export const WELCOME_POINTS = [
  { label: 'One pick or a week of lunches', icon: ChatCircleIcon },
  { label: 'Nothing is ordered until you confirm', icon: CheckCircleIcon },
  { label: 'Live tracking until it’s at your door', icon: MopedIcon },
] as const
