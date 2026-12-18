import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { ChatMessagesPage, ChatResponse } from '@chowder/contracts';
import type { Response } from 'express';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { AgentService } from './agent/agent.service';
import { ChatMessagesDto } from './dto/chat-messages.dto';
import { RunTurnDto } from './dto/run-turn.dto';
import { StopTurnDto } from './dto/stop-turn.dto';
import { SessionsService } from './sessions.service';

// The signed-in user's one chat.
@Controller('chat')
@UseGuards(RequireProfileGuard)
export class ChatController {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly agentService: AgentService,
  ) {}

  @Get()
  async get(@CurrentUser() user: SessionUser): Promise<ChatResponse> {
    return this.sessionsService.chat(user.id);
  }

  @Get('messages')
  async earlier(
    @CurrentUser() user: SessionUser,
    @Query() query: ChatMessagesDto,
  ): Promise<ChatMessagesPage> {
    return this.sessionsService.earlier(user.id, query);
  }

  // Refusals are thrown before anything is written to the response.
  @Post('turns')
  async runTurn(
    @CurrentUser() user: SessionUser,
    @Body() dto: RunTurnDto,
    @Res() response: Response,
  ): Promise<void> {
    if (dto.approval && dto.message) {
      throw new BadRequestException('Send a message or an answer, not both');
    }

    const turn = dto.approval
      ? await this.sessionsService.claimApprovalTurn(user.id, dto.approval)
      : await this.sessionsService.claimTurn(user.id, dto.message);
    await this.agentService.runTurn(turn, response);
  }

  // Answered once the stopped turn has released the lock.
  @Post('turns/stop')
  @HttpCode(204)
  async stopTurn(
    @CurrentUser() user: SessionUser,
    @Body() dto: StopTurnDto,
  ): Promise<void> {
    await this.agentService.stopTurn(user.id, dto.messageId);
  }
}
