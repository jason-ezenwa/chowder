import { ChatCircleIcon } from '@phosphor-icons/react/dist/csr/ChatCircle'
import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt'
import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut'
import { UserCircleIcon } from '@phosphor-icons/react/dist/csr/UserCircle'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { BottomNav, BottomNavItem } from '@/components/ui/bottom-nav'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Meter } from '@/components/ui/meter'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Section, Specimen } from './section.tsx'

export function NavigationSection() {
  return (
    <Section title="Navigation" description="Avatars on the neutral fill, the account menu, the phone menu sheet, tabs on an outlined track, the bottom nav and meters.">
      <div className="flex flex-col gap-6">
        <Specimen label="Avatar sizes">
          <div className="flex items-center gap-3">
            <Avatar size="sm">
              <AvatarFallback>AO</AvatarFallback>
            </Avatar>
            <Avatar>
              <AvatarFallback>AO</AvatarFallback>
            </Avatar>
            <Avatar size="lg">
              <AvatarFallback>AO</AvatarFallback>
            </Avatar>
            <Avatar size="xl">
              <AvatarFallback>TA</AvatarFallback>
            </Avatar>
          </div>
        </Specimen>
        <Specimen label="Dropdown menu and sheet">
          <div className="flex flex-wrap items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button>Open menu</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>
                  <span className="text-ui-strong">Tolu Adeyemi</span>
                  <span className="text-small text-muted-foreground">tolu@example.com</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <SignOutIcon aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Sheet>
              <SheetTrigger asChild>
                <Button>Open sheet</Button>
              </SheetTrigger>
              <SheetContent className="gap-1 p-4">
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription>On phones the sidebar opens here.</SheetDescription>
              </SheetContent>
            </Sheet>
            <Sheet>
              <SheetTrigger asChild>
                <Button>Open bottom sheet</Button>
              </SheetTrigger>
              <SheetContent side="bottom">
                <SheetTitle className="text-doc-title">Pay with</SheetTitle>
                <SheetDescription className="mt-1 text-caption">side="bottom": a choice from a card, such as how to pay.</SheetDescription>
              </SheetContent>
            </Sheet>
          </div>
        </Specimen>
        <Specimen label="Tabs: the selected tab takes the neutral fill">
          <Tabs defaultValue="week">
            <TabsList aria-label="Plan">
              <TabsTrigger value="week">This week</TabsTrigger>
              <TabsTrigger value="next">Next week</TabsTrigger>
            </TabsList>
          </Tabs>
        </Specimen>
        <Specimen label='Bottom nav: the flat bar at the foot of the app, on the ground. The current page, aria-current="page", sits on the brand tint with its icon filled'>
          <BottomNav aria-label="Main" className="max-w-sm">
            <BottomNavItem asChild>
              <a href="#">
                <ChatCircleIcon aria-hidden="true" />
                Chat
              </a>
            </BottomNavItem>
            <BottomNavItem asChild>
              <a href="#">
                <ReceiptIcon aria-hidden="true" />
                Orders
              </a>
            </BottomNavItem>
            <BottomNavItem asChild>
              <a href="#" aria-current="page">
                <UserCircleIcon weight="fill" aria-hidden="true" />
                Profile
              </a>
            </BottomNavItem>
          </BottomNav>
        </Specimen>
        <Specimen label="Meters: fill track (on a card), line track (on the ground)">
          <div className="flex max-w-60 flex-col gap-3">
            <Meter min={0} max={10} value={4} aria-label="Orders this week" />
            <Meter track="line" min={0} max={100} value={79} aria-label="Progress" />
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
