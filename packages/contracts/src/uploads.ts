export const BYTES_PER_MB = 1024 * 1024;

// Every mime type any purpose accepts, with the extension its keys get.
export const FILE_EXTENSIONS = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
} as const;

export type UploadMimeType = keyof typeof FILE_EXTENSIONS;

export const UPLOAD_MIME_TYPES = Object.keys(
  FILE_EXTENSIONS,
) as UploadMimeType[];

export type UploadPurposeConfig = {
  mimeTypes: readonly UploadMimeType[];
  maxBytes: number;
};

// The one place upload mime types and size limits are stated.
export const UPLOAD_PURPOSES = {
  // Groundwork for photos in chat; nothing uploads one yet.
  photo: {
    mimeTypes: ["image/png", "image/jpeg"],
    maxBytes: 5 * BYTES_PER_MB,
  },
} as const satisfies Record<string, UploadPurposeConfig>;

export type UploadPurpose = keyof typeof UPLOAD_PURPOSES;

// Keys are joined into object paths, so only a generated nanoid key is allowed.
export const UPLOAD_KEY_PATTERN = /^[A-Za-z0-9_-]{21}\.[a-z0-9]{2,5}$/;

// What an upload returns, sent back to refer to that file.
export type UploadedFileRef = {
  key: string;
  mimeType: UploadMimeType;
};
