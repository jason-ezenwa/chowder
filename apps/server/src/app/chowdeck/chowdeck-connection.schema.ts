import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { DefaultAddress } from '@chowder/contracts';
import { HydratedDocument, Types } from 'mongoose';
import {
  CHOWDECK_ENVIRONMENTS,
  STORED_CONNECTION_STATUSES,
} from './chowdeck.constants';
import type {
  ChowdeckEnvironment,
  EncryptedTokens,
  StoredConnectionStatus,
} from './chowdeck.types';

// One per user: their Chowdeck grant. Its status is read from here alone.
@Schema({ timestamps: true, collection: 'chowdeck-connections' })
export class ChowdeckConnection {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // From CHOWDECK_MCP_URL; a grant from the other environment doesn't count.
  @Prop({ required: true, type: String, enum: CHOWDECK_ENVIRONMENTS })
  environment: ChowdeckEnvironment;

  @Prop({
    required: true,
    type: String,
    enum: STORED_CONNECTION_STATUSES,
  })
  status: StoredConnectionStatus;

  // The SDK's OAuthTokens, encrypted with CHOWDECK_TOKEN_KEY. Null once
  // Chowdeck refused them.
  @Prop({
    type: raw({ iv: String, tag: String, data: String }),
    default: null,
  })
  tokens: EncryptedTokens | null;

  @Prop({ required: true, type: Date })
  accessExpiresAt: Date;

  // Consent + 30 days. A refresh never moves it.
  @Prop({ required: true, type: Date })
  grantExpiresAt: Date;

  // Bumped on every save, so a stale pair is never cleared over a newer one.
  @Prop({ required: true, type: Number })
  generation: number;

  @Prop({ type: raw({ _id: false, id: Number, label: String }), default: null })
  defaultAddress: DefaultAddress | null;

  @Prop({ required: true, type: Date })
  connectedAt: Date;

  createdAt: Date;
  updatedAt: Date;
}

export type ChowdeckConnectionDocument = HydratedDocument<ChowdeckConnection>;

export const ChowdeckConnectionSchema =
  SchemaFactory.createForClass(ChowdeckConnection);
