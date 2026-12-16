import { z } from "zod";
import { documentNameSchema } from "./document-name.js";
import { isOneOf } from "./is-one-of.js";
import { requiredText } from "./required-text.js";

// Everything the agent can save beside the chat. Add a kind here, then its
// schema, response and panel view.
export const DOCUMENT_KINDS = ["note"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export function isDocumentKind(value: unknown): value is DocumentKind {
  return isOneOf(DOCUMENT_KINDS, value);
}

export const NOTE_BODY_MAX_LENGTH = 20_000;

export const noteInputSchema = z.object({
  name: documentNameSchema,
  body: requiredText
    .max(NOTE_BODY_MAX_LENGTH)
    .describe("The note, in Markdown"),
});

export type NoteInput = z.infer<typeof noteInputSchema>;

// What every tool that saves a document returns, so the web app can show a
// card for it without knowing the tool.
export type SavedDocumentRef = {
  kind: DocumentKind;
  id: string;
  name: string;
};

export type NoteDocumentResponse = {
  id: string;
  kind: "note";
  name: string;
  body: string;
  createdAt: string;
};

export type DocumentResponse = NoteDocumentResponse;
