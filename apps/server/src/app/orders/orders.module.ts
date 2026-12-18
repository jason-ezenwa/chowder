import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ChowdeckModule } from '../chowdeck/chowdeck.module';
import { ProfileGateModule } from '../profile/profile-gate.module';
import { Order, OrderSchema } from './order.schema';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { Quote, QuoteSchema } from './quote.schema';
import { QuotesService } from './quotes.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Quote.name, schema: QuoteSchema },
      { name: Order.name, schema: OrderSchema },
    ]),
    ChowdeckModule,
    ProfileGateModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService, QuotesService],
  exports: [OrdersService, QuotesService],
})
export class OrdersModule {}
