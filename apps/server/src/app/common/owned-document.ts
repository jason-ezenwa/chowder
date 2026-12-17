import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { OwnedDocumentFilter } from './common.types';
import { parseObjectId } from './object-id';

// Matches a document only if this user saved it, which puts it in their one
// chat; null when the id from the URL can't be one.
export function ownedDocumentFilter(
  userId: string,
  documentId: string,
): OwnedDocumentFilter | null {
  const id = parseObjectId(documentId);

  return id && { _id: id, user: new Types.ObjectId(userId) };
}

export function documentNotFound(): NotFoundException {
  return new NotFoundException('Document not found');
}
