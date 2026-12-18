import { APP_CONFIG } from '@chowder/contracts'
import { Mark } from '@/components/brand/mark'

export function LandingFooter() {
  return (
    <footer className="border-t px-6 pt-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-xl items-center">
        <span className="flex items-center gap-2 text-wordmark">
          <Mark className="size-6 rounded-[8px] [&>svg]:size-3.5" />
          {APP_CONFIG.name}
        </span>
      </div>
    </footer>
  )
}
