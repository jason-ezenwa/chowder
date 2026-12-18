import { createBrowserRouter, type RouteObject } from 'react-router'
import { finishConnectLoader } from './features/chowdeck/connect/finish-connect-loader.ts'
import { AppLayout } from './layouts/app-layout.tsx'
import { RootErrorBoundary, RootHydrateFallback, RootLayout } from './layouts/root-layout.tsx'
import { PATHS } from './lib/auth/auth.constants.ts'
import {
  requireNoProfile,
  requireNoSession,
  requireProfile,
  requireSession,
  sequence,
} from './lib/auth/session-loaders.ts'
import { ChowdeckAddressPage } from './pages/connect/chowdeck/address/index.tsx'
import { ChowdeckCallbackPage } from './pages/connect/chowdeck/callback/index.tsx'
import { ConnectChowdeckPage } from './pages/connect/chowdeck/index.tsx'
import { EmailVerifiedPage } from './pages/email-verified/index.tsx'
import { ForgotPasswordPage } from './pages/forgot-password/index.tsx'
import { HomePage } from './pages/home/index.tsx'
import { LandingPage } from './pages/landing/index.tsx'
import { OnboardingConnectPage } from './pages/onboarding/connect/index.tsx'
import { OnboardingPage } from './pages/onboarding/index.tsx'
import { OrderDetailPage } from './pages/orders/detail/index.tsx'
import { OrdersPage } from './pages/orders/index.tsx'
import { ProfilePage } from './pages/profile/index.tsx'
import { ConfirmAddressPage } from './pages/profile/delivery-addresses/add/confirm/index.tsx'
import { AddAddressPage } from './pages/profile/delivery-addresses/add/index.tsx'
import { DeliveryAddressesPage } from './pages/profile/delivery-addresses/index.tsx'
import { ConnectedAppsPage } from './pages/profile/connected-apps/index.tsx'
import { MealPlanPage } from './pages/profile/meal-plan/index.tsx'
import { PreferencesPage } from './pages/profile/preferences/index.tsx'
import { ResetPasswordPage } from './pages/reset-password/index.tsx'
import { SignInPage } from './pages/sign-in/index.tsx'
import { SignUpPage } from './pages/sign-up/index.tsx'
import { VerifyEmailPage } from './pages/verify-email/index.tsx'

// The design system page is a development aid, so it is left out of production builds.
const developmentRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/design-system',
        lazy: () => import('./pages/design-system/index.tsx'),
        hydrateFallbackElement: <p className="m-auto text-ui text-muted-foreground">Loading…</p>,
      },
    ]
  : []

export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    HydrateFallback: RootHydrateFallback,
    ErrorBoundary: RootErrorBoundary,
    children: [
      {
        Component: AppLayout,
        loader: sequence(requireSession, requireProfile),
        children: [
          { path: PATHS.home, Component: HomePage },
          { path: PATHS.orders, Component: OrdersPage },
          { path: PATHS.orderDetail, Component: OrderDetailPage },
          { path: PATHS.profile, Component: ProfilePage },
          { path: PATHS.preferences, Component: PreferencesPage },
          { path: PATHS.connectedApps, Component: ConnectedAppsPage },
          { path: PATHS.mealPlan, Component: MealPlanPage },
          { path: PATHS.deliveryAddresses, Component: DeliveryAddressesPage },
        ],
      },
      // No loader, so the page shows even while the API wakes up.
      { path: PATHS.landing, Component: LandingPage },
      { path: PATHS.onboarding, loader: sequence(requireSession, requireNoProfile), Component: OnboardingPage },
      // The connect flow and adding an address are full screens, without the bottom nav.
      { path: PATHS.onboardingConnect, loader: sequence(requireSession, requireProfile), Component: OnboardingConnectPage },
      { path: PATHS.connectChowdeck, loader: sequence(requireSession, requireProfile), Component: ConnectChowdeckPage },
      {
        path: PATHS.chowdeckCallback,
        loader: async (args) => {
          await sequence(requireSession, requireProfile)()
          return finishConnectLoader(args)
        },
        Component: ChowdeckCallbackPage,
      },
      { path: PATHS.chowdeckAddress, loader: sequence(requireSession, requireProfile), Component: ChowdeckAddressPage },
      { path: PATHS.addAddress, loader: sequence(requireSession, requireProfile), Component: AddAddressPage },
      { path: PATHS.confirmAddress, loader: sequence(requireSession, requireProfile), Component: ConfirmAddressPage },
      { path: PATHS.signIn, loader: requireNoSession, Component: SignInPage },
      { path: PATHS.signUp, loader: requireNoSession, Component: SignUpPage },
      { path: PATHS.verifyEmail, Component: VerifyEmailPage },
      // The link signs the user in, so they go straight on to the app.
      { path: PATHS.emailVerified, loader: requireNoSession, Component: EmailVerifiedPage },
      { path: PATHS.forgotPassword, loader: requireNoSession, Component: ForgotPasswordPage },
      { path: PATHS.resetPassword, Component: ResetPasswordPage },
      ...developmentRoutes,
    ],
  },
]

export const router = createBrowserRouter(routes)
