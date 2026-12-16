import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { MEAL_PLAN_CURRENCY, type MealPlanEntry } from '@chowder/contracts';
import { HydratedDocument, Types } from 'mongoose';

const mealShape = {
  _id: false,
  title: String,
  restaurant: String,
  price: Number,
  image: String,
  vendorId: Number,
  itemId: Number,
};

// The user's one current lunch plan. A new save replaces it.
@Schema({ timestamps: true, collection: 'meal-plans' })
export class MealPlan {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // The Monday the week starts on, as YYYY-MM-DD.
  @Prop({ required: true, type: String })
  weekOf: string;

  @Prop({
    required: true,
    type: [raw({ _id: false, day: String, meal: raw(mealShape) })],
  })
  days: MealPlanEntry[];

  // Kobo, the sum of the days' prices.
  @Prop({ required: true, type: Number })
  total: number;

  @Prop({ required: true, type: String, enum: [MEAL_PLAN_CURRENCY] })
  currency: typeof MEAL_PLAN_CURRENCY;

  // The chat and the user message the agent saved it while answering.
  @Prop({
    required: true,
    type: raw({ _id: false, sessionId: Types.ObjectId, messageId: String }),
  })
  source: { sessionId: Types.ObjectId; messageId: string };

  createdAt: Date;
  updatedAt: Date;
}

export type MealPlanDocument = HydratedDocument<MealPlan>;
export const MealPlanSchema = SchemaFactory.createForClass(MealPlan);
