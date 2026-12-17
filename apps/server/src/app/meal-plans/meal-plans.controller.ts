import { Controller, Get, UseGuards } from '@nestjs/common';
import type { MealPlanResponse } from '@chowder/contracts';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { MealPlansService } from './meal-plans.service';

@Controller('meal-plans')
@UseGuards(RequireProfileGuard)
export class MealPlansController {
  constructor(private readonly mealPlansService: MealPlansService) {}

  @Get('current')
  current(@CurrentUser() user: SessionUser): Promise<MealPlanResponse> {
    return this.mealPlansService.current(user.id);
  }
}
