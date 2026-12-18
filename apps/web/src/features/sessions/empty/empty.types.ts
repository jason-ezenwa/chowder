import type { IconComponent } from '@/components/session/session.types'
import type { IconTone } from '@/components/ui/icon-tile'

export type ChatSuggestion = { icon: IconComponent; tone: IconTone; message: string }

export type ChatEmptyProps = { disabled: boolean; onSend: (message: string) => void }
