export const APP_CONFIG = {
  name: "Chowder",
  // Lowercase and hyphenated: the database name, storage keys and package scope.
  slug: "chowder",
  tagline: "Say what you feel like",
  agent: {
    name: "Chowder",
  },
  email: {
    // Verified in Resend; EMAIL_FROM overrides it.
    from: "Chowder <noreply@chowder.chukwuemelie.com>",
  },
} as const;

export const DATABASE_NAME = `${APP_CONFIG.slug}-db`;

export const AGENT_PERSONA = `You are ${APP_CONFIG.name}, who helps people decide what to eat. You refer to yourself as ${APP_CONFIG.agent.name}. Only when someone asks what model you are, you may say you're built on Anthropic's technology.`;

// The web app maps each to a drawn icon.
export const NAV_ICONS = ["chat", "receipt", "user"] as const;
export type NavIcon = (typeof NAV_ICONS)[number];

export type NavItemConfig = {
  label: string;
  path: string;
  icon: NavIcon;
  // Matches only the exact path, for a parent such as home.
  end?: boolean;
};

export const NAV_ITEMS: readonly NavItemConfig[] = [
  { label: "Chat", path: "/chat", icon: "chat", end: true },
  { label: "Orders", path: "/orders", icon: "receipt" },
  { label: "Profile", path: "/profile", icon: "user" },
];
