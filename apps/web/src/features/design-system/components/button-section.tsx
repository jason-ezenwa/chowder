import { ArrowClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowClockwise'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown'
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { Button } from '@/components/ui/button'
import { iconSizes, sizes, variants } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function ButtonSection() {
  return (
    <Section
      title="Buttons"
      description="Primary: one per screen, the only blue fill, a 52px pill, never an icon. Secondary: a 44px outline pill on a hairline. Secondary strong: the same with a darker 1px line, for the mist ground. Ghost is the text button, for low stakes. Destructive is red text only. Icon buttons are 44px round secondary buttons."
    >
      <div className="flex flex-col gap-8">
        <Specimen label="As on the board">
          <div className="flex max-w-md flex-col gap-3">
            <Button variant="primary" className="w-full">
              Confirm order
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button>
                <ArrowClockwiseIcon data-icon="inline-start" />
                Reorder
              </Button>
              <Button>Track</Button>
              <Button variant="ghost">Not now</Button>
              <Button variant="destructive">Disconnect</Button>
            </div>
          </div>
        </Specimen>
        {variants.map((variant) => (
          <Specimen key={variant} label={`variant="${variant}"`}>
            <div className="flex flex-wrap items-center gap-3">
              {sizes.map((size) => (
                <Button key={size} variant={variant} size={size}>
                  Button {size}
                </Button>
              ))}
              <Button variant={variant} disabled>
                Disabled
              </Button>
            </div>
          </Specimen>
        ))}
        <Specimen label='On mist: variant="secondary-strong", as in the landing hero'>
          <div className="flex w-fit rounded-2xl bg-mist p-6">
            <Button variant="secondary-strong" size="lg">
              Install Chowder
            </Button>
          </div>
        </Specimen>
        <Specimen label='Icon buttons: variant="secondary" in the top bar, primary for send, and the floating jump to latest'>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="icon-touch" aria-label="Back">
              <ArrowLeftIcon />
            </Button>
            {iconSizes.map((size) => (
              <Button key={size} size={size} aria-label={`Add (${size})`}>
                <PlusIcon />
              </Button>
            ))}
            <Button variant="primary" size="icon" aria-label="Send">
              <ArrowRightIcon weight="bold" />
            </Button>
            <Button size="icon-float" aria-label="Jump to the latest message">
              <CaretDownIcon />
            </Button>
          </div>
        </Specimen>
        <Specimen label="Icons: primary none, secondary and text leading, navigation trailing">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Get started</Button>
            <Button>
              <PlusIcon data-icon="inline-start" />
              New chat
            </Button>
            <Button variant="ghost">
              All orders
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </Specimen>
        <Specimen label="On phones the one primary goes full width at the foot of the screen, with a text button under it">
          <div className="flex w-90 max-w-full flex-col gap-2">
            <Button variant="primary" className="w-full">
              Get started
            </Button>
            <Button variant="ghost">I already have an account</Button>
          </div>
        </Specimen>
        <Specimen label='align="start": a full-width button at the top of a list'>
          <div className="flex w-64 flex-col">
            <Button variant="ghost" align="start" className="w-full">
              <PlusIcon data-icon="inline-start" />
              New chat
            </Button>
          </div>
        </Specimen>
        <Specimen label="Loading">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" loading>
              Placing order
            </Button>
            <Button loading>
              <ArrowClockwiseIcon data-icon="inline-start" />
              Reorder
            </Button>
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
