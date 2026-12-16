import type { ProfileResponse } from '@chowder/contracts';
import type { ProfileDocument } from './profile.schema';

export function toProfileResponse(profile: ProfileDocument): ProfileResponse {
  return {
    id: profile._id.toHexString(),
    diets: profile.diets,
    leaveOut: profile.leaveOut,
    usualSpend: profile.usualSpend,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}
