// Every icon a tool may name, each drawn by the web app. `note` stays for the
// steps of notes saved before notes were removed.
export const TOOL_ICONS = [
  "note",
  "pencil",
  "list",
  "storefront",
  "map-pin",
  "bowl",
  "calendar",
  "plug",
  "basket",
  "receipt",
] as const;

export type ToolIcon = (typeof TOOL_ICONS)[number];

// Every agent tool's AI SDK `metadata`. `failed` shows for an `ok: false`
// output, beside the output's `note`.
export type ToolDisplayMetadata = {
  icon: ToolIcon;
  active: string;
  done: string;
  failed: string;
};
