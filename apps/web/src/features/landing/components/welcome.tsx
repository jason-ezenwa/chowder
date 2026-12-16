import { APP_CONFIG } from '@chowder/contracts'
import { Link } from 'react-router'
import { Mark } from '@/components/brand/mark'
import { Button } from '@/components/ui/button'
import { List, ListRow, ListRowContent, ListRowIcon, ListRowTitle } from '@/components/ui/list'
import { PATHS } from '@/lib/auth/auth.constants'
import { WELCOME_POINTS } from '../landing.constants'

// The first screen: what Chowder is, then the way in.
export function Welcome() {
  return (
    <div className="flex min-h-svh justify-center">
      <main className="flex w-full max-w-md flex-col px-6 pt-24 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <Mark size="lg" />
        <h1 className="mt-8 text-display">{APP_CONFIG.name}</h1>
        <p className="mt-3 text-lede text-muted-foreground">
          Say what you feel like. {APP_CONFIG.name} picks something good nearby, and orders it when you say yes.
        </p>
        <List className="mt-10">
          {WELCOME_POINTS.map(({ label, icon: Icon }) => (
            <ListRow key={label}>
              <ListRowIcon variant="brand">
                <Icon weight="fill" />
              </ListRowIcon>
              <ListRowContent>
                <ListRowTitle className="text-reading">{label}</ListRowTitle>
              </ListRowContent>
            </ListRow>
          ))}
        </List>
        <div className="mt-auto flex flex-col items-stretch gap-2 pt-10">
          <Button asChild variant="primary">
            <Link to={PATHS.signUp}>Get started</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to={PATHS.signIn}>I already have an account</Link>
          </Button>
        </div>
      </main>
    </div>
  )
}
