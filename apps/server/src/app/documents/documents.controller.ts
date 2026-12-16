import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import type { DocumentResponse } from '@chowder/contracts';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { DocumentsService } from './documents.service';
import { DocumentParamsDto } from './dto/document-params.dto';

// Documents are scoped by user and session in every query, so another
// user's session or document is a 404.
@Controller('sessions/:sessionId/documents')
@UseGuards(RequireProfileGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get(':kind/:documentId')
  async getOne(
    @CurrentUser() user: SessionUser,
    @Param() { sessionId, kind, documentId }: DocumentParamsDto,
  ): Promise<DocumentResponse> {
    return this.documentsService.getDocument(
      { userId: user.id, sessionId },
      kind,
      documentId,
    );
  }
}
