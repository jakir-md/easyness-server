import { Prisma } from "@prisma/client";
import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import { IPaginationOptions } from "../../../../interfaces/pagination";
import { generateSlug } from "../../../../utils/slugGenerator";
import ApiError from "../../../errors/ApiError";
import { paginationHelpers } from "../../../helper/paginationHelper";

const getAllPublicShops = async (
  page = 1,
  limit = 12,
  searchTerm?: string,
) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (safePage - 1) * safeLimit;

  const where: Prisma.UserWhereInput = {
    role: "SELLER",
    status: "ACTIVE",
    shopSlug: { not: null },
    ...(searchTerm
      ? {
          OR: [
            { shopName: { contains: searchTerm, mode: "insensitive" } },
            { name: { contains: searchTerm, mode: "insensitive" } },
            { shopBio: { contains: searchTerm, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [shops, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: safeLimit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        shopName: true,
        shopSlug: true,
        shopBio: true,
        shopLogoUrl: true,
        shopBannerUrl: true,
        shopBannerTitle: true,
        shopBannerSubtitle: true,
        avatarUrl: true,
        products: {
          where: { isActive: true },
          select: { categoryId: true },
        },
        categories: {
          where: { isActive: true },
          select: { id: true },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const data = shops.map(({ products, categories, ...shop }) => {
    const uniqueCategoryIds = new Set<string>([
      ...categories.map((c) => c.id),
      ...products.map((p) => p.categoryId),
    ]);

    return {
      ...shop,
      _count: {
        products: products.length,
        categories: uniqueCategoryIds.size,
      },
    };
  });

  return {
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
    data,
  };
};

const getShopBySlug = async (
  shopSlug: string,
  filters: {
    searchTerm?: string;
    category?: string;
    minPrice?: string;
    maxPrice?: string;
    inStock?: string;
  },
  options: IPaginationOptions,
) => {
  const shop = await prisma.user.findFirst({
    where: {
      shopSlug: { equals: shopSlug, mode: "insensitive" },
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      shopName: true,
      shopSlug: true,
      shopBio: true,
      shopLogoUrl: true,
      shopBannerUrl: true,
      shopBannerTitle: true,
      shopBannerSubtitle: true,
      avatarUrl: true,
      createdAt: true,
    },
  });

  if (!shop) {
    throw new ApiError(httpStatus.NOT_FOUND, "Clothing shop not found");
  }

  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const andConditions: Prisma.ProductWhereInput[] = [
    { sellerId: shop.id },
    { isActive: true },
  ];

  if (filters.searchTerm) {
    andConditions.push({
      OR: [
        { title: { contains: filters.searchTerm, mode: "insensitive" } },
        { shortDescription: { contains: filters.searchTerm, mode: "insensitive" } },
        { description: { contains: filters.searchTerm, mode: "insensitive" } },
      ],
    });
  }

  if (filters.category && filters.category !== "all") {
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

  if (filters.minPrice && !Number.isNaN(Number(filters.minPrice))) {
    andConditions.push({ price: { gte: Number(filters.minPrice) } });
  }

  if (filters.maxPrice && !Number.isNaN(Number(filters.maxPrice))) {
    andConditions.push({ price: { lte: Number(filters.maxPrice) } });
  }

  if (filters.inStock === "true") {
    andConditions.push({ stock: { gt: 0 } });
  }

  const whereConditions: Prisma.ProductWhereInput = { AND: andConditions };
  const allowedSorts = ["createdAt", "price", "soldCount", "avgRating", "title"];
  const safeSortBy = allowedSorts.includes(sortBy) ? sortBy : "createdAt";

  const [categories, products, totalProducts] = await Promise.all([
    prisma.category.findMany({
      where: {
        isActive: true,
        OR: [
          { sellerId: shop.id },
          { products: { some: { sellerId: shop.id, isActive: true } } },
        ],
      },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            products: { where: { sellerId: shop.id, isActive: true } },
          },
        },
      },
    }),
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
          },
        },
      },
    }),
    prisma.product.count({ where: whereConditions }),
  ]);

  return {
    shop,
    categories,
    products: products.map((p) => ({
      ...p,
      price: Number(p.price),
      compareAtPrice: p.compareAtPrice !== null ? Number(p.compareAtPrice) : null,
    })),
    meta: {
      page,
      limit,
      total: totalProducts,
      totalPages: Math.max(1, Math.ceil(totalProducts / limit)),
    },
  };
};

const getMyShopStorefront = async (sellerId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: sellerId },
    select: {
      id: true,
      name: true,
      shopName: true,
      shopSlug: true,
      shopBio: true,
      shopLogoUrl: true,
      shopBannerUrl: true,
      shopBannerTitle: true,
      shopBannerSubtitle: true,
      _count: {
        select: {
          products: true,
          categories: true,
        },
      },
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "Seller account not found");
  }

  return user;
};

const updateMyShopStorefront = async (
  sellerId: string,
  payload: {
    shopName: string;
    shopSlug?: string;
    shopBio?: string | null;
    shopLogoUrl?: string | null;
    shopBannerUrl?: string | null;
    shopBannerTitle?: string | null;
    shopBannerSubtitle?: string | null;
  },
) => {
  const desiredSlug = payload.shopSlug
    ? generateSlug(payload.shopSlug)
    : generateSlug(payload.shopName);

  const conflict = await prisma.user.findFirst({
    where: {
      shopSlug: desiredSlug,
      id: { not: sellerId },
    },
  });

  if (conflict) {
    throw new ApiError(
      httpStatus.CONFLICT,
      `The shop URL "/shop/${desiredSlug}" is already taken. Please choose another slug.`,
    );
  }

  return prisma.user.update({
    where: { id: sellerId },
    data: {
      shopName: payload.shopName,
      shopSlug: desiredSlug,
      shopBio: payload.shopBio ?? null,
      shopLogoUrl: payload.shopLogoUrl || null,
      shopBannerUrl: payload.shopBannerUrl || null,
      shopBannerTitle: payload.shopBannerTitle ?? null,
      shopBannerSubtitle: payload.shopBannerSubtitle ?? null,
    },
    select: {
      id: true,
      name: true,
      shopName: true,
      shopSlug: true,
      shopBio: true,
      shopLogoUrl: true,
      shopBannerUrl: true,
      shopBannerTitle: true,
      shopBannerSubtitle: true,
    },
  });
};

export const ShopService = {
  getAllPublicShops,
  getShopBySlug,
  getMyShopStorefront,
  updateMyShopStorefront,
};
