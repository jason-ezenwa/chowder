import { zodResolver } from '@hookform/resolvers/zod'
import { APP_CONFIG, INVALID_NAME_CODE, USER_NAME_INVALID_MESSAGE } from '@chowder/contracts'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { AuthCard } from '@/components/auth-card/auth-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input/password-input'
import type { VerifyEmailState } from '@/features/email-verification/email-verification.types'
import { authClient } from '@/lib/auth-client'
import { PASSWORD_MIN_LENGTH, PATHS, SIGN_UP_ERRORS } from '@/lib/auth/auth.constants'
import { signUpSchema } from '@/lib/auth/auth-schemas'
import type { SignUpProblem, SignUpValues } from '@/lib/auth/auth.types'

export function SignUpPage() {
  const navigate = useNavigate()
  const [problem, setProblem] = useState<SignUpProblem | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  })

  async function onSubmit({ name, email, password }: SignUpValues) {
    setProblem(null)

    const { error } = await authClient.signUp.email({
      name,
      email,
      password,
    })

    // The server's name check, for anything the form's own check let through.
    if (error?.code === INVALID_NAME_CODE) {
      setError('name', { message: error.message ?? USER_NAME_INVALID_MESSAGE })
      return
    }

    if (error) {
      setProblem({
        kind: 'error',
        message: SIGN_UP_ERRORS[error.status] ?? 'We could not create your account. Try again.',
      })
      return
    }

    // No session yet, and the same answer for an email that already has an account.
    navigate(PATHS.verifyEmail, { state: { email, from: 'sign-up' } satisfies VerifyEmailState })
  }

  return (
    <AuthCard
      barTitle="Step 1 of 2"
      title="Create your account"
      description={`So ${APP_CONFIG.name} can remember what you like.`}
      submitLabel="Create account"
      submitting={isSubmitting}
      onSubmit={handleSubmit(onSubmit)}
      alternative={
        <Button asChild variant="ghost">
          <Link to={PATHS.signIn}>I already have an account</Link>
        </Button>
      }
    >
      <FieldGroup>
        {problem?.kind === 'error' ? (
          <Alert variant="destructive">
            <AlertDescription>{problem.message}</AlertDescription>
          </Alert>
        ) : null}
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="name">Your name</FieldLabel>
          <Input id="name" autoComplete="name" aria-invalid={Boolean(errors.name)} {...register('name')} />
          <FieldError errors={[errors.name]} />
        </Field>
        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field data-invalid={Boolean(errors.password)}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          {errors.password ? (
            <FieldError errors={[errors.password]} />
          ) : (
            <FieldDescription>At least {PASSWORD_MIN_LENGTH} characters.</FieldDescription>
          )}
        </Field>
      </FieldGroup>
    </AuthCard>
  )
}
