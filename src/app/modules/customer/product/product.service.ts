import { Prisma } from "@prisma/client";
import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import { IPaginationOptions } from "../../../../interfaces/pagination";
import { generateSlug } from "../../../../utils/slugGenerator";
import ApiError from "../../../errors/ApiError";
import { paginationHelpers } from "../../../helper/paginationHelper";
import { IProductFilters } from "./product.interface";

const serializeProduct = (p: any) => ({
  ...p,
  price: Number(p.price),
  compareAtPrice: p.compareAtPrice !== null ? Number(p.compareAtPrice) : null,
});

const getAllProducts = async (
  filters: IProductFilters,
  options: IPaginationOptions,
  includeInactive = false,
) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const andConditions: Prisma.ProductWhereInput[] = [];

  if (!includeInactive) {
    andConditions.push({ isActive: true });
  } else if (filters.isActive === "true" || filters.isActive === "false") {
    andConditions.push({ isActive: filters.isActive === "true" });
  }

  if (filters.searchTerm) {
    andConditions.push({
      OR: [
        { title: { contains: filters.searchTerm, mode: "insensitive" } },
        { shortDescription: { contains: filters.searchTerm, mode: "insensitive" } },
        { description: { contains: filters.searchTerm, mode: "insensitive" } },
        { sku: { contains: filters.searchTerm, mode: "insensitive" } },
        { category: { name: { contains: filters.searchTerm, mode: "insensitive" } } },
      ],
    });
  }

  if (filters.categoryId) {
    andConditions.push({ categoryId: filters.categoryId });
  } else if (filters.category && filters.category !== "all") {
    const categorySlugs = filters.category
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (categorySlugs.length === 1) {
      andConditions.push({
        category: {
          slug: { equals: categorySlugs[0], mode: "insensitive" },
        },
      });
    } else if (categorySlugs.length > 1) {
      andConditions.push({
        category: {
          slug: { in: categorySlugs, mode: "insensitive" },
        },
      });
    }
  }

  if (filters.sellerId) {
    andConditions.push({ sellerId: filters.sellerId });
  }

  if (filters.shopSlug) {
    andConditions.push({
      seller: {
        shopSlug: { equals: filters.shopSlug, mode: "insensitive" },
      },
    });
  }

  if (filters.minPrice && !Number.isNaN(Number(filters.minPrice))) {
    andConditions.push({ price: { gte: Number(filters.minPrice) } });
  }

  if (filters.maxPrice && !Number.isNaN(Number(filters.maxPrice))) {
    andConditions.push({ price: { lte: Number(filters.maxPrice) } });
  }

  if (filters.inStock === "true") {
    andConditions.push({ stock: { gt: 0 } });
  }

  if (filters.featured === "true") {
    andConditions.push({ featured: true });
  }

  const whereConditions: Prisma.ProductWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const allowedSortFields = [
    "createdAt",
    "price",
    "soldCount",
    "avgRating",
    "title",
    "stock",
  ];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [safeSortBy]: sortOrder },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        seller: {
          select: {
            id: true,
            name: true,
            shopName: true,
            shopSlug: true,
            shopLogoUrl: true,
            avatarUrl: true,
          },
        },
      },
    }),
    prisma.product.count({ where: whereConditions }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    data: products.map(serializeProduct),
  };
};

const getProductBySlugOrId = async (slugOrId: string) => {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ slug: slugOrId }, { id: slugOrId }],
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      seller: {
        select: {
          id: true,
          name: true,
          shopName: true,
          shopSlug: true,
          shopBio: true,
          shopLogoUrl: true,
          avatarUrl: true,
        },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
    },
  });

  if (!product) {
    throw new ApiError(httpStatus.NOT_FOUND, "Product not found");
  }

  const related = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      isActive: true,
      id: { not: product.id },
    },
    take: 4,
    orderBy: { soldCount: "desc" },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      seller: { select: { id: true, name: true, shopName: true } },
    },
  });

  return {
    ...serializeProduct(product),
    relatedProducts: related.map(serializeProduct),
  };
};

const createProduct = async (
  sellerId: string,
  payload: {
    title: string;
    categoryId: string;
    shortDescription?: string | null;
    description: string;
    price: number;
    compareAtPrice?: number | null;
    stock: number;
    sku?: string | null;
    images: string[];
    featured?: boolean;
    isActive?: boolean;
  },
) => {
  const category = await prisma.category.findUnique({
    where: { id: payload.categoryId },
  });
  if (!category) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Selected category does not exist");
  }

  if (
    payload.compareAtPrice &&
    payload.compareAtPrice <= payload.price
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Compare-at price must be higher than the selling price",
    );
  }

  const slug = generateSlug(payload.title, true);

  const created = await prisma.product.create({
    data: {
      sellerId,
      categoryId: payload.categoryId,
      title: payload.title,
      slug,
      shortDescription: payload.shortDescription || null,
      description: payload.description,
      price: payload.price,
      compareAtPrice: payload.compareAtPrice ?? null,
      stock: payload.stock,
      sku: payload.sku || null,
      images: payload.images,
      featured: payload.featured ?? false,
      isActive: payload.isActive ?? true,
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      seller: { select: { id: true, name: true, shopName: true } },
    },
  });

  return serializeProduct(created);
};

const updateProduct = async (
  productId: string,
  requesterId: string,
  requesterRole: string,
  payload: Partial<{
    title: string;
    categoryId: string;
    shortDescription: string | null;
    description: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    sku: string | null;
    images: string[];
    featured: boolean;
    isActive: boolean;
  }>,
) => {
  const existing = await prisma.product.findUnique({ where: { id: productId } });
  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Product not found");
  }

  // Ownership check: Sellers can only edit their own products
  if (requesterRole !== "ADMIN" && existing.sellerId !== requesterId) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Forbidden: You can only edit your own products",
    );
  }

  const nextPrice = payload.price ?? Number(existing.price);
  if (
    payload.compareAtPrice !== undefined &&
    payload.compareAtPrice !== null &&
    payload.compareAtPrice <= nextPrice
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Compare-at price must be higher than the selling price",
    );
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data: {
      ...(payload.title !== undefined ? { title: payload.title } : {}),
      ...(payload.categoryId !== undefined ? { categoryId: payload.categoryId } : {}),
      ...(payload.shortDescription !== undefined
        ? { shortDescription: payload.shortDescription }
        : {}),
      ...(payload.description !== undefined ? { description: payload.description } : {}),
      ...(payload.price !== undefined ? { price: payload.price } : {}),
      ...(payload.compareAtPrice !== undefined
        ? { compareAtPrice: payload.compareAtPrice }
        : {}),
      ...(payload.stock !== undefined ? { stock: payload.stock } : {}),
      ...(payload.sku !== undefined ? { sku: payload.sku } : {}),
      ...(payload.images !== undefined ? { images: payload.images } : {}),
      ...(payload.featured !== undefined ? { featured: payload.featured } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      seller: { select: { id: true, name: true, shopName: true } },
    },
  });

  return serializeProduct(updated);
};

const deleteProduct = async (
  productId: string,
  requesterId: string,
  requesterRole: string,
) => {
  const existing = await prisma.product.findUnique({
    where: { id: productId },
    include: { _count: { select: { orderItems: true } } },
  });

  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Product not found");
  }

  // Ownership check: Sellers can only delete their own products
  if (requesterRole !== "ADMIN" && existing.sellerId !== requesterId) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Forbidden: You can only delete your own products",
    );
  }

  // If linked to historical orders, archive (deactivate) cleanly instead of breaking order history
  if (existing._count.orderItems > 0) {
    await prisma.product.update({
      where: { id: productId },
      data: { isActive: false, stock: 0 },
    });
    return { id: productId, archived: true };
  }

  await prisma.product.delete({ where: { id: productId } });
  return { id: productId, archived: false };
};

export const ProductService = {
  getAllProducts,
  getProductBySlugOrId,
  createProduct,
  updateProduct,
  deleteProduct,
};
