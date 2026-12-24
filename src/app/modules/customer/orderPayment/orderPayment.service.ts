import { PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "../../../../../lib/prisma";
import { IPaginationOptions } from "../../../../interfaces/pagination";
import { paginationHelpers } from "../../../helper/paginationHelper";
import { sslService } from "../../sslCommerz/sslCommerz.service";

const verifyAndMarkOrderPaid = async (
  transactionId: string,
  valId?: string,
  callbackPayload?: Record<string, any>,
) => {
  const order = await prisma.order.findUnique({
    where: { transactionId },
    include: { payment: true },
  });

  if (!order) {
    return { verified: false, reason: "Order not found", order: null };
  }

  // Idempotency: already paid
  if (order.paymentStatus === "PAID") {
    return { verified: true, order };
  }

  // Server-side SSLCommerz Validation API verification
  let gatewayData: any = callbackPayload || {};
  if (valId) {
    const validationResponse = await sslService.validateSslPayment(valId);
    const status = String(validationResponse?.status || "").toUpperCase();
    const isValidStatus = status === "VALID" || status === "VALIDATED";
    const amountMatches =
      Math.abs(
        Number(validationResponse?.amount || 0) - Number(order.totalAmount),
      ) < 0.5;
    const tranMatches = validationResponse?.tran_id === transactionId;

    if (!isValidStatus || !amountMatches || !tranMatches) {
      return {
        verified: false,
        reason: "SSLCommerz server validation mismatch",
        order,
      };
    }

    gatewayData = validationResponse;
  } else {
    return {
      verified: false,
      reason: "Missing val_id for server-side payment verification",
      order,
    };
  }

  const now = new Date();

  const updatedOrder = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { orderId: order.id },
      data: {
        status: "PAID",
        gatewayValId: valId,
        gatewayBankTranId: gatewayData.bank_tran_id || null,
        gatewayCardType: gatewayData.card_type || null,
        gatewayRaw: gatewayData,
        verifiedAt: now,
      },
    });

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        paymentStatus: "PAID",
        paidAt: now,
        statusHistory: {
          create: {
            status: "PAID",
            note: `Payment verified via SSLCommerz (${gatewayData.card_type || "Online"})`,
            changedByRole: "SYSTEM",
          },
        },
      },
    });
  });

  return { verified: true, order: updatedOrder };
};

const markPaymentFailedOrCancelled = async (
  transactionId: string,
  status: "FAILED" | "CANCELLED",
  gatewayRaw?: Record<string, any>,
) => {
  const order = await prisma.order.findUnique({ where: { transactionId } });
  if (!order || order.paymentStatus === "PAID") {
    return order;
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { orderId: order.id },
      data: {
        status,
        gatewayRaw: gatewayRaw || undefined,
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: status,
      },
    });
  });

  return order;
};

const getAllPaymentsAdmin = async (
  filters: { status?: string; searchTerm?: string },
  options: IPaginationOptions,
) => {
  const { page, limit, skip } = paginationHelpers.calculatePagination(options);

  const where: Prisma.PaymentWhereInput = {
    ...(filters.status && filters.status !== "ALL"
      ? { status: filters.status as PaymentStatus }
      : {}),
    ...(filters.searchTerm
      ? {
          OR: [
            { transactionId: { contains: filters.searchTerm, mode: "insensitive" } },
            { gatewayValId: { contains: filters.searchTerm, mode: "insensitive" } },
            {
              order: {
                orderNumber: { contains: filters.searchTerm, mode: "insensitive" },
              },
            },
          ],
        }
      : {}),
  };

  const [payments, total, paidAgg, countPaid, countFailed] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            shippingName: true,
            customer: { select: { id: true, name: true, email: true } },
          },
        },
      },
    }),
    prisma.payment.count({ where }),
    prisma.payment.aggregate({
      where: { status: "PAID" },
      _sum: { amount: true },
    }),
    prisma.payment.count({ where: { status: "PAID" } }),
    prisma.payment.count({
      where: { status: { in: ["FAILED", "CANCELLED"] } },
    }),
  ]);

  return {
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    stats: {
      totalVerifiedRevenue: Number(paidAgg._sum.amount ?? 0),
      totalVerifiedCount: countPaid,
      totalFailedOrCancelled: countFailed,
    },
    data: payments.map((p) => ({
      ...p,
      amount: Number(p.amount),
    })),
  };
};

export const OrderPaymentService = {
  verifyAndMarkOrderPaid,
  markPaymentFailedOrCancelled,
  getAllPaymentsAdmin,
};
