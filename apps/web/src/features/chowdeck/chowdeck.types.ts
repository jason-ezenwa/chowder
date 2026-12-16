import type { VariantProps } from 'class-variance-authority'
import type { chowdeckMarkVariants } from './chowdeck.constants'

export type ChowdeckMarkProps = { className?: string } & VariantProps<typeof chowdeckMarkVariants>
