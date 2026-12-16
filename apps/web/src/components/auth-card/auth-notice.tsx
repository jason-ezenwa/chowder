import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import type { AuthNoticeProps } from './auth-card.types'
import { AuthPanel } from './auth-panel'
import { AuthShell } from './auth-shell'

export function AuthNotice({ title, description, action }: AuthNoticeProps) {
  return (
    <AuthShell>
      <AuthPanel
        title={title}
        description={description}
        actions={
          <Button asChild variant="primary" className="w-full">
            <Link to={action.to}>{action.label}</Link>
          </Button>
        }
      />
    </AuthShell>
  )
}
