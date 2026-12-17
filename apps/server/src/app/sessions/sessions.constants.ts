export const MESSAGE_ROLES = ['user', 'assistant'] as const;

// Messages ordered by when they were stored; ties fall back to the id, so
// pages never skip or repeat a message.
export const OLDEST_FIRST = { createdAt: 1, _id: 1 } as const;
export const NEWEST_FIRST = { createdAt: -1, _id: -1 } as const;
