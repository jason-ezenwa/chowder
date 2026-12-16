import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { OAuthAuthorizationServerInformation } from '@ai-sdk/mcp';
import {
  CHOWDECK_RETURN_PATHS,
  type ChowdeckReturnPath,
} from '@chowder/contracts';
import { HydratedDocument, Types } from 'mongoose';

// A sign-in waiting for Chowdeck's redirect back. Single use, bound to the
// user, and removed by a TTL index once it expires.
@Schema({ collection: 'chowdeck-oauth-states' })
export class ChowdeckOAuthState {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  @Prop({ required: true, type: String })
  state: string;

  @Prop({ required: true, type: String })
  codeVerifier: string;

  // The server the SDK pinned before redirecting; the code exchange checks it.
  @Prop({
    required: true,
    type: raw({
      issuer: String,
      authorizationServerUrl: String,
      tokenEndpoint: String,
    }),
  })
  authorizationServer: OAuthAuthorizationServerInformation;

  @Prop({ required: true, type: String, enum: CHOWDECK_RETURN_PATHS })
  returnTo: ChowdeckReturnPath;

  @Prop({ required: true, type: Date })
  expiresAt: Date;
}

export type ChowdeckOAuthStateDocument = HydratedDocument<ChowdeckOAuthState>;

export const ChowdeckOAuthStateSchema =
  SchemaFactory.createForClass(ChowdeckOAuthState);
