import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  QUOTE_STATUSES,
  type ChosenPayment,
  type MoneyLine,
  type OrderLine,
  type PaymentOption,
  type QuoteStatus,
} from '@chowder/contracts';
import { HydratedDocument, Types } from 'mongoose';
import { lineShape, moneyShape } from './order-shapes';
import type { EncryptedTokens } from '../chowdeck/chowdeck.types';

const paymentShape = { _id: false, method: String, id: Number, label: String };

// One prepared Chowdeck checkout the user may confirm on the chat's card.
// Switching payment or refreshing an expired quote prepares it again in place.
@Schema({ timestamps: true, collection: 'quotes' })
export class Quote {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // The chat and the user message the agent quoted it while answering.
  @Prop({
    required: true,
    type: raw({ _id: false, sessionId: Types.ObjectId, messageId: String }),
  })
  source: { sessionId: Types.ObjectId; messageId: string };

  @Prop({ required: true, type: Number })
  cartId: number;

  @Prop({ required: true, type: raw({ _id: false, id: Number, label: String }) })
  address: { id: number; label: string };

  @Prop({ required: true, type: raw({ _id: false, id: Number, name: String }) })
  restaurant: { id: number; name: string };

  @Prop({ required: true, type: [raw(lineShape)] })
  lines: OrderLine[];

  @Prop({ required: true, type: [raw(moneyShape)] })
  fees: MoneyLine[];

  // Kobo, Chowdeck's own total.
  @Prop({ required: true, type: Number })
  total: number;

  @Prop({ required: true, type: String })
  currency: string;

  @Prop({ required: true, type: raw(paymentShape) })
  payment: ChosenPayment;

  @Prop({
    required: true,
    type: [raw({ ...paymentShape, eligible: Boolean })],
  })
  paymentOptions: PaymentOption[];

  // checkout_id and fingerprint, encrypted with CHOWDECK_TOKEN_KEY.
  @Prop({
    required: true,
    type: raw({ _id: false, iv: String, tag: String, data: String }),
  })
  checkout: EncryptedTokens;

  @Prop({ required: true, type: Date })
  expiresAt: Date;

  // The voucher codes the quote was prepared with, kept for each new quote.
  @Prop({ type: [String], default: [] })
  promoCodes: string[];

  @Prop({ required: true, type: String, enum: QUOTE_STATUSES })
  status: QuoteStatus;

  @Prop({ type: Types.ObjectId, ref: 'Order', default: null })
  order: Types.ObjectId | null;

  createdAt: Date;
  updatedAt: Date;
}

export type QuoteDocument = HydratedDocument<Quote>;
export const QuoteSchema = SchemaFactory.createForClass(Quote);
