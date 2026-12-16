import { HttpException, HttpStatus } from '@nestjs/common';
import type { SessionErrorCode } from '@chowder/contracts';

export function sessionError(
  status: HttpStatus,
  code: SessionErrorCode,
  message: string,
): HttpException {
  return new HttpException({ statusCode: status, code, message }, status);
}

export function turnRunningError(): HttpException {
  return sessionError(
    HttpStatus.CONFLICT,
    'turn-running',
    'A reply is still being written',
  );
}
