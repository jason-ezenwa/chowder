import { SESSION_LIMITS, type CreateSessionRequest } from '@chowder/contracts';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim } from '../../common/transforms';

export class CreateSessionDto implements CreateSessionRequest {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SESSION_LIMITS.turnMessageMaxLength)
  message: string;
}
