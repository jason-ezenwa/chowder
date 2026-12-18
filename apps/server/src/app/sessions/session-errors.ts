import { HttpException, HttpStatus } from '@nestjs/common';
import type {
  MonthlyMessageLimitError,
  SessionErrorCode,
  UsageCount,
} from '@chowder/contracts';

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

export function nothingToAnswerError(): HttpException {
  return sessionError(
    HttpStatus.BAD_REQUEST,
    'nothing-to-answer',
    'Send a message to run a turn',
  );
}

export function monthlyMessageLimitError({
  used,
  limit,
  resetsAt,
}: UsageCount): HttpException {
  const body: MonthlyMessageLimitError = {
    code: 'monthly-message-limit',
    message: 'You have used every message for this month',
    used,
    limit,
    resetsAt,
  };

  return new HttpException(
    { statusCode: HttpStatus.TOO_MANY_REQUESTS, ...body },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}

export function noPendingApprovalError(): HttpException {
  return sessionError(
    HttpStatus.CONFLICT,
    'no-pending-approval',
    'That confirmation is no longer waiting',
  );
}
