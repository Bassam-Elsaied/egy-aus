import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './orders.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto) {
    const existing = await this.prisma.order.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
      include: { items: true },
    });
    if (existing) return this.present(existing);

    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site?.showShop) throw new BadRequestException('المتجر غير متاح حاليًا.');

    const ids = [...new Set(dto.items.map((item) => item.productId))];
    const products = await this.prisma.product.findMany({ where: { id: { in: ids }, hidden: false } });
    if (products.length !== ids.length) throw new BadRequestException('بعض المنتجات غير متاحة.');
    const byId = new Map(products.map((product) => [product.id, product]));

    const lines = dto.items.map((item) => {
      const product = byId.get(item.productId)!;
      const unitPrice = new Prisma.Decimal(product.price);
      const lineTotal = unitPrice.mul(item.quantity);
      return {
        productId: product.id,
        name: product.name,
        en: product.en,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      };
    });
    const total = lines.reduce((sum, line) => sum.add(line.lineTotal), new Prisma.Decimal(0));
    const number = `EA-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 9000 + 1000)}`;

    try {
      const order = await this.prisma.order.create({
        data: {
          number,
          customerName: dto.customerName.trim(),
          phone: dto.phone.trim(),
          address: dto.address.trim(),
          notes: (dto.notes ?? '').trim(),
          total,
          idempotencyKey: dto.idempotencyKey,
          items: { create: lines },
        },
        include: { items: true },
      });
      return this.present(order, site.whatsapp);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const again = await this.prisma.order.findUnique({
          where: { idempotencyKey: dto.idempotencyKey },
          include: { items: true },
        });
        if (again) return this.present(again, site.whatsapp);
      }
      throw error;
    }
  }

  async list(status?: OrderStatus) {
    const orders = await this.prisma.order.findMany({
      where: status ? { status } : undefined,
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((order) => this.present(order));
  }

  async updateStatus(id: string, status: OrderStatus) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('الطلب غير موجود.');
    const updated = await this.prisma.order.update({ where: { id }, data: { status }, include: { items: true } });
    return this.present(updated);
  }

  private present(
    order: {
      id: string;
      number: string;
      status: OrderStatus;
      customerName: string;
      phone: string;
      address: string;
      notes: string;
      total: Prisma.Decimal;
      createdAt: Date;
      items: Array<{ productId: string; name: string; en: string; quantity: number; unitPrice: Prisma.Decimal; lineTotal: Prisma.Decimal }>;
    },
    whatsapp?: string,
  ) {
    return {
      id: order.id,
      number: order.number,
      status: order.status,
      customerName: order.customerName,
      phone: order.phone,
      address: order.address,
      notes: order.notes,
      total: Number(order.total),
      createdAt: order.createdAt,
      whatsapp,
      items: order.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        en: item.en,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
      })),
    };
  }
}
