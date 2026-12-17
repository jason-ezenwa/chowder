import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import type { DocumentResponse } from '@chowder/contracts';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { DocumentsService } from './documents.service';
import { DocumentParamsDto } from './dto/document-params.dto';

// Documents in the user's one chat. Every query is scoped by user, so another
// user's document is a 404.
@Controller('chat/documents')
@UseGuards(RequireProfileGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get(':kind/:documentId')
  async getOne(
    @CurrentUser() user: SessionUser,
    @Param() { kind, documentId }: DocumentParamsDto,
  ): Promise<DocumentResponse> {
    return this.documentsService.getDocument(user.id, kind, documentId);
  }
}
