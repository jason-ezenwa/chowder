import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { DEFAULT_SESSION_TITLE } from './sessions.constants';

// `sessions` is Better Auth's, so agent sessions have their own name.
@Schema({ timestamps: true, collection: 'agent-sessions' })
export class AgentSession {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  @Prop({ required: true, type: String, default: DEFAULT_SESSION_TITLE })
  title: string;

  @Prop({ required: true, type: Number, default: 0 })
  userMessageCount: number;

  // The turn lock: set while a turn runs.
  @Prop({ type: Date, default: null })
  turnStartedAt: Date | null;

  @Prop({ type: Date, default: null })
  archivedAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export type AgentSessionDocument = HydratedDocument<AgentSession>;

export const AgentSessionSchema = SchemaFactory.createForClass(AgentSession);
