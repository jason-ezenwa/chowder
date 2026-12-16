import { APP_CONFIG } from '@chowder/contracts';

export const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

// The sender unless EMAIL_FROM overrides it.
export const DEFAULT_EMAIL_FROM = APP_CONFIG.email.from;

export const RESEND_TIMEOUT_MS = 10_000;

// Mirrors the web app's tokens. Inline styles only: email clients strip stylesheets.
export const COLORS = {
  ground: '#eef3f9',
  card: '#ffffff',
  line: '#d3dee9',
  ink: '#14263b',
  inkSoft: '#4a5b6e',
  primary: '#2d73b4',
  onPrimary: '#ffffff',
} as const;

// Geist where the reader has it installed, else system fallbacks.
export const FONT_STACK =
  "'Geist','Helvetica Neue',Helvetica,Arial,sans-serif";
