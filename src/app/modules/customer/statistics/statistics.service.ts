import { prisma } from "../../../../../lib/prisma";

const buildLast7DaysBuckets = () => {
  const days: Array<{ key: string; label: string; revenue: number; orders: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    days.push({ key, label, revenue: 0, orders: 0 });
  }
  return days;
};

const getCustomerStats = async (userId: string) => {
  const [totalOrders, activeOrders, deliveredOrders, spentAgg, recentOrders, savedAddresses] =
    await Promise.all([
      prisma.order.count({ where: { customerId: userId } }),
      prisma.order.count({
        where: {
          customerId: userId,
          status: { in: ["PENDING", "PAID", "CONFIRMED", "SHIPPED"] },
        },
      }),
      prisma.order.count({
        where: { customerId: userId, status: "DELIVERED" },
      }),
      prisma.order.aggregate({
        where: { customerId: userId, paymentStatus: "PAID" },
        _sum: { totalAmount: true },
      }),
      prisma.order.findMany({
        where: { customerId: userId },
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { items: true },
      }),
      prisma.address.count({ where: { userId } }),
    ]);

  // Build spending chart across last 7 days
  const buckets = buildLast7DaysBuckets();
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);

  const recentPaid = await prisma.order.findMany({
    where: {
      customerId: userId,
      createdAt: { gte: since },
      status: { not: "CANCELLED" },
    },
    select: { createdAt: true, totalAmount: true },
  });

  for (const ord of recentPaid) {
    const key = ord.createdAt.toISOString().slice(0, 10);
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) {
      bucket.revenue += Number(ord.totalAmount);
      bucket.orders += 1;
    }
  }

  return {
    overview: {
      totalOrders,
      activeOrders,
      deliveredOrders,
      totalSpent: Number(spentAgg._sum.totalAmount ?? 0),
      savedAddresses,
    },
    chartData: buckets,
    recentOrders: recentOrders.map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      shippingFee: Number(o.shippingFee),
      totalAmount: Number(o.totalAmount),
      items: o.items.map((i) => ({
        ...i,
        unitPrice: Number(i.unitPrice),
        lineTotal: Number(i.lineTotal),
      })),
    })),
  };
};

const getSellerStats = async (sellerId: string) => {
  const [totalProducts, lowStockProducts, sellerOrderItems, recentOrders] =
    await Promise.all([
      prisma.product.count({ where: { sellerId } }),
      prisma.product.count({ where: { sellerId, stock: { lte: 5 } } }),
      prisma.orderItem.findMany({
        where: {
          sellerId,
          order: { paymentStatus: "PAID", status: { not: "CANCELLED" } },
        },
        include: {
          order: { select: { id: true, status: true, createdAt: true } },
        },
      }),
      prisma.order.findMany({
        where: { items: { some: { sellerId } } },
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { name: true, email: true } },
          items: { where: { sellerId } },
        },
      }),
    ]);

  const totalRevenue = Number(
    sellerOrderItems
      .reduce((sum, item) => sum + Number(item.lineTotal), 0)
      .toFixed(2),
  );
  const totalUnitsSold = sellerOrderItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const uniqueOrderIds = new Set(sellerOrderItems.map((i) => i.orderId));
  const pendingFulfillment = await prisma.order.count({
    where: {
      items: { some: { sellerId } },
      status: { in: ["PAID", "CONFIRMED"] },
    },
  });

  const buckets = buildLast7DaysBuckets();
  const seenPerDay = new Map<string, Set<string>>();

  for (const item of sellerOrderItems) {
    const key = item.order.createdAt.toISOString().slice(0, 10);
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) {
      bucket.revenue += Number(item.lineTotal);
      if (!seenPerDay.has(key)) seenPerDay.set(key, new Set());
      if (!seenPerDay.get(key)!.has(item.orderId)) {
        seenPerDay.get(key)!.add(item.orderId);
        bucket.orders += 1;
      }
    }
  }

  return {
    overview: {
      totalRevenue,
      totalOrders: uniqueOrderIds.size,
      totalProducts,
      lowStockProducts,
      totalUnitsSold,
      pendingFulfillment,
    },
    chartData: buckets,
    recentOrders: recentOrders.map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      shippingFee: Number(o.shippingFee),
      totalAmount: Number(o.totalAmount),
      items: o.items.map((i) => ({
        ...i,
        unitPrice: Number(i.unitPrice),
        lineTotal: Number(i.lineTotal),
      })),
    })),
  };
};

const getAdminStats = async () => {
  const [
    totalUsers,
    totalSellers,
    totalCustomers,
    totalProducts,
    totalCategories,
    totalOrders,
    revenueAgg,
    statusGroups,
    recentOrders,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "SELLER" } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count(),
    prisma.category.count(),
    prisma.order.count(),
    prisma.payment.aggregate({
      where: { status: "PAID" },
      _sum: { amount: true },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true, email: true } },
        payment: true,
      },
    }),
  ]);

  const buckets = buildLast7DaysBuckets();
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);

  const last7Orders = await prisma.order.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true, totalAmount: true, paymentStatus: true },
  });

  for (const ord of last7Orders) {
    const key = ord.createdAt.toISOString().slice(0, 10);
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) {
      bucket.orders += 1;
      if (ord.paymentStatus === "PAID") {
        bucket.revenue += Number(ord.totalAmount);
      }
    }
  }

  return {
    overview: {
      totalRevenue: Number(revenueAgg._sum.amount ?? 0),
      totalUsers,
      totalSellers,
      totalCustomers,
      totalProducts,
      totalCategories,
      totalOrders,
    },
    statusBreakdown: statusGroups.map((g) => ({
      status: g.status,
      count: g._count.status,
    })),
    chartData: buckets,
    recentOrders: recentOrders.map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      shippingFee: Number(o.shippingFee),
      totalAmount: Number(o.totalAmount),
      payment: o.payment
        ? { ...o.payment, amount: Number(o.payment.amount) }
        : null,
    })),
  };
};

export const StatisticsService = {
  getCustomerStats,
  getSellerStats,
  getAdminStats,
};
