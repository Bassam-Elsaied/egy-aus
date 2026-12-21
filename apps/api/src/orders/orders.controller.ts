import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrderStatus, Role } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard, Roles } from '../auth/auth.guard';
import { CreateOrderDto, UpdateOrderStatusDto } from './orders.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('orders')
  create(@Body() body: CreateOrderDto) {
    return this.orders.create(body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.ORDER_MANAGER)
  @Get('admin/orders')
  list(@Query('status') status?: OrderStatus) {
    return this.orders.list(status);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.ORDER_MANAGER)
  @Patch('admin/orders/:id')
  update(@Param('id') id: string, @Body() body: UpdateOrderStatusDto) {
    return this.orders.updateStatus(id, body.status);
  }
}
