import { APP_CONFIG } from '@chowder/contracts'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { INSTALL_GUIDES } from '../install-app.constants'
import type { InstallGuideSheetProps } from '../install-app.types'

// The steps to install Chowder where the browser has no install button of its own.
export function InstallGuideSheet({ guide, open, onOpenChange }: InstallGuideSheetProps) {
  const { line, steps } = INSTALL_GUIDES[guide]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom">
        <SheetTitle className="text-doc-title">Install {APP_CONFIG.name}</SheetTitle>
        <SheetDescription className="mt-1 text-caption">{line}</SheetDescription>
        <ol className="mt-4 flex list-decimal flex-col gap-2 pl-5 text-reading">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </SheetContent>
    </Sheet>
  )
}
