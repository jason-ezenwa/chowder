import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  DIET_VALUES,
  LEAVE_OUT_VALUES,
  USUAL_SPEND_VALUES,
  type Diet,
  type LeaveOut,
  type UsualSpend,
} from '@chowder/contracts';
import { HydratedDocument, Types } from 'mongoose';

// One per user, holding their tastes; having one is what finishes onboarding.
@Schema({ timestamps: true, collection: 'profiles' })
export class Profile {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  user: Types.ObjectId;

  // Empty means no restrictions.
  @Prop({ required: true, type: [{ type: String, enum: DIET_VALUES }] })
  diets: Diet[];

  // What Chowder never suggests.
  @Prop({ required: true, type: [{ type: String, enum: LEAVE_OUT_VALUES }] })
  leaveOut: LeaveOut[];

  // What they usually spend on one meal.
  @Prop({ required: true, type: String, enum: USUAL_SPEND_VALUES })
  usualSpend: UsualSpend;

  createdAt: Date;
  updatedAt: Date;
}

export type ProfileDocument = HydratedDocument<Profile>;
export const ProfileSchema = SchemaFactory.createForClass(Profile);
