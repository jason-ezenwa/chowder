import { SESSION_LIMITS, type ChatMessagesQuery } from '@chowder/contracts';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class ChatMessagesDto implements ChatMessagesQuery {
  // The oldest message the client already has.
  @IsString()
  @IsNotEmpty()
  @MaxLength(SESSION_LIMITS.messageIdMaxLength)
  before: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SESSION_LIMITS.chatPageMaxSize)
  limit?: number;
}
