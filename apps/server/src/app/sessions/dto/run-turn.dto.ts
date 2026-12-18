import { trim } from '../../common/transforms';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { SESSION_LIMITS } from '@chowder/contracts';

export class TurnMessageDto {
  // The id the web app gave the message, kept so its copy matches ours.
  @IsString()
  @IsNotEmpty()
  @MaxLength(SESSION_LIMITS.messageIdMaxLength)
  id: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SESSION_LIMITS.turnMessageMaxLength)
  text: string;
}

export class TurnApprovalDto {
  // The approval id on the pending tool part.
  @IsString()
  @IsNotEmpty()
  @MaxLength(SESSION_LIMITS.messageIdMaxLength)
  id: string;

  @IsBoolean()
  approved: boolean;
}

// At most one of the two: a new message, or an answer to the pending approval.
export class RunTurnDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => TurnMessageDto)
  message?: TurnMessageDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TurnApprovalDto)
  approval?: TurnApprovalDto;
}
