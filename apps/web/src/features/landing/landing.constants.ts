import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { CalendarBlankIcon } from '@phosphor-icons/react/dist/csr/CalendarBlank'
import { CoinsIcon } from '@phosphor-icons/react/dist/csr/Coins'
import { FireIcon } from '@phosphor-icons/react/dist/csr/Fire'
import { LeafIcon } from '@phosphor-icons/react/dist/csr/Leaf'
import egusiPhoto from './assets/egusi.webp'
import friedRicePhoto from './assets/fried-rice.webp'
import jollofDodoPhoto from './assets/jollof-dodo.webp'
import jollofGrillWidePhoto from './assets/jollof-grill-wide.webp'
import jollofGrillPhoto from './assets/jollof-grill.webp'
import shawarmaPhoto from './assets/shawarma.webp'
import type { LandingAsk, LandingDish, LandingDishKey, OrbitPlate, WeekPick } from './landing.types'

// Stock photos; sources in assets/CREDITS.md.
export const DISHES: Record<LandingDishKey, LandingDish> = {
  'jollof-grill': { photo: jollofGrillPhoto, name: 'Jollof rice & chicken skewers', restaurant: 'Mama Tee’s Kitchen', price: '₦5,500' },
  'jollof-dodo': { photo: jollofDodoPhoto, name: 'Jollof rice & dodo', restaurant: 'The Jollof Spot', price: '₦4,800' },
  'fried-rice': { photo: friedRicePhoto, name: 'Fried rice & beef', restaurant: 'Rice Republic', price: '₦5,200' },
  egusi: { photo: egusiPhoto, name: 'Egusi soup & assorted meat', restaurant: 'Bukka Republic', price: '₦6,000' },
  shawarma: { photo: shawarmaPhoto, name: 'Chicken shawarma', restaurant: 'Grill Theory', price: '₦3,500' },
}

// Clockwise from the top of the ring, a fifth of a turn apart. upright turns the plate back so the food
// sits level.
export const ORBIT: readonly OrbitPlate[] = [
  { dish: 'jollof-grill', turn: 'rotate-0', upright: 'rotate-0' },
  { dish: 'shawarma', turn: 'rotate-[72deg]', upright: '-rotate-[72deg]' },
  { dish: 'egusi', turn: 'rotate-[144deg]', upright: '-rotate-[144deg]' },
  { dish: 'fried-rice', turn: 'rotate-[216deg]', upright: '-rotate-[216deg]' },
  { dish: 'jollof-dodo', turn: 'rotate-[288deg]', upright: '-rotate-[288deg]' },
]

// The words "Today's lunch:" rolls through, ending on the one screen readers hear.
export const HEADLINE_LEAD = 'Today’s lunch:'
export const HEADLINE_WORDS = ['jollof.', 'fried rice.', 'egusi.', 'shawarma.', 'sorted.'] as const
export const HEADLINE = `${HEADLINE_LEAD} ${HEADLINE_WORDS[HEADLINE_WORDS.length - 1]}`

export const ASKS: readonly LandingAsk[] = [
  { label: 'Lunch under ₦5k', icon: CoinsIcon, tone: 'orange' },
  { label: 'Something light', icon: LeafIcon, tone: 'green' },
  { label: 'Plan this week’s lunches', icon: CalendarBlankIcon, tone: 'blue' },
  { label: 'Spicy, no beef', icon: FireIcon, tone: 'orange' },
  { label: 'Same as last Friday', icon: ArrowCounterClockwiseIcon, tone: 'blue' },
]

export const PICKS: readonly LandingDishKey[] = ['jollof-grill', 'fried-rice', 'egusi']

// Wednesday stays put on top in the middle; the rest fan out to either side, outer cards lowest. The fan
// animation swings each card between closed and the --fan-rotate and --fan-shift it rests at.
export const WEEK: readonly WeekPick[] = [
  { day: 'Mon', dish: 'jollof-grill', fan: 'z-1 -rotate-12 -translate-x-[64px] [--fan-rotate:-12deg] [--fan-shift:-64px]' },
  { day: 'Tue', dish: 'fried-rice', fan: 'z-2 -rotate-6 -translate-x-[32px] [--fan-rotate:-6deg] [--fan-shift:-32px]' },
  { day: 'Wed', dish: 'egusi', fan: 'z-3 [--fan-rotate:0deg] [--fan-shift:0px]' },
  { day: 'Thu', dish: 'shawarma', fan: 'z-2 rotate-6 translate-x-[32px] [--fan-rotate:6deg] [--fan-shift:32px]' },
  { day: 'Fri', dish: 'jollof-dodo', fan: 'z-1 rotate-12 translate-x-[64px] [--fan-rotate:12deg] [--fan-shift:64px]' },
]

// The order the confirm card shows: one dish, its fee and the total.
export const CONFIRM_DISH = { ...DISHES['jollof-grill'], photo: jollofGrillWidePhoto }

export const CONFIRM_LINES = [
  { label: 'Subtotal', value: '₦5,500' },
  { label: 'Delivery', value: '₦800' },
] as const

export const CONFIRM_TOTAL = '₦6,300'

export const SIGNED_IN_QUERY_KEY = ['landing', 'signed-in'] as const
