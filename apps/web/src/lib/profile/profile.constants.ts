export const HTTP_CONFLICT = 409

// How long the Profile page trusts the profile it has. Edits made here update the cache straight away,
// so this only bounds how long an edit from another tab or device takes to show.
export const PROFILE_STALE_TIME_MS = 60_000
