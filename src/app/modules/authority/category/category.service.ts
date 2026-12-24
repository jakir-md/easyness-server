import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import { generateSlug } from "../../../../utils/slugGenerator";
import ApiError from "../../../errors/ApiError";

const getAllCategories = async (includeInactive = false, sellerId?: string) => {
  return prisma.category.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(sellerId ? { sellerId } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    include: {
      seller: {
        select: { id: true, name: true, shopName: true, shopSlug: true },
      },
      _count: {
        select: { products: true },
      },
    },
  });
};

const getSellerCategories = async (sellerId: string) => {
  return prisma.category.findMany({
    where: { sellerId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });
};

const createCategory = async (
  requesterId: string,
  requesterRole: string,
  payload: {
    name: string;
    description?: string | null;
    imageUrl?: string | null;
    isActive?: boolean;
  },
) => {
  const sellerId = requesterRole === "SELLER" ? requesterId : null;

  // Sellers get a unique slug even if another shop uses the same category title (e.g. "Jackets")
  let slug = generateSlug(payload.name);
  const slugTaken = await prisma.category.findUnique({ where: { slug } });
  if (slugTaken) {
    slug = generateSlug(payload.name, true);
  }

  // Prevent duplicate category name inside the same shop
  const dupInScope = await prisma.category.findFirst({
    where: {
      sellerId,
      name: { equals: payload.name, mode: "insensitive" },
    },
  });

  if (dupInScope) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "You already have a category with this name",
    );
  }

  return prisma.category.create({
    data: {
      sellerId,
      name: payload.name,
      slug,
      description: payload.description || null,
      imageUrl: payload.imageUrl || null,
      isActive: payload.isActive ?? true,
    },
    include: {
      seller: {
        select: { id: true, name: true, shopName: true, shopSlug: true },
      },
      _count: { select: { products: true } },
    },
  });
};

const updateCategory = async (
  id: string,
  requesterId: string,
  requesterRole: string,
  payload: {
    name?: string;
    description?: string | null;
    imageUrl?: string | null;
    isActive?: boolean;
  },
) => {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Category not found");
  }

  if (requesterRole !== "ADMIN" && existing.sellerId !== requesterId) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Forbidden: You can only edit your own shop categories",
    );
  }

  let nextSlug: string | undefined;
  if (payload.name && payload.name !== existing.name) {
    const candidate = generateSlug(payload.name);
    const taken = await prisma.category.findFirst({
      where: { slug: candidate, id: { not: id } },
    });
    nextSlug = taken ? generateSlug(payload.name, true) : candidate;
  }

  return prisma.category.update({
    where: { id },
    data: {
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
      ...(payload.description !== undefined
        ? { description: payload.description || null }
        : {}),
      ...(payload.imageUrl !== undefined
        ? { imageUrl: payload.imageUrl || null }
        : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    },
  });
};

const deleteCategory = async (
  id: string,
  requesterId: string,
  requesterRole: string,
) => {
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Category not found");
  }

  if (requesterRole !== "ADMIN" && existing.sellerId !== requesterId) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Forbidden: You can only delete your own shop categories",
    );
  }

  if (existing._count.products > 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Cannot delete category with ${existing._count.products} linked product(s). Reassign or remove those products first.`,
    );
  }

  await prisma.category.delete({ where: { id } });
  return { id };
};

export const CategoryService = {
  getAllCategories,
  getSellerCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
