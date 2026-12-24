import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import ApiError from "../../../errors/ApiError";

const SHIPPING_FLAT_RATE = 120;
const FREE_SHIPPING_THRESHOLD = 3000;

const getCart = async (userId: string) => {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
          seller: { select: { id: true, name: true, shopName: true } },
        },
      },
    },
  });

  const formattedItems = items.map((item) => {
    const unitPrice = Number(item.product.price);
    return {
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      lineTotal: Number((unitPrice * item.quantity).toFixed(2)),
      product: {
        id: item.product.id,
        title: item.product.title,
        slug: item.product.slug,
        price: unitPrice,
        compareAtPrice: item.product.compareAtPrice
          ? Number(item.product.compareAtPrice)
          : null,
        stock: item.product.stock,
        isActive: item.product.isActive,
        images: item.product.images,
        category: item.product.category,
        seller: item.product.seller,
      },
    };
  });

  const subtotal = Number(
    formattedItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2),
  );
  const shippingFee =
    formattedItems.length === 0
      ? 0
      : subtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : SHIPPING_FLAT_RATE;
  const totalAmount = Number((subtotal + shippingFee).toFixed(2));
  const itemCount = formattedItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: formattedItems,
    summary: {
      itemCount,
      subtotal,
      shippingFee,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      totalAmount,
    },
  };
};

const addToCart = async (
  userId: string,
  payload: { productId: string; quantity: number },
) => {
  const product = await prisma.product.findUnique({
    where: { id: payload.productId },
  });

  if (!product || !product.isActive) {
    throw new ApiError(httpStatus.NOT_FOUND, "Product is unavailable");
  }

  if (product.stock < 1) {
    throw new ApiError(httpStatus.BAD_REQUEST, "This product is out of stock");
  }

  const existing = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId: payload.productId } },
  });

  const nextQty = (existing?.quantity ?? 0) + payload.quantity;
  if (nextQty > product.stock) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Only ${product.stock} unit(s) available in stock`,
    );
  }

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: nextQty },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        userId,
        productId: payload.productId,
        quantity: payload.quantity,
      },
    });
  }

  return getCart(userId);
};

const updateCartItem = async (
  userId: string,
  cartItemId: string,
  quantity: number,
) => {
  const item = await prisma.cartItem.findUnique({
    where: { id: cartItemId },
    include: { product: true },
  });

  if (!item || item.userId !== userId) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cart item not found");
  }

  if (quantity > item.product.stock) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Only ${item.product.stock} unit(s) available in stock`,
    );
  }

  await prisma.cartItem.update({
    where: { id: cartItemId },
    data: { quantity },
  });

  return getCart(userId);
};

const removeCartItem = async (userId: string, cartItemId: string) => {
  const item = await prisma.cartItem.findUnique({
    where: { id: cartItemId },
  });

  if (!item || item.userId !== userId) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cart item not found");
  }

  await prisma.cartItem.delete({ where: { id: cartItemId } });
  return getCart(userId);
};

const clearCart = async (userId: string) => {
  await prisma.cartItem.deleteMany({ where: { userId } });
  return getCart(userId);
};

export const CartService = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
