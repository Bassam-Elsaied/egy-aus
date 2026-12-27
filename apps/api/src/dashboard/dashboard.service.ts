import { Injectable } from '@nestjs/common';
import { OrderStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { canEditContent, canManageOrders } from '../auth/roles';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(role: Role) {
    const result: Record<string, unknown> = {};
    if (canEditContent(role)) {
      const [published, hidden, jobs, applications] = await Promise.all([
        this.prisma.product.count({ where: { hidden: false } }),
        this.prisma.product.count({ where: { hidden: true } }),
        this.prisma.job.count({ where: { published: true } }),
        this.prisma.jobApplication.count({ where: { status: 'NEW' } }),
      ]);
      result.products = { published, hidden, total: published + hidden };
      result.careers = { jobs, newApplications: applications };
    }
    if (canManageOrders(role)) {
      const statuses = Object.values(OrderStatus);
      const counts = await Promise.all(statuses.map((status) => this.prisma.order.count({ where: { status } })));
      const orders = Object.fromEntries(statuses.map((status, index) => [status, counts[index]]));
      const recent = await this.prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: { id: true, number: true, status: true, customerName: true, total: true, createdAt: true },
      });
      result.orders = {
        ...orders,
        total: counts.reduce((sum, count) => sum + count, 0),
        recent: recent.map((order) => ({ ...order, total: Number(order.total) })),
      };
    }
    return result;
  }
}
