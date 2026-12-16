import { Mark } from '@/components/brand/mark'
import { ButtonSection } from '@/features/design-system/components/button-section'
import { ChatSection } from '@/features/design-system/components/chat-section'
import { ColorSection } from '@/features/design-system/components/color-section'
import { principles } from '@/features/design-system/design-system.constants'
import { FeedbackSection } from '@/features/design-system/components/feedback-section'
import { FormSection } from '@/features/design-system/components/form-section'
import { ListSection } from '@/features/design-system/components/list-section'
import { NavigationSection } from '@/features/design-system/components/navigation-section'
import { SurfaceSection } from '@/features/design-system/components/surface-section'
import { TypeSection } from '@/features/design-system/components/type-section'

// The reference for every token and primitive. A new primitive or variant is
// added here in every state before a screen uses it.
export function Component() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-7 px-4 py-10 sm:px-6 lg:px-16 lg:py-16">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <Mark size="lg" />
          <div className="flex flex-col gap-1.5">
            <h1 className="text-display">Chowder design system</h1>
            <p className="text-lede text-muted-foreground">Frost Sky. Geist. Flat white surfaces on hairlines, over a pale sky ground.</p>
          </div>
        </div>
        <ol className="flex max-w-140 list-decimal flex-col pl-5 text-ui">
          {principles.map((principle) => (
            <li key={principle}>{principle}</li>
          ))}
        </ol>
      </header>
      <ColorSection />
      <TypeSection />
      <SurfaceSection />
      <ButtonSection />
      <FormSection />
      <ListSection />
      <ChatSection />
      <FeedbackSection />
      <NavigationSection />
    </main>
  )
}
