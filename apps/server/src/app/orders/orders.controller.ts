import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  choosePaymentSchema,
  ordersQuerySchema,
  type ChoosePaymentRequest,
  type OrderDetailResponse,
  type OrdersQuery,
  type OrdersResponse,
  type QuoteResponse,
} from '@chowder/contracts';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { ParseWithSchemaPipe } from '../common/parse-with-schema.pipe';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { OrdersService } from './orders.service';
import { QuotesService } from './quotes.service';

// The signed-in user's quotes and orders. Placing an order happens only
// through an approved agent turn, never here.
@Controller('orders')
@UseGuards(RequireProfileGuard)
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly quotesService: QuotesService,
  ) {}

  @Get()
  list(
    @CurrentUser() user: SessionUser,
    @Query(new ParseWithSchemaPipe(ordersQuerySchema)) query: OrdersQuery,
  ): Promise<OrdersResponse> {
    return this.ordersService.list(user.id, query.cursor ?? null);
  }

  @Get('quotes/:id')
  quote(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<QuoteResponse> {
    return this.quotesService.get(user.id, id);
  }

  @Post('quotes/:id/payment')
  @HttpCode(HttpStatus.OK)
  choosePayment(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body(new ParseWithSchemaPipe(choosePaymentSchema))
    body: ChoosePaymentRequest,
  ): Promise<QuoteResponse> {
    return this.quotesService.choosePayment(user.id, id, body);
  }

  @Post('quotes/:id/refresh')
  @HttpCode(HttpStatus.OK)
  refresh(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<QuoteResponse> {
    return this.quotesService.refresh(user.id, id);
  }

  @Get(':id')
  detail(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<OrderDetailResponse> {
    return this.ordersService.detail(user.id, id);
  }
}
