import { BadRequestException } from '@nestjs/common';
import {
  FILE_EXTENSIONS,
  type UploadedFileRef,
  type UploadPurpose,
} from '@chowder/contracts';
import type { StorageStage } from './storage.types';

export function buildStorageFolder(
  stage: StorageStage,
  userId: string,
  purpose: UploadPurpose,
): string {
  return `${stage}/${userId}/${purpose}`;
}

// The key's extension was set from the uploaded file's type.
export function assertMimeTypeMatchesKey({ key, mimeType }: UploadedFileRef) {
  if (!key.endsWith(`.${FILE_EXTENSIONS[mimeType]}`)) {
    throw new BadRequestException(`mimeType does not match upload ${key}`);
  }
}

export function encodeOriginalName(name: string): string {
  return encodeURIComponent(name);
}

export function decodeOriginalName(encoded: string | undefined): string | null {
  if (!encoded) return null;

  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}
