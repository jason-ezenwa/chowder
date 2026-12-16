import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProfileGateModule } from '../profile/profile-gate.module';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { Note, NoteSchema } from './note.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Note.name, schema: NoteSchema }]),
    ProfileGateModule,
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [DocumentsService],
})
export class DocumentsModule {}
