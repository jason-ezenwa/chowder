import { BrainIcon } from '@phosphor-icons/react/dist/csr/Brain'
import { CalendarBlankIcon } from '@phosphor-icons/react/dist/csr/CalendarBlank'
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check'
import { HouseIcon } from '@phosphor-icons/react/dist/csr/House'
import { MopedIcon } from '@phosphor-icons/react/dist/csr/Moped'
import { PlugsConnectedIcon } from '@phosphor-icons/react/dist/csr/PlugsConnected'
import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut'
import { SlidersHorizontalIcon } from '@phosphor-icons/react/dist/csr/SlidersHorizontal'
import { StorefrontIcon } from '@phosphor-icons/react/dist/csr/Storefront'

export const SPECIMEN_DIETS = [
  { value: 'none', label: 'No restrictions' },
  { value: 'halal', label: 'Halal' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'pescatarian', label: 'Pescatarian' },
] as const

export const SPECIMEN_LEAVE_OUT = [
  { value: 'pork', label: 'Pork' },
  { value: 'shellfish', label: 'Shellfish' },
  { value: 'peanuts', label: 'Peanuts' },
  { value: 'okra', label: 'Okra' },
  { value: 'very-spicy', label: 'Very spicy' },
] as const

export const SPECIMEN_SPEND = [
  { value: '3k', label: '₦3k' },
  { value: '5k', label: '₦5k' },
  { value: '8k', label: '₦8k' },
  { value: 'any', label: 'Any' },
] as const

export const SPECIMEN_AREAS = [
  { value: 'ikeja', label: 'Ikeja' },
  { value: 'lekki', label: 'Lekki' },
  { value: 'surulere', label: 'Surulere' },
  { value: 'victoria-island', label: 'Victoria Island' },
  { value: 'yaba', label: 'Yaba' },
] as const

export const variants = ['primary', 'secondary', 'ghost', 'destructive', 'link', 'brand', 'surface'] as const
export const sizes = ['sm', 'default', 'lg'] as const
export const iconSizes = ['icon-sm', 'icon', 'icon-touch', 'icon-lg'] as const

// The Frost Sky palette, each with the one job it does.
export const palette = [
  { name: 'Ground', value: '#FFFFFF', role: 'Every screen, flat', swatch: 'bg-background border border-border' },
  { name: 'Mist', value: '#EAF4FB', role: 'Landing page hero and close, and the posters. Never inside the app', swatch: 'bg-mist' },
  { name: 'Surface', value: '#FFFFFF', role: 'Cards, sheets, composer, back button, pills and fields, on a 0.5px Line', swatch: 'surface' },
  { name: 'Fill', value: '#E3ECF5', role: 'Selected tab, icon tiles, avatars', swatch: 'bg-fill' },
  { name: 'Brand tint', value: '#E3F3FC', role: 'Selected chips, segments and nav tab, ink #085A91', swatch: 'bg-brand-tint' },
  { name: 'Quiet', value: '#E9EEF4', role: 'Chip input tokens and loading placeholders', swatch: 'bg-quiet' },
  { name: 'You', value: '#D5E4F2', role: 'Your message bubble', swatch: 'bg-user-bubble' },
  { name: 'Line', value: '#DCDDDF', role: 'Every border and divider, 0.5px, neutral grey; a switch when off', swatch: 'bg-border' },
  { name: 'Soft ink', value: '#4A5B6E', role: 'Meta and hints, 6.6:1', swatch: 'bg-muted-foreground' },
  { name: 'Ink', value: '#14263B', role: 'Text', swatch: 'bg-foreground' },
  { name: 'Primary', value: '#0074DA', role: 'Primary actions, selections, switches, the live bar, the logo. White on it 4.66:1', swatch: 'bg-primary' },
  { name: 'Danger', value: '#B3261E', role: 'Destructive text only', swatch: 'bg-destructive' },
]

// Icon accents: what a thing is, as its icon on a tint of the same hue. Never a large fill, never on text.
export const iconAccents = [
  { tone: 'neutral', icon: CheckIcon, value: 'Ink on #E3ECF5', role: 'Most icons: nav, tool steps, Preferences, addresses, steps passed' },
  { tone: 'orange', icon: MopedIcon, value: '#E8710A on #FFEEDD', role: 'Dishes with no photo, Lunch under ₦5k, the rider while on the way' },
  { tone: 'green', icon: HouseIcon, value: '#2E9B57 on #E3F5E9', role: 'Something light, Delivered once it is' },
  { tone: 'violet', icon: StorefrontIcon, value: '#6E56CF on #EFEBFC', role: 'The restaurant badge on the confirmation card' },
  { tone: 'blue', icon: PlugsConnectedIcon, value: '#0074DA on #E3F3FC', role: 'Plan this week’s lunches, Meal plan and Connected apps in Profile' },
  { tone: 'red', icon: SignOutIcon, value: '#B3261E on #FCEBEA', role: 'Sign out' },
] as const

export const semanticTokens = [
  { name: 'background', swatch: 'bg-background text-foreground border border-border' },
  { name: 'mist', swatch: 'bg-mist text-foreground' },
  { name: 'surface', swatch: 'surface text-foreground' },
  { name: 'card', swatch: 'surface text-card-foreground' },
  { name: 'popover', swatch: 'surface text-popover-foreground' },
  { name: 'sheet', swatch: 'surface text-foreground' },
  { name: 'fill', swatch: 'bg-fill text-foreground' },
  { name: 'quiet / muted', swatch: 'bg-quiet text-muted-foreground' },
  { name: 'user-bubble', swatch: 'bg-user-bubble text-foreground' },
  { name: 'brand-tint', swatch: 'bg-brand-tint text-brand-ink' },
  { name: 'primary', swatch: 'bg-primary text-primary-foreground' },
  { name: 'brand', swatch: 'bg-brand text-brand-foreground' },
  { name: 'status-ready', swatch: 'bg-status-ready text-status-ready-foreground' },
  { name: 'status-working', swatch: 'bg-status-working text-status-working-foreground' },
  { name: 'success-tint', swatch: 'bg-success-tint text-success-ink' },
  { name: 'warning-tint', swatch: 'bg-warning-tint text-warning-ink' },
  { name: 'destructive-tint', swatch: 'bg-destructive-tint text-destructive-ink' },
]

export const alertVariants = ['default', 'success', 'warning', 'destructive'] as const

export const badgeVariants = ['ready', 'working', 'neutral', 'brand', 'live'] as const

export const principles = [
  'Blue marks what you act on and what you picked: primary actions, selections, switches, the live order.',
  'Everything else is ink, soft ink, hairlines and flat white surfaces.',
  'Chowder speaks in plain text. Only the confirmation is a card.',
  'Numbers that get compared line up: tabular figures.',
]

export const profileRows = [
  { title: 'Meal plan', description: 'This week · ₦25,000', icon: CalendarBlankIcon, tone: 'blue' },
  { title: 'Preferences', description: 'Halal · no pork or okra · ₦5k', icon: SlidersHorizontalIcon },
  { title: 'Memory', description: '6 things Chowder remembers', icon: BrainIcon },
  { title: 'Connected apps', description: 'Chowdeck · Not connected', icon: PlugsConnectedIcon, tone: 'blue' },
  { title: 'Sign out', description: 'On this device', icon: SignOutIcon, tone: 'red' },
] as const

export const settingRows = [
  { title: 'Usual spend on a meal', value: '₦5,000' },
  { title: 'Lunch time', value: '12:30 pm' },
  { title: 'Spice', value: 'Medium' },
]

export const dishRows = [
  { title: 'Grilled chicken jollof bowl', restaurant: 'Ember & Leaf', price: '₦4,200' },
  { title: 'Beef suya salad', restaurant: 'Kilo Grill', price: '₦5,000' },
]

export const roles = [
  { role: 'text-display-xl', name: 'Display XL', spec: '104 / 300 / −5% · tabular', use: 'Arrival time', sample: '1:24' },
  { role: 'text-display-lg', name: 'Display', spec: '56 / 400 / −3% · tabular', use: 'Plan total', sample: '₦25,000' },
  { role: 'text-display', name: 'Welcome', spec: '44 / 600 / −3%', use: 'The big welcome name', sample: 'Chowder' },
  { role: 'text-headline', name: 'Headline', spec: '32 / 500 / −2% · tabular', use: 'Card totals, greetings', sample: '₦5,900' },
  { role: 'text-title', name: 'Screen title', spec: '28 / 600 / −2%', use: 'Single-action screens', sample: 'Create your account' },
  { role: 'text-doc-title', name: 'Title', spec: '20 / 500', use: 'Card, dialog and panel titles', sample: 'Ember & Leaf' },
  { role: 'text-bar-title', name: 'Bar title', spec: '17 / 600', use: 'A top bar', sample: 'Step 1 of 3' },
  { role: 'text-reading', name: 'Body', spec: '16 / 400', use: 'Messages, rows', sample: 'Smoky, light on oil, about 25 minutes away.' },
  { role: 'text-reading-strong', name: 'Body strong', spec: '16 / 500', use: 'A list row’s title', sample: 'Meal plan' },
  { role: 'text-button-lg', name: 'Label large', spec: '17 / 600', use: 'The primary pill', sample: 'Confirm order' },
  { role: 'text-button', name: 'Label', spec: '15 / 600', use: 'Secondary and text buttons', sample: 'Not now' },
  { role: 'text-tab', name: 'Tab', spec: '15 / 500, 600 when selected', use: 'Tabs, chips, segments', sample: 'Orders' },
  { role: 'text-group-label', name: 'Group label', spec: '15 / 600 · sentence case', use: 'Above chips and rows', sample: 'Leave out' },
  { role: 'text-ui', name: 'Interface', spec: '15 / 400', use: 'Menus, controls', sample: 'Lagos · Weekday lunches' },
  { role: 'text-caption', name: 'Caption', spec: '14 / 400', use: 'A row’s second line, meta', sample: 'Kilo Grill · Yesterday' },
  { role: 'text-small', name: 'Caption small', spec: '13 / 400', use: 'Helper text, hints', sample: 'At least 8 characters.' },
  { role: 'text-small-strong', name: 'Field label', spec: '13 / 600', use: 'Above a field, in soft ink', sample: 'Email' },
  { role: 'text-label', name: 'Meta', spec: '13 / 400 · tabular', use: 'Dates, sizes, versions', sample: '22 Nov · 12:30 pm' },
  { role: 'text-pill', name: 'Pill', spec: '13 / 600', use: 'Status pills', sample: 'Ready' },
  { role: 'text-wordmark', name: 'Wordmark', spec: '17 / 600 / −1%', use: 'Beside the mark', sample: 'Chowder' },
  { role: 'text-field', name: 'Field', spec: '16 / 24', use: 'Typed text', sample: 'Message Chowder' },
]
