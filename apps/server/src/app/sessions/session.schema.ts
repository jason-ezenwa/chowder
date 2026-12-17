import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// The user's one long-running chat, unique on `user`. `sessions` is Better
// Auth's, so agent sessions have their own name.
@Schema({ timestamps: true, collection: 'agent-sessions' })
export class AgentSession {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // The turn lock: set while a turn runs.
  @Prop({ type: Date, default: null })
  turnStartedAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export type AgentSessionDocument = HydratedDocument<AgentSession>;

export const AgentSessionSchema = SchemaFactory.createForClass(AgentSession);
