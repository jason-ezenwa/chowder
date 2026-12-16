import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut'
import { SlidersHorizontalIcon } from '@phosphor-icons/react/dist/csr/SlidersHorizontal'
import { Link } from 'react-router'
import {
  List,
  ListRow,
  ListRowCaret,
  ListRowContent,
  ListRowDescription,
  ListRowIcon,
  ListRowTitle,
} from '@/components/ui/list'
import { ChowdeckLinks } from '@/features/chowdeck/components/chowdeck-links'
import { tastesSummary } from '@/features/tastes/tastes.utils'
import { useSignOut } from '@/hooks/use-sign-out'
import { PATHS } from '@/lib/auth/auth.constants'
import { useProfile } from '../hooks/use-profile'

// The rows under the profile header: Preferences with the tastes in one line, Chowdeck, then sign out.
export function ProfileLinks() {
  const { data: profile } = useProfile()
  const signOut = useSignOut()

  return (
    <>
      <List>
        <ListRow asChild>
          <Link to={PATHS.preferences}>
            <ListRowIcon>
              <SlidersHorizontalIcon />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>Preferences</ListRowTitle>
              {profile ? <ListRowDescription>{tastesSummary(profile)}</ListRowDescription> : null}
            </ListRowContent>
            <ListRowCaret />
          </Link>
        </ListRow>
      </List>
      <ChowdeckLinks />
      <List>
        <ListRow asChild>
          <button type="button" className="text-left" onClick={() => void signOut()}>
            <ListRowIcon>
              <SignOutIcon />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>Sign out</ListRowTitle>
            </ListRowContent>
          </button>
        </ListRow>
      </List>
    </>
  )
}
