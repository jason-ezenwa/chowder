// Every taste edit shares this key, so a save knows whether another is still on its way.
export const UPDATE_TASTES_MUTATION_KEY = ['profiles', 'me', 'update'] as const

export const SAVE_FAILED_MESSAGE = "We couldn't save that change. Try again."
