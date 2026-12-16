import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentUser } from '@/hooks/use-current-user'
import { getInitials } from '@/lib/get-initials'

// The top of the profile: the initials, the name and the email under it.
export function AccountHeader() {
  const { data: user } = useCurrentUser()

  return (
    <div className="flex items-center gap-4 px-2">
      <Avatar size="xl" aria-hidden="true">
        <AvatarFallback>{user ? getInitials(user.name) : null}</AvatarFallback>
      </Avatar>
      {user ? (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-section">{user.name}</span>
          <span className="text-ui wrap-anywhere text-muted-foreground">{user.email}</span>
        </span>
      ) : (
        <span className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-52" />
        </span>
      )}
    </div>
  )
}
