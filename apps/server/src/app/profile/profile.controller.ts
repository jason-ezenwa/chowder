import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Patch,
  Post,
} from '@nestjs/common';
import {
  createProfileSchema,
  updateProfileSchema,
  type CreateProfileRequest,
  type ProfileResponse,
  type UpdateProfileRequest,
} from '@chowder/contracts';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { ParseWithSchemaPipe } from '../common/parse-with-schema.pipe';
import { ProfileService } from './profile.service';
import { toProfileResponse } from './profile.utils';

// Every route finds the profile from the session user, never from a path id.
@Controller('profiles')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // Finishes onboarding.
  @Post()
  async create(
    @CurrentUser() user: SessionUser,
    @Body(new ParseWithSchemaPipe(createProfileSchema))
    body: CreateProfileRequest,
  ): Promise<ProfileResponse> {
    return toProfileResponse(await this.profileService.create(user.id, body));
  }

  @Get('me')
  async getMe(@CurrentUser() user: SessionUser): Promise<ProfileResponse> {
    const profile = await this.profileService.findByUserId(user.id);

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return toProfileResponse(profile);
  }

  // Edits tastes from the Preferences page.
  @Patch('me')
  async updateMe(
    @CurrentUser() user: SessionUser,
    @Body(new ParseWithSchemaPipe(updateProfileSchema))
    body: UpdateProfileRequest,
  ): Promise<ProfileResponse> {
    return toProfileResponse(await this.profileService.update(user.id, body));
  }
}
