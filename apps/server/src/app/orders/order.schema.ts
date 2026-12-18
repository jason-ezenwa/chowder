import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { MoneyLine, OrderLine, PaymentMethod } from '@chowder/contracts';
import { HydratedDocument, Types } from 'mongoose';
import { lineShape, moneyShape } from './order-shapes';


// An order Chowder placed. Chowdeck has no list of a user's orders, so this
// is the only record of them; status is refreshed from Chowdeck on reads.
@Schema({ timestamps: true, collection: 'orders' })
export class Order {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  @Prop({ required: true, type: Number })
  chowdeckOrderId: number;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Quote' })
  quote: Types.ObjectId;

  @Prop({ required: true, type: raw({ _id: false, id: Number, name: String }) })
  restaurant: { id: number; name: string };

  @Prop({ required: true, type: [raw(lineShape)] })
  lines: OrderLine[];

  @Prop({ required: true, type: [raw(moneyShape)] })
  fees: MoneyLine[];

  @Prop({ required: true, type: Number })
  total: number;

  @Prop({ required: true, type: String })
  currency: string;

  @Prop({ required: true, type: raw({ _id: false, id: Number, label: String }) })
  address: { id: number; label: string };

  @Prop({ required: true, type: raw({ _id: false, method: String, label: String }) })
  payment: { method: PaymentMethod; label: string };

  // Chowdeck's own status, as last read.
  @Prop({ required: true, type: String })
  status: string;

  @Prop({ required: true, type: Boolean })
  finished: boolean;

  // The furthest progress step reached (ORDER_STEPS); an unknown status keeps it.
  @Prop({ type: Number, default: 0 })
  step: number;

  @Prop({ type: Date, default: null })
  eta: Date | null;

  @Prop({ required: true, type: Date })
  placedAt: Date;

  @Prop({ required: true, type: Date })
  statusCheckedAt: Date;

  createdAt: Date;
  updatedAt: Date;
}

export type OrderDocument = HydratedDocument<Order>;
export const OrderSchema = SchemaFactory.createForClass(Order);
