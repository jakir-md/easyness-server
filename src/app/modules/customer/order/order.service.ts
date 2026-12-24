import { OrderStatus, Prisma } from "@prisma/client";
import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import { IPaginationOptions } from "../../../../interfaces/pagination";
import {
  generateOrderNumber,
  generateTransactionId,
} from "../../../../utils/getTransactionId";
import ApiError from "../../../errors/ApiError";
import { paginationHelpers } from "../../../helper/paginationHelper";
import { sslService } from "../../sslCommerz/sslCommerz.service";

const SHIPPING_FLAT_RATE = 120;
const FREE_SHIPPING_THRESHOLD = 3000;

const serializeOrder = (order: any) => ({
  ...order,
  subtotal: Number(order.subtotal),
  shippingFee: Number(order.shippingFee),
  totalAmount: Number(order.totalAmount),
  items: order.items?.map((item: any) => ({
    ...item,
    unitPrice: Number(item.unitPrice),
    lineTotal: Number(item.lineTotal),
  })),
  payment: order.payment
    ? {
        ...order.payment,
        amount: Number(order.payment.amount),
      }
    : null,
});

/**
 * Checkout flow:
 * 1. Validates shipping info (from saved addressId or direct fields)
 * 2. Inside a serializable DB transaction: checks live stock for every cart item,
 *    atomically reserves stock (prevents overselling), creates Order, OrderItems,
 *    Payment (INITIATED), OrderStatusHistory (PENDING), and clears the cart.
 * 3. Initiates SSLCommerz sandbox session and returns { order, gatewayUrl }.
 */
const checkout = async (userId: string, payload: any) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  let shippingName = payload.shippingName;
  let shippingPhone = payload.shippingPhone;
  let shippingStreet = payload.shippingStreet;
  let shippingCity = payload.shippingCity;
  let shippingPostalCode = payload.shippingPostalCode;

  if (payload.addressId) {
    const savedAddress = await prisma.address.findUnique({
      where: { id: payload.addressId },
    });
    if (!savedAddress || savedAddress.userId !== userId) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Selected shipping address not found");
    }
    shippingName = savedAddress.recipientName;
    shippingPhone = savedAddress.phone;
    shippingStreet = savedAddress.street;
    shippingCity = savedAddress.city;
    shippingPostalCode = savedAddress.postalCode;
  }

  if (
    !shippingName ||
    !shippingPhone ||
    !shippingStreet ||
    !shippingCity ||
    !shippingPostalCode
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Complete shipping address details are required",
    );
  }

  const createdOrder = await prisma.$transaction(async (tx) => {
    const cartItems = await tx.cartItem.findMany({
      where: { userId },
      include: { product: true },
    });

    if (cartItems.length === 0) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Your cart is empty");
    }

    // Business rule: Validate active status & atomic stock reservation (no overselling)
    let subtotal = 0;
    const orderItemsData: Array<{
      productId: string;
      sellerId: string;
      productTitle: string;
      productImage: string | null;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }> = [];

    for (const cartItem of cartItems) {
      const product = cartItem.product;
      if (!product.isActive) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          `"${product.title}" is no longer available`,
        );
      }

      // Atomic conditional stock decrement to guarantee zero overselling under concurrency
      const stockUpdate = await tx.product.updateMany({
        where: {
          id: product.id,
          stock: { gte: cartItem.quantity },
        },
        data: {
          stock: { decrement: cartItem.quantity },
          soldCount: { increment: cartItem.quantity },
        },
      });

      if (stockUpdate.count === 0) {
        throw new ApiError(
          httpStatus.CONFLICT,
          `Insufficient stock for "${product.title}". Available: ${product.stock}`,
        );
      }

      const unitPrice = Number(product.price);
      const lineTotal = Number((unitPrice * cartItem.quantity).toFixed(2));
      subtotal += lineTotal;

      orderItemsData.push({
        productId: product.id,
        sellerId: product.sellerId,
        productTitle: product.title,
        productImage: product.images[0] || null,
        unitPrice,
        quantity: cartItem.quantity,
        lineTotal,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const shippingFee =
      subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_RATE;
    const totalAmount = Number((subtotal + shippingFee).toFixed(2));
    const transactionId = generateTransactionId();
    const orderNumber = generateOrderNumber();

    const paymentMethod = payload.paymentMethod === "COD" ? "COD" : "SSLCOMMERZ";
    const isCod = paymentMethod === "COD";

    const order = await tx.order.create({
      data: {
        orderNumber,
        customerId: userId,
        subtotal,
        shippingFee,
        totalAmount,
        status: "PENDING",
        paymentStatus: "INITIATED",
        paymentMethod,
        transactionId,
        shippingName,
        shippingPhone,
        shippingStreet,
        shippingCity,
        shippingPostalCode,
        shippingNote: payload.shippingNote || null,
        items: {
          create: orderItemsData,
        },
        payment: {
          create: {
            transactionId,
            amount: totalAmount,
            currency: "BDT",
            status: "INITIATED",
            gatewayCardType: isCod ? "Cash on Delivery" : null,
          },
        },
        statusHistory: {
          create: {
            status: "PENDING",
            note: isCod
              ? "Order placed with Cash on Delivery; awaiting shop confirmation"
              : "Order placed; awaiting SSLCommerz payment verification",
            changedByRole: user.role,
          },
        },
      },
      include: {
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });

    await tx.cartItem.deleteMany({ where: { userId } });

    return order;
  });

  if (createdOrder.paymentMethod === "COD") {
    return {
      order: serializeOrder(createdOrder),
      gatewayUrl: null,
    };
  }

  // Initiate SSLCommerz Sandbox payment
  const sslResult = await sslService.sslPaymentInitOrder({
    amount: Number(createdOrder.totalAmount),
    transactionId: createdOrder.transactionId,
    orderId: createdOrder.id,
    orderNumber: createdOrder.orderNumber,
    userId,
    name: shippingName,
    email: user.email,
    phoneNumber: shippingPhone,
    street: shippingStreet,
    city: shippingCity,
    postalCode: shippingPostalCode,
  });

  return {
    order: serializeOrder(createdOrder),
    gatewayUrl: sslResult.GatewayPageURL as string,
  };
};

const retryPayment = async (orderId: string, userId: string) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true, payment: true },
  });

  if (!order || order.customerId !== userId) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }

  if (order.paymentMethod === "COD") {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Cash on Delivery orders are paid upon delivery",
    );
  }

  if (order.paymentStatus === "PAID") {
    throw new ApiError(httpStatus.BAD_REQUEST, "Order is already paid");
  }

  if (order.status === "CANCELLED") {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Cannot pay for a cancelled order",
    );
  }

  const newTransactionId = generateTransactionId();

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        transactionId: newTransactionId,
        paymentStatus: "INITIATED",
      },
    });

    await tx.payment.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        transactionId: newTransactionId,
        amount: order.totalAmount,
        currency: "BDT",
        status: "INITIATED",
      },
      update: {
        transactionId: newTransactionId,
        status: "INITIATED",
      },
    });
  });

  const sslResult = await sslService.sslPaymentInitOrder({
    amount: Number(order.totalAmount),
    transactionId: newTransactionId,
    orderId: order.id,
    orderNumber: order.orderNumber,
    userId,
    name: order.shippingName,
    email: order.customer.email,
    phoneNumber: order.shippingPhone,
    street: order.shippingStreet,
    city: order.shippingCity,
    postalCode: order.shippingPostalCode,
  });

  return {
    orderId: order.id,
    transactionId: newTransactionId,
    gatewayUrl: sslResult.GatewayPageURL as string,
  };
};

const getCustomerOrders = async (
  userId: string,
  filters: { status?: string; searchTerm?: string },
  options: IPaginationOptions,
) => {
  const { page, limit, skip } = paginationHelpers.calculatePagination(options);

  const where: Prisma.OrderWhereInput = {
    customerId: userId,
    ...(filters.status && filters.status !== "ALL"
      ? { status: filters.status as OrderStatus }
      : {}),
    ...(filters.searchTerm
      ? {
          OR: [
            { orderNumber: { contains: filters.searchTerm, mode: "insensitive" } },
            { transactionId: { contains: filters.searchTerm, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    data: orders.map(serializeOrder),
  };
};

const getSellerOrders = async (
  sellerId: string,
  filters: { status?: string; searchTerm?: string },
  options: IPaginationOptions,
) => {
  const { page, limit, skip } = paginationHelpers.calculatePagination(options);

  const where: Prisma.OrderWhereInput = {
    items: { some: { sellerId } },
    ...(filters.status && filters.status !== "ALL"
      ? { status: filters.status as OrderStatus }
      : {}),
    ...(filters.searchTerm
      ? {
          OR: [
            { orderNumber: { contains: filters.searchTerm, mode: "insensitive" } },
            { shippingName: { contains: filters.searchTerm, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    data: orders.map(serializeOrder),
  };
};

const getAllOrdersAdmin = async (
  filters: { status?: string; paymentStatus?: string; searchTerm?: string },
  options: IPaginationOptions,
) => {
  const { page, limit, skip } = paginationHelpers.calculatePagination(options);

  const where: Prisma.OrderWhereInput = {
    ...(filters.status && filters.status !== "ALL"
      ? { status: filters.status as OrderStatus }
      : {}),
    ...(filters.paymentStatus && filters.paymentStatus !== "ALL"
      ? { paymentStatus: filters.paymentStatus as any }
      : {}),
    ...(filters.searchTerm
      ? {
          OR: [
            { orderNumber: { contains: filters.searchTerm, mode: "insensitive" } },
            { transactionId: { contains: filters.searchTerm, mode: "insensitive" } },
            { shippingName: { contains: filters.searchTerm, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    data: orders.map(serializeOrder),
  };
};

const getOrderById = async (
  orderId: string,
  requesterId: string,
  requesterRole: string,
) => {
  const order = await prisma.order.findFirst({
    where: { OR: [{ id: orderId }, { orderNumber: orderId }] },
    include: {
      customer: { select: { id: true, name: true, email: true, phone: true } },
      items: {
        include: {
          seller: { select: { id: true, name: true, shopName: true } },
          product: { select: { id: true, slug: true } },
        },
      },
      payment: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }

  const isCustomerOwner = order.customerId === requesterId;
  const isSellerInOrder = order.items.some((i) => i.sellerId === requesterId);

  if (requesterRole !== "ADMIN" && !isCustomerOwner && !isSellerInOrder) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Forbidden: You do not have access to this order",
    );
  }

  return serializeOrder(order);
};

/**
 * Role-enforced Order Status Machine:
 * - Customer: can only CANCEL their own PENDING (unpaid) order
 * - Seller: can move orders containing their items through PAID -> CONFIRMED -> SHIPPED -> DELIVERED (or CANCELLED before shipping)
 * - Admin: full fulfillment control with valid state rules
 * - Business rule: Unpaid orders CANNOT be confirmed, shipped, or delivered.
 * - Business rule: Cancelling an order atomically restores product stock.
 */
const updateOrderStatus = async (
  orderId: string,
  requesterId: string,
  requesterRole: string,
  nextStatus: "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED",
  trackingNote?: string | null,
) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }

  const isCustomerOwner = order.customerId === requesterId;
  const isSellerInOrder = order.items.some((i) => i.sellerId === requesterId);

  if (requesterRole === "CUSTOMER") {
    if (!isCustomerOwner) {
      throw new ApiError(httpStatus.FORBIDDEN, "You can only manage your own orders");
    }
    if (nextStatus !== "CANCELLED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Customers can only cancel pending orders",
      );
    }
    if (order.status !== "PENDING") {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Only pending unpaid orders can be cancelled by customers",
      );
    }
  } else if (requesterRole === "SELLER") {
    if (!isSellerInOrder) {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "You can only update orders that include your products",
      );
    }
  }

  if (order.status === "CANCELLED" || order.status === "DELIVERED") {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Order is already ${order.status.toLowerCase()} and cannot be changed`,
    );
  }

  const isCod = order.paymentMethod === "COD";

  if (!isCod && nextStatus !== "CANCELLED" && order.paymentStatus !== "PAID") {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Cannot confirm or ship an order until online payment is verified",
    );
  }

  const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
    PENDING: isCod ? ["CONFIRMED", "CANCELLED"] : ["CANCELLED"],
    PAID: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
  };

  if (!allowedTransitions[order.status].includes(nextStatus)) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Invalid status transition from ${order.status} to ${nextStatus}`,
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    // Restore reserved stock when cancelling
    if (nextStatus === "CANCELLED") {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity },
            soldCount: { decrement: item.quantity },
          },
        });
      }
    }

    const markCodPaid = isCod && nextStatus === "DELIVERED";
    const now = new Date();

    if (markCodPaid) {
      await tx.payment.updateMany({
        where: { orderId: order.id },
        data: {
          status: "PAID",
          gatewayCardType: "Cash on Delivery",
          verifiedAt: now,
        },
      });
    }

    const updatedOrder = await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        ...(markCodPaid ? { paymentStatus: "PAID", paidAt: now } : {}),
        ...(trackingNote ? { trackingNote } : {}),
        statusHistory: {
          create: {
            status: nextStatus,
            note:
              trackingNote ||
              (markCodPaid
                ? "Order delivered and Cash on Delivery payment collected"
                : `Status updated to ${nextStatus} by ${requesterRole}`),
            changedByRole: requesterRole,
          },
        },
      },
      include: {
        items: true,
        payment: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });

    return updatedOrder;
  });

  return serializeOrder(updated);
};

export const OrderService = {
  checkout,
  retryPayment,
  getCustomerOrders,
  getSellerOrders,
  getAllOrdersAdmin,
  getOrderById,
  updateOrderStatus,
};
