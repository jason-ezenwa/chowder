import { HttpException } from '@nestjs/common';
import {
  CHOWDECK_ERROR_CODES,
  type ChowdeckErrorCode,
} from '@chowder/contracts';
import { CHOWDECK_ERRORS } from './chowdeck.constants';

export function chowdeckError(code: ChowdeckErrorCode): HttpException {
  const { status, message } = CHOWDECK_ERRORS[code];
  return new HttpException({ statusCode: status, code, message }, status);
}

// The code a thrown chowdeckError carries, so callers can log it.
export function chowdeckErrorCode(error: unknown): ChowdeckErrorCode | null {
  if (!(error instanceof HttpException)) return null;

  const body = error.getResponse();

  if (typeof body !== 'object' || !('code' in body)) return null;

  return CHOWDECK_ERROR_CODES.find((code) => code === body.code) ?? null;
}
