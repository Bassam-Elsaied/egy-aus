import { Injectable } from '@nestjs/common';
import { ConsultStatus, OrderStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { canEditContent, canManageOrders } from '../auth/roles';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(role: Role) {
    const result: Record<string, unknown> = {};
    if (canEditContent(role)) {
      const [published, hidden, jobs, applications, experts, packages] = await Promise.all([
        this.prisma.product.count({ where: { hidden: false } }),
        this.prisma.product.count({ where: { hidden: true } }),
        this.prisma.job.count({ where: { published: true } }),
        this.prisma.jobApplication.count({ where: { status: 'NEW' } }),
        this.prisma.consultExpert.count({ where: { hidden: false } }),
        this.prisma.consultPackage.count({ where: { hidden: false } }),
      ]);
      result.products = { published, hidden, total: published + hidden };
      result.careers = { jobs, newApplications: applications };
      result.consult = { experts, packages };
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

      const consultStatuses = Object.values(ConsultStatus);
      const consultCounts = await Promise.all(
        consultStatuses.map((status) => this.prisma.consultRequest.count({ where: { status } })),
      );
      const consultRecent = await this.prisma.consultRequest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          number: true,
          status: true,
          customerName: true,
          packageTitle: true,
          packagePrice: true,
          createdAt: true,
        },
      });
      result.consultRequests = {
        ...Object.fromEntries(consultStatuses.map((status, index) => [status, consultCounts[index]])),
        total: consultCounts.reduce((sum, count) => sum + count, 0),
        recent: consultRecent.map((item) => ({ ...item, packagePrice: Number(item.packagePrice) })),
      };
    }
    return result;
  }
}
