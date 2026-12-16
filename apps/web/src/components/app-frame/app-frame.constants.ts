import type { NavIcon } from '@chowder/contracts'
import { ChatCircleIcon } from '@phosphor-icons/react/dist/csr/ChatCircle'
import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt'
import { UserCircleIcon } from '@phosphor-icons/react/dist/csr/UserCircle'
import type { Icon } from '@phosphor-icons/react/dist/lib/types'
import { PATHS } from '@/lib/auth/auth.constants'

// One drawn icon per icon a nav item may name in the app config.
export const NAV_ICON_COMPONENTS: Record<NavIcon, Icon> = {
  chat: ChatCircleIcon,
  receipt: ReceiptIcon,
  user: UserCircleIcon,
}

// Pages that belong to a nav item without sitting under its path: a session is a chat.
export const NAV_ALSO_CURRENT_ON: Partial<Record<string, readonly string[]>> = {
  [PATHS.home]: [PATHS.sessions],
}
