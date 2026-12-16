import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateProfileRequest,
  UpdateProfileRequest,
} from '@chowder/contracts';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isDuplicateKeyError } from '../../lib/mongo-errors/mongo-errors';
import { Profile, ProfileDocument } from './profile.schema';

@Injectable()
export class ProfileService {
  private readonly logger = new Logger(ProfileService.name);

  constructor(
    @InjectModel(Profile.name)
    private readonly profileModel: Model<ProfileDocument>,
  ) {}

  async findByUserId(userId: string): Promise<ProfileDocument | null> {
    return this.profileModel.findOne({ user: new Types.ObjectId(userId) });
  }

  // Finishes onboarding. The unique index on `user` turns a second or
  // concurrent submit into a conflict.
  async create(
    userId: string,
    { diets, leaveOut, usualSpend }: CreateProfileRequest,
  ): Promise<ProfileDocument> {
    const profile = new Profile();

    profile.user = new Types.ObjectId(userId);
    profile.diets = diets;
    profile.leaveOut = leaveOut;
    profile.usualSpend = usualSpend;

    try {
      const saved = await new this.profileModel(profile).save();
      this.logger.log('Profile created', { userId, profileId: saved.id });

      return saved;
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Profile already exists');
      }

      throw error;
    }
  }

  async update(
    userId: string,
    changes: UpdateProfileRequest,
  ): Promise<ProfileDocument> {
    const updated = await this.profileModel.findOneAndUpdate(
      { user: new Types.ObjectId(userId) },
      { $set: changes },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('Profile not found');
    }

    this.logger.log('Profile updated', {
      userId,
      profileId: updated.id,
      changedFields: Object.keys(changes),
    });

    return updated;
  }
}
