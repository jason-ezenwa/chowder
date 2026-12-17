import type { IconComponent } from '@/components/session/session.types'

export type ChatSuggestion = { icon: IconComponent; message: string }

export type ChatEmptyProps = { disabled: boolean; onSend: (message: string) => void }
