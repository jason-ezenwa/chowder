import type { ThrottlerModuleOptions } from '@nestjs/throttler';
import { userTracker } from './user-tracker';

const HOUR_MS = 60 * 60 * 1000;

// The module needs a default throttler; every throttled route overrides it.
export const THROTTLER_OPTIONS = {
  throttlers: [{ ttl: HOUR_MS, limit: 60 }],
  getTracker: userTracker,
} satisfies ThrottlerModuleOptions;
