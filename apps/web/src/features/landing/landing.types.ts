import type { IconComponent } from '@/components/session/session.types'
import type { IconTone } from '@/components/ui/icon-tile'

export type LandingDishKey =
  | 'jollof-grill'
  | 'jollof-dodo'
  | 'fried-rice'
  | 'egusi'
  | 'shawarma'
  | 'peppered-chicken'
  | 'rice-stew'
  | 'prawn-rice'
  | 'wings'
  | 'spaghetti'

// A dish the page shows, at a made-up restaurant and price.
export type LandingDish = {
  photo: string
  name: string
  restaurant: string
  price: string
}

export type LandingAsk = { label: string; icon: IconComponent; tone: IconTone }

// One of the hero's chats: the request, the picks and the choice, with the headline's word and the plate it leads to.
// turn sets when it starts in the loop, as a class.
export type Lunch = {
  word: string
  ask: string
  picks: readonly LandingDishKey[]
  choice: string
  plate: string
  turn: string
}

export type PicksListProps = { picks: readonly LandingDishKey[] }

// One day's card in the week fan; fan holds its stacking and resting angle as classes.
export type WeekPick = { day: string; dish: LandingDishKey; fan: string }

export type LandingSectionProps = { title: string; mascot?: React.ReactNode; children: React.ReactNode }

export type GetStartedProps = { className?: string }
