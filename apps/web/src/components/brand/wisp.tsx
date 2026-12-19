import { cn } from '@/lib/utils'
import happy from './wisp/wisp-happy.webp'
import hungry from './wisp/wisp-hungry.webp'
import loading from './wisp/wisp-loading.webp'
import oops from './wisp/wisp-oops.webp'
import wink from './wisp/wisp-wink.webp'

// Wisp, the steam off your lunch. Only in the first chat, the slow first load, the error screen and the landing page.
// Decorative: the words beside it carry the meaning. Motion stops for reduced motion.
const POSES = {
  happy: { src: happy, width: 78, height: 104, motion: 'motion-safe:animate-wisp-float' },
  hungry: { src: hungry, width: 58, height: 72, motion: 'motion-safe:animate-wisp-float' },
  visiting: { src: hungry, width: 81, height: 100, motion: '' },
  loading: { src: loading, width: 56, height: 74, motion: 'motion-safe:animate-wisp-float' },
  wink: { src: wink, width: 62, height: 64, motion: 'motion-safe:animate-wisp-float' },
  oops: { src: oops, width: 79, height: 104, motion: 'motion-safe:animate-wisp-wobble origin-bottom' },
} as const

type WispPose = keyof typeof POSES

export function Wisp({ pose, className, onAnimationEnd }: { pose: WispPose; className?: string; onAnimationEnd?: () => void }) {
  const { src, width, height, motion } = POSES[pose]
  return <img src={src} alt="" aria-hidden="true" width={width} height={height} data-slot="wisp" className={cn('block', motion, className)} onAnimationEnd={onAnimationEnd} />
}

// A slow load: Wisp floating inside a spinning ring.
export function WispLoader({ className }: { className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('relative flex size-30 items-center justify-center', className)}>
      <span aria-hidden="true" className="absolute inset-0 rounded-full border-4 border-brand-tint" />
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary border-r-primary motion-safe:animate-spin motion-safe:[animation-duration:1.1s]"
      />
      <Wisp pose="loading" className="relative" />
    </div>
  )
}
