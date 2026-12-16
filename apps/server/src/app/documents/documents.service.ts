import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type {
  DocumentKind,
  DocumentResponse,
  NoteInput,
  SavedDocumentRef,
} from '@chowder/contracts';
import { Model, Types } from 'mongoose';
import {
  documentNotFound,
  ownedDocumentFilter,
} from '../common/owned-document';
import type { SessionContext } from '../common/common.types';
import { toNoteRef, toNoteResponse } from './documents.utils';
import { Note, NoteDocument } from './note.schema';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    @InjectModel(Note.name)
    private readonly noteModel: Model<NoteDocument>,
  ) {}

  // Any kind, as the user sees it. 404 unless it's in this session.
  async getDocument(
    owner: SessionContext,
    _kind: DocumentKind,
    documentId: string,
  ): Promise<DocumentResponse> {
    const owned = ownedDocumentFilter(owner, documentId);
    const note = owned && (await this.noteModel.findOne(owned));

    if (!note) throw documentNotFound();

    return toNoteResponse(note);
  }

  // Every save is a new note.
  async createNote(
    { userId, sessionId }: SessionContext,
    input: NoteInput,
  ): Promise<SavedDocumentRef> {
    const note = new Note();
    note.user = new Types.ObjectId(userId);
    note.session = new Types.ObjectId(sessionId);
    note.title = input.name;
    note.body = input.body;

    const saved = await new this.noteModel(note).save();

    this.logger.log('Note saved', { userId, sessionId, documentId: saved.id });

    return toNoteRef(saved);
  }
}
