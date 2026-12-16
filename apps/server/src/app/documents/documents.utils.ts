import type {
  NoteDocumentResponse,
  SavedDocumentRef,
} from '@chowder/contracts';
import type { NoteDocument } from './note.schema';

export function toNoteResponse(note: NoteDocument): NoteDocumentResponse {
  return {
    id: note._id.toHexString(),
    kind: 'note',
    name: note.title,
    body: note.body,
    createdAt: note.createdAt.toISOString(),
  };
}

export function toNoteRef(note: NoteDocument): SavedDocumentRef {
  return { kind: 'note', id: note._id.toHexString(), name: note.title };
}
