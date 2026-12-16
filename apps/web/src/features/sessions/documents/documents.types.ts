import type { DocumentKind } from '@chowder/contracts'

// What a panel tab shows: its name heads the tab.
export type OpenDocument = { kind: DocumentKind; id: string; name: string }

// The output panel's tabs: one per document kind.
export type OutputTab = DocumentKind
