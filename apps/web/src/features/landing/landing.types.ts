import type { IconComponent } from '@/components/session/session.types'
import type { IconTone } from '@/components/ui/icon-tile'

export type LandingDishKey = 'jollof-grill' | 'jollof-dodo' | 'fried-rice' | 'egusi' | 'shawarma'

// A dish the page shows, at a made-up restaurant and price.
export type LandingDish = {
  photo: string
  name: string
  restaurant: string
  price: string
}

export type LandingAsk = { label: string; icon: IconComponent; tone: IconTone }

// A plate on the ring: where it sits (turn) and the turn back that keeps it level (upright), as classes.
export type OrbitPlate = { dish: LandingDishKey; turn: string; upright: string }

// One day's card in the week fan; fan holds its stacking and resting angle as classes.
export type WeekPick = { day: string; dish: LandingDishKey; fan: string }

export type LandingHeroProps = { signedIn: boolean }

export type LandingSectionProps = { title: string; children: React.ReactNode }

export type LandingCtasProps = { signedIn: boolean; className?: string }
