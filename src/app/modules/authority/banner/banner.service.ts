import { BannerPosition } from "@prisma/client";
import httpStatus from "http-status";
import { prisma } from "../../../../../lib/prisma";
import ApiError from "../../../errors/ApiError";

const getBanners = async (includeInactive = false, position?: string) => {
  return prisma.banner.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(position && ["HERO", "PROMO_BOTTOM"].includes(position)
        ? { position: position as BannerPosition }
        : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
};

const createBanner = async (payload: {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  linkUrl: string;
  ctaLabel?: string;
  position?: BannerPosition;
  sortOrder?: number;
  isActive?: boolean;
}) => {
  return prisma.banner.create({
    data: {
      title: payload.title,
      subtitle: payload.subtitle || null,
      imageUrl: payload.imageUrl,
      linkUrl: payload.linkUrl,
      ctaLabel: payload.ctaLabel || "Shop Now",
      position: payload.position || "HERO",
      sortOrder: payload.sortOrder ?? 0,
      isActive: payload.isActive ?? true,
    },
  });
};

const updateBanner = async (id: string, payload: Record<string, any>) => {
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Banner not found");
  }

  return prisma.banner.update({
    where: { id },
    data: payload,
  });
};

const deleteBanner = async (id: string) => {
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Banner not found");
  }

  await prisma.banner.delete({ where: { id } });
  return { id };
};

export const BannerService = {
  getBanners,
  createBanner,
  updateBanner,
  deleteBanner,
};
