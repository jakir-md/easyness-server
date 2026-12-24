import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import ApiError from "../../../errors/ApiError";

const getProductReviews = async (productId: string) => {
  return prisma.review.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
    },
  });
};

const createReview = async (
  userId: string,
  payload: { productId: string; rating: number; comment: string },
) => {
  // Business rule: Only customers who received (DELIVERED) the product can review it
  const deliveredOrder = await prisma.order.findFirst({
    where: {
      customerId: userId,
      status: "DELIVERED",
      items: {
        some: { productId: payload.productId },
      },
    },
  });

  if (!deliveredOrder) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Only verified buyers whose order has been delivered can leave a review",
    );
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.upsert({
      where: {
        productId_userId: {
          productId: payload.productId,
          userId,
        },
      },
      create: {
        productId: payload.productId,
        userId,
        rating: payload.rating,
        comment: payload.comment,
      },
      update: {
        rating: payload.rating,
        comment: payload.comment,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    const agg = await tx.review.aggregate({
      where: { productId: payload.productId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await tx.product.update({
      where: { id: payload.productId },
      data: {
        avgRating: Number((agg._avg.rating ?? 0).toFixed(2)),
        reviewCount: agg._count.rating,
      },
    });

    return review;
  });
};

export const ReviewService = {
  getProductReviews,
  createReview,
};
