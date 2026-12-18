import { HttpException } from '@nestjs/common';
import {
  CHOWDECK_ERROR_CODES,
  type ChowdeckErrorCode,
} from '@chowder/contracts';
import { CHOWDECK_ERRORS } from './chowdeck.constants';

// What Chowdeck said when it refused a call: its message and the result's data.
export type ChowdeckRefusal = { message: string | null; data: unknown };

export function chowdeckError(
  code: ChowdeckErrorCode,
  refusal?: ChowdeckRefusal,
): HttpException {
  const { status, message } = CHOWDECK_ERRORS[code];
  return new HttpException(
    { statusCode: status, code, message },
    status,
    refusal ? { cause: refusal } : undefined,
  );
}

// The refusal a request-failed error carries, for callers that act on it.
export function chowdeckRefusal(error: unknown): ChowdeckRefusal | null {
  if (chowdeckErrorCode(error) !== 'chowdeck-request-failed') return null;

  const cause = (error as HttpException).cause;
  return typeof cause === 'object' && cause !== null && 'data' in cause
    ? (cause as ChowdeckRefusal)
    : null;
}

// The code a thrown chowdeckError carries, so callers can log it.
export function chowdeckErrorCode(error: unknown): ChowdeckErrorCode | null {
  if (!(error instanceof HttpException)) return null;

  const body = error.getResponse();

  if (typeof body !== 'object' || !('code' in body)) return null;

  return CHOWDECK_ERROR_CODES.find((code) => code === body.code) ?? null;
}
