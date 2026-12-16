import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Section, Specimen } from './section.tsx'

export function SurfaceSection() {
  return (
    <Section
      title="Surface, radius, spacing"
      description="Flat: white on the ground with a 0.5px grey line (#DCDDDF). No glass, blur or shadow anywhere."
    >
      <div className="flex flex-col gap-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Card size="sm">
            <CardHeader>
              <CardTitle>White surface</CardTitle>
              <CardDescription>Cards, sheets, the composer, pills, inputs and icon buttons.</CardDescription>
            </CardHeader>
          </Card>
          <div className="flex flex-col gap-2">
            <span className="text-ui-strong">Radius</span>
            <span className="text-caption text-muted-foreground tabular-nums">
              32 big cards · 28 cards · 26 buttons · 22 icon buttons · 20 chips · 18 fields · 16 tiles
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-ui-strong">Spacing</span>
            <span className="text-caption text-muted-foreground tabular-nums">
              4-pt grid: 4 · 8 · 12 · 16 · 24 · 32 · 40. Screen gutter 16–24, card padding 20–24. Touch targets 44+.
            </span>
          </div>
        </div>
        <Specimen label='Card sizes: size="sm" (padding 20), default (radius 28, padding 24) and size="lg" (radius 32, the confirmation)'>
          <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-3">
            <Card size="sm">
              <CardHeader>
                <CardTitle>Small card</CardTitle>
                <CardDescription>Tighter spacing for dense layouts.</CardDescription>
              </CardHeader>
              <CardContent>Card content sits here.</CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Default card</CardTitle>
                <CardDescription>A title, a description and content.</CardDescription>
              </CardHeader>
              <CardContent>Card content sits here.</CardContent>
              <CardFooter>
                <Button size="sm">Action</Button>
              </CardFooter>
            </Card>
            <Card size="lg" aria-label="Order quote">
              <CardHeader>
                <CardTitle>Ember &amp; Leaf</CardTitle>
                <CardAction>
                  <Button variant="ghost">
                    <PencilSimpleIcon data-icon="inline-start" />
                    Change
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-col gap-1 text-reading">
                  <span className="flex justify-between gap-4"><span>Grilled chicken jollof bowl ×1</span><span>₦4,200</span></span>
                  <span className="flex justify-between gap-4"><span>Chilled zobo ×1</span><span>₦800</span></span>
                  <span className="flex justify-between gap-4 text-muted-foreground"><span>Delivery fee</span><span>₦900</span></span>
                </div>
                <Separator />
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-reading-strong">Total</span>
                  <span className="text-headline">₦5,900</span>
                </div>
                <Button variant="primary" className="mt-1 w-full">
                  Confirm order
                </Button>
                <p className="text-center text-small text-muted-foreground">Paid with your Chowdeck wallet</p>
              </CardContent>
            </Card>
          </div>
        </Specimen>
        <Specimen label="Dialog and tooltip">
          <div className="flex flex-wrap items-center gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button>Open dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Disconnect Chowdeck?</DialogTitle>
                  <DialogDescription>Chowder won’t be able to order for you until you connect again.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="ghost">Cancel</Button>
                  </DialogClose>
                  <Button variant="destructive">Disconnect</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost">Hover me</Button>
              </TooltipTrigger>
              <TooltipContent>Tooltip content</TooltipContent>
            </Tooltip>
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
