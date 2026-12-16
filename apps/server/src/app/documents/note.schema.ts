import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// A note Chowder saves beside the chat.
@Schema({ timestamps: true, collection: 'notes' })
export class Note {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'AgentSession' })
  session: Types.ObjectId;

  @Prop({ required: true, type: String })
  title: string;

  // Markdown.
  @Prop({ required: true, type: String })
  body: string;

  createdAt: Date;
  updatedAt: Date;
}

export type NoteDocument = HydratedDocument<Note>;
export const NoteSchema = SchemaFactory.createForClass(Note);
