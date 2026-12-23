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
import pepperedChickenPhoto from './assets/peppered-chicken.webp'
import egusiPlate from './assets/plate-egusi.webp'
import friedRicePlate from './assets/plate-fried-rice.webp'
import jollofDodoPlate from './assets/plate-jollof-dodo.webp'
import pepperedChickenPlate from './assets/plate-peppered-chicken.webp'
import shawarmaPlate from './assets/plate-shawarma.webp'
import prawnRicePhoto from './assets/prawn-rice.webp'
import riceStewPhoto from './assets/rice-stew.webp'
import shawarmaPhoto from './assets/shawarma.webp'
import spaghettiPhoto from './assets/spaghetti.webp'
import wingsPhoto from './assets/wings.webp'
import type { LandingAsk, LandingDish, LandingDishKey, Lunch, WeekPick } from './landing.types'

// Stock photos; sources in assets/CREDITS.md.
export const DISHES: Record<LandingDishKey, LandingDish> = {
  'jollof-grill': { photo: jollofGrillPhoto, name: 'Jollof rice & chicken skewers', restaurant: 'Mama Tee’s Kitchen', price: '₦5,500' },
  'jollof-dodo': { photo: jollofDodoPhoto, name: 'Jollof rice & dodo', restaurant: 'The Jollof Spot', price: '₦4,800' },
  'fried-rice': { photo: friedRicePhoto, name: 'Fried rice', restaurant: 'Rice Republic', price: '₦4,500' },
  egusi: { photo: egusiPhoto, name: 'Egusi & assorted', restaurant: 'Mama Tee’s Kitchen', price: '₦5,500' },
  shawarma: { photo: shawarmaPhoto, name: 'Chicken shawarma', restaurant: 'Grill Theory', price: '₦3,500' },
  'peppered-chicken': { photo: pepperedChickenPhoto, name: 'Peppered chicken', restaurant: 'Grill Theory', price: '₦4,800' },
  'rice-stew': { photo: riceStewPhoto, name: 'Rice & stew', restaurant: 'Bukka Republic', price: '₦4,200' },
  'prawn-rice': { photo: prawnRicePhoto, name: 'Rice & prawns', restaurant: 'Wok This Way', price: '₦5,200' },
  wings: { photo: wingsPhoto, name: 'Sticky wings', restaurant: 'Wok This Way', price: '₦4,500' },
  spaghetti: { photo: spaghettiPhoto, name: 'Spaghetti & stew', restaurant: 'Pasta Yard', price: '₦4,600' },
}

// The hero's chats, played once. turn starts each 2.8s after the last, the first 1.4s early so the page opens on it
// answered. The lunch-word keyframes (index.css) and the headline's resting place are set for exactly five.
export const LUNCHES: readonly Lunch[] = [
  {
    word: 'jollof rice.',
    ask: 'Something with rice, under ₦5k',
    picks: ['rice-stew', 'jollof-dodo', 'fried-rice'],
    choice: 'The jollof and dodo, please',
    plate: jollofDodoPlate,
    turn: '[--turn:-1.4s]',
  },
  {
    word: 'shawarma.',
    ask: 'Anything but rice today',
    picks: ['shawarma', 'wings', 'spaghetti'],
    choice: 'Shawarma, please',
    plate: shawarmaPlate,
    turn: '[--turn:1.4s]',
  },
  {
    word: 'fried rice.',
    ask: 'Rice again, but not jollof',
    picks: ['prawn-rice', 'rice-stew', 'fried-rice'],
    choice: 'The fried rice, please',
    plate: friedRicePlate,
    turn: '[--turn:4.2s]',
  },
  {
    word: 'egusi.',
    ask: 'I miss home food',
    picks: ['jollof-dodo', 'egusi', 'rice-stew'],
    choice: 'The egusi, please',
    plate: egusiPlate,
    turn: '[--turn:7s]',
  },
  {
    word: 'peppered chicken.',
    ask: 'Make it spicy today',
    picks: ['peppered-chicken', 'wings', 'jollof-dodo'],
    choice: 'Peppered chicken, please',
    plate: pepperedChickenPlate,
    turn: '[--turn:9.8s]',
  },
]

export const WHICH_ONE = 'All about 25 minutes away. Which one?'

export const HEADLINE_LEAD = 'Today’s lunch:'
// Where the headline stops after the last dish, and all that screen readers hear.
export const HEADLINE_END = 'sorted.'
export const HEADLINE = `${HEADLINE_LEAD} ${HEADLINE_END}`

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
