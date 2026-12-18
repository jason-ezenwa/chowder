import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  ORDER_LIMITS,
  stepOfStatus,
  type OrderDetailResponse,
  type OrdersResponse,
} from '@chowder/contracts';
import { Model, Types } from 'mongoose';
import { CHOWDECK_TOOLS } from '../chowdeck/chowdeck.constants';
import { parseObjectId } from '../common/object-id';
import { chowdeckErrorCode } from '../chowdeck/chowdeck-errors';
import { McpClientService } from '../chowdeck/mcp/mcp-client.service';
import { isDuplicateKeyError } from '../../lib/mongo-errors/mongo-errors';
import { parseOrderStatus } from './chowdeck-order-shapes';
import { Order, OrderDocument } from './order.schema';
import type { QuoteDocument } from './quote.schema';
import {
  isFinishedStatus,
  needsRefresh,
  toEta,
  toOrderDetail,
  toOrderSummary,
} from './orders.utils';
import { OPEN_ORDERS_LIMIT } from './orders.constants';

// What the agent's turn message lists, so "where's my food?" needs no ids.
export type OpenOrder = {
  orderId: number;
  restaurant: string;
  status: string;
};

// Orders Chowder placed. Reads refresh unfinished ones from Chowdeck first,
// serially, keeping the stored status whenever Chowdeck can't answer.
@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    private readonly mcpClientService: McpClientService,
  ) {}

  // Saves the order a confirmed quote became, with Chowdeck's first status.
  async record(
    userId: string,
    quote: QuoteDocument,
    chowdeckOrderId: number,
  ): Promise<OrderDocument> {
    const now = new Date();
    const status = await this.readStatus(userId, chowdeckOrderId);

    const fields = new Order();
    fields.user = new Types.ObjectId(userId);
    fields.chowdeckOrderId = chowdeckOrderId;
    fields.quote = quote._id;
    fields.restaurant = quote.restaurant;
    fields.lines = quote.lines;
    fields.fees = quote.fees;
    fields.total = quote.total;
    fields.currency = quote.currency;
    fields.address = quote.address;
    fields.payment = { method: quote.payment.method, label: quote.payment.label };
    fields.status = status?.status ?? 'placed';
    fields.finished = status ? isFinishedStatus(status.status) : false;
    fields.step = status ? (stepOfStatus(status.status) ?? 0) : 0;
    fields.eta = toEta(status?.eta ?? null);
    fields.placedAt = now;
    fields.statusCheckedAt = now;

    try {
      return await new this.orderModel(fields).save();
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;

      const existing = await this.orderModel.findOne({ chowdeckOrderId });
      if (!existing) throw error;
      return existing;
    }
  }

  async list(userId: string, cursor: string | null): Promise<OrdersResponse> {
    const user = new Types.ObjectId(userId);
    const anchor =
      cursor && parseObjectId(cursor)
        ? await this.orderModel
            .findOne({ _id: parseObjectId(cursor), user })
            .select('placedAt')
        : null;

    const found = await this.orderModel
      .find({
        user,
        ...(anchor && {
          $or: [
            { placedAt: { $lt: anchor.placedAt } },
            { placedAt: anchor.placedAt, _id: { $lt: anchor._id } },
          ],
        }),
      })
      .sort({ placedAt: -1, _id: -1 })
      .limit(ORDER_LIMITS.listPageSize + 1);

    const page = found.slice(0, ORDER_LIMITS.listPageSize);
    const now = new Date();
    let refreshed = 0;

    for (const order of page) {
      if (!needsRefresh(order, now)) continue;
      if (await this.refreshStatus(userId, order)) refreshed++;
    }

    if (refreshed > 0) {
      this.logger.log('Orders refreshed', { userId, refreshed });
    }

    return {
      orders: page.map((order) => toOrderSummary(order, now)),
      nextCursor:
        found.length > ORDER_LIMITS.listPageSize
          ? (page.at(-1)?.id ?? null)
          : null,
    };
  }

  // Asks Chowdeck again while the order is unfinished and recent.
  async detail(userId: string, id: string): Promise<OrderDetailResponse> {
    const order = await this.find(userId, id);
    const now = new Date();

    if (needsRefresh(order, now)) await this.refreshStatus(userId, order);

    return toOrderDetail(order, now);
  }

  // Unfinished orders still worth tracking, newest first, from our copy only.
  async open(userId: string): Promise<OpenOrder[]> {
    const since = new Date(Date.now() - ORDER_LIMITS.refreshWindowMs);

    const orders = await this.orderModel
      .find({
        user: new Types.ObjectId(userId),
        finished: false,
        placedAt: { $gte: since },
      })
      .sort({ placedAt: -1 })
      .limit(OPEN_ORDERS_LIMIT)
      .lean();

    return orders.map((order) => ({
      orderId: order.chowdeckOrderId,
      restaurant: order.restaurant.name,
      status: order.status,
    }));
  }

  async findOwned(
    user: Types.ObjectId,
    id: Types.ObjectId,
  ): Promise<OrderDocument | null> {
    return this.orderModel.findOne({ _id: id, user });
  }

  private async find(userId: string, id: string): Promise<OrderDocument> {
    const _id = parseObjectId(id);
    const order = _id
      ? await this.orderModel.findOne({ _id, user: new Types.ObjectId(userId) })
      : null;

    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  // Whether Chowdeck answered. The stored status stays on any failure.
  private async refreshStatus(
    userId: string,
    order: OrderDocument,
  ): Promise<boolean> {
    const status = await this.readStatus(userId, order.chowdeckOrderId);
    if (!status) return false;

    order.status = status.status;
    order.finished = isFinishedStatus(status.status);
    order.step = Math.max(order.step ?? 0, stepOfStatus(status.status) ?? 0);
    order.eta = toEta(status.eta) ?? order.eta;
    order.statusCheckedAt = new Date();
    await order.save();

    return true;
  }

  private async readStatus(userId: string, chowdeckOrderId: number) {
    try {
      return parseOrderStatus(
        await this.mcpClientService.callTool(
          userId,
          CHOWDECK_TOOLS.orderStatus,
          { order_id: chowdeckOrderId },
        ),
      );
    } catch (error) {
      this.logger.warn('Order status unavailable', {
        userId,
        orderId: chowdeckOrderId,
        code: chowdeckErrorCode(error),
      });

      return null;
    }
  }
}
